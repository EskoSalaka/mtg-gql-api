import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import * as _ from 'lodash';
import { Op, type Transaction, type WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { filterIncludes, toOrder, toWhereOptions } from 'src/common/filters/find-options';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { BoosterService } from 'src/modules/booster/booster.service';
import type { BoosterPacksArgs } from 'src/modules/booster/types/booster-args.type';
import { BoosterGenerationError } from 'src/modules/booster/types/booster-generation-error.type';
import { CardService, type CardQueryFields } from 'src/modules/card/card.service';
import { Card } from 'src/modules/card/models/card.model';
import { SetService } from 'src/modules/set/set.service';
import { DeckCard } from './models/deck-card.model';
import { Deck } from './models/deck.model';
import type { CreateDeckInput, DeckQueryArgs, UpdateDeckInput } from './types/deck-inputs.type';
import { DeckBoard, DeckFormat, DeckVisibility } from './types/deck.enums';

const BOARD_ORDER: readonly DeckBoard[] = Object.values(DeckBoard);
const MAX_NAME_LENGTH = 100; // As in the inputs that name a deck

@Injectable()
export class DeckService {
  constructor(
    @InjectModel(Deck)
    private deckModel: typeof Deck,
    @InjectModel(DeckCard)
    private deckCardModel: typeof DeckCard,
    private boosterService: BoosterService,
    private cardService: CardService,
    private setService: SetService,
    private sequelize: Sequelize,
  ) {}

  /** The deck if the user can see it: it is public, or the user owns it. */
  findVisible(id: string, userId: string | undefined) {
    const visible: WhereOptions<Deck>[] = [{ visibility: DeckVisibility.public }];
    if (userId) {
      visible.push({ owner_id: userId });
    }

    return this.deckModel.findOne({ where: { id, [Op.or]: visible } });
  }

  /** The deck if the user owns it. */
  findOwned(id: string, userId: string) {
    return this.deckModel.findOne({ where: { id, owner_id: userId } });
  }

  /**
   * A page of the decks in `scope` that match the query's filter, the most recently changed first
   * unless the query orders them otherwise.
   */
  async findPage(query: DeckQueryArgs, scope: WhereOptions<Deck>) {
    const filter = toWhereOptions(this.deckModel, query.where);
    const { count, rows } = await this.deckModel.findAndCountAll({
      where: filter ? { [Op.and]: [scope, filter] } : scope,
      include: filterIncludes(this.deckModel, query.where),
      // Ends with the id, so decks that tie on the other keys keep their places across pages
      order: [...(toOrder(query.order) ?? [['updated_at', 'DESC']]), ['id', 'ASC']],
      limit: query.limit,
      offset: query.limit * (query.page - 1),
      subQuery: false,
    });

    return { count, rows };
  }

  create(ownerId: string, input: CreateDeckInput) {
    return this.deckModel.create({
      owner_id: ownerId,
      name: input.name,
      description: input.description ?? null,
      format: input.format,
      visibility: input.visibility,
    });
  }

  /**
   * Opens random booster packs and creates a private deck with their cards in the sideboard, to
   * build the main deck from. The deck is named after the sets, but doesn't otherwise keep track of
   * where its cards are from.
   */
  async createSealed(
    ownerId: string,
    boosters: BoosterPacksArgs[],
  ): Promise<Deck | EntityNotFoundError | BoosterGenerationError> {
    const setNames: string[] = [];
    const cardIds: string[] = [];
    for (const { set_id, ...packsOfSet } of boosters) {
      const set = await this.setService.findOne(set_id, { setFields: ['id', 'name'] });
      if (set instanceof EntityNotFoundError) {
        return set;
      }

      const packs = await this.boosterService.openPacks(set, packsOfSet);
      if (packs instanceof BoosterGenerationError) {
        return packs;
      }

      setNames.push(set.name);
      cardIds.push(...packs.flat());
    }

    return this.sequelize.transaction(async (transaction) => {
      const deck = await this.deckModel.create(
        { owner_id: ownerId, format: DeckFormat.sealed, name: sealedDeckName(setNames) },
        { transaction },
      );
      await this.deckCardModel.bulkCreate(
        Object.entries(_.countBy(cardIds)).map(([card_id, quantity]) => ({
          deck_id: deck.id,
          card_id,
          board: DeckBoard.sideboard,
          quantity,
        })),
        { transaction },
      );

      return deck;
    });
  }

  update(deck: Deck, input: UpdateDeckInput) {
    const changes = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    );

    return deck.update(changes);
  }

  async remove(deck: Deck) {
    await deck.destroy(); // Its cards go with it, by the foreign key's ON DELETE CASCADE
  }

  /**
   * Sets how many copies of the card the board of the deck has, taking the card out at 0. Returns
   * false, changing nothing, if no card has the id.
   */
  async setCard(deck: Deck, cardId: string, board: DeckBoard, quantity: number) {
    if (quantity > 0 && !(await this.cardService.exists(cardId))) {
      return false;
    }

    await this.sequelize.transaction(async (transaction) => {
      if (quantity === 0) {
        await this.deckCardModel.destroy({
          where: { deck_id: deck.id, card_id: cardId, board },
          transaction,
        });
      } else {
        await this.deckCardModel.upsert(
          { deck_id: deck.id, card_id: cardId, board, quantity },
          { transaction },
        );
      }

      await this.touch(deck, transaction);
    });

    return true;
  }

  /**
   * Moves copies of the card from one board of the deck to another. Returns false, changing
   * nothing, if the board has fewer copies than that.
   */
  moveCard(deck: Deck, cardId: string, from: DeckBoard, to: DeckBoard, quantity: number) {
    return this.sequelize.transaction(async (transaction) => {
      const find = (board: DeckBoard) =>
        this.deckCardModel.findOne({
          where: { deck_id: deck.id, card_id: cardId, board },
          transaction,
        });

      const source = await find(from);
      if (!source || source.quantity < quantity) {
        return false;
      }

      if (source.quantity === quantity) {
        await source.destroy({ transaction });
      } else {
        await source.update({ quantity: source.quantity - quantity }, { transaction });
      }

      const target = await find(to);
      if (target) {
        await target.update({ quantity: target.quantity + quantity }, { transaction });
      } else {
        await this.deckCardModel.create(
          { deck_id: deck.id, card_id: cardId, board: to, quantity },
          { transaction },
        );
      }

      await this.touch(deck, transaction);

      return true;
    });
  }

  /** Marks the deck as changed now, since a change to its cards is a change to the deck. */
  private async touch(deck: Deck, transaction: Transaction) {
    deck.changed('updated_at', true);
    await deck.save({ transaction });
  }

  /** Copies the deck and its cards into a new private deck that the user owns. */
  clone(source: Deck, ownerId: string) {
    return this.sequelize.transaction(async (transaction) => {
      const deck = await this.deckModel.create(
        {
          owner_id: ownerId,
          name: source.name,
          description: source.description,
          visibility: DeckVisibility.private,
          cloned_from_id: source.id,
          format: source.format,
        },
        { transaction },
      );
      const cards = await this.deckCardModel.findAll({
        where: { deck_id: source.id },
        transaction,
      });
      await this.deckCardModel.bulkCreate(
        cards.map(({ card_id, board, quantity }) => ({
          deck_id: deck.id,
          card_id,
          board,
          quantity,
        })),
        { transaction },
      );

      return deck;
    });
  }

  /**
   * The cards of the decks, each with its card's selected fields, in the order a deck lists them:
   * by board, then by card name.
   */
  async findCards(deckIds: string[], fields: CardQueryFields) {
    const deckCards = await this.deckCardModel.findAll({
      where: { deck_id: deckIds },
      include: [
        {
          model: Card,
          attributes: fields.cardFields,
          include: this.cardService.relationIncludes(fields),
        },
      ],
      order: [[{ model: Card, as: 'card' }, 'name', 'ASC']],
    });

    // A stable sort, so the cards of each board stay in name order
    return deckCards.sort((a, b) => BOARD_ORDER.indexOf(a.board) - BOARD_ORDER.indexOf(b.board));
  }
}

/** The names of the sets, leaving out the last ones if they don't all fit, e.g. "Alpha + Beta sealed". */
function sealedDeckName(setNames: string[]) {
  const suffix = ' sealed';
  const names = _.truncate(_.uniq(setNames).join(' + '), {
    length: MAX_NAME_LENGTH - suffix.length,
    separator: ' + ',
    omission: ' + …',
  });

  return names + suffix;
}
