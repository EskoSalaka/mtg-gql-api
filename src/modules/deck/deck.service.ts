import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, type WhereOptions } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { filterIncludes, toOrder, toWhereOptions } from 'src/common/filters/find-options';
import { CardService, type CardQueryFields } from 'src/modules/card/card.service';
import { Card } from 'src/modules/card/models/card.model';
import { DeckCard } from './models/deck-card.model';
import { Deck } from './models/deck.model';
import type { CreateDeckInput, DeckQueryArgs, UpdateDeckInput } from './types/deck-inputs.type';
import { DeckBoard, DeckVisibility } from './types/deck.enums';

const BOARD_ORDER: readonly DeckBoard[] = Object.values(DeckBoard);

@Injectable()
export class DeckService {
  constructor(
    @InjectModel(Deck)
    private deckModel: typeof Deck,
    @InjectModel(DeckCard)
    private deckCardModel: typeof DeckCard,
    private cardService: CardService,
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
      visibility: input.visibility,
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

      // A change to the cards is a change to the deck
      deck.changed('updated_at', true);
      await deck.save({ transaction });
    });

    return true;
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
