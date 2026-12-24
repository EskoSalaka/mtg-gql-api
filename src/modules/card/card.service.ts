import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { col, fn, type Includeable, Op, type Order } from 'sequelize';
import { filterIncludes, toOrder, toWhereOptions } from 'src/common/filters/find-options';
import type { WhereInput } from 'src/common/filters/model-where-input.type';
import { CardFace } from './models/card-face.model';
import { Ruling } from '../ruling/models/ruling.model';
import { LatestPrice } from './models/price.model';
import { Card } from './models/card.model';
import type { CardQueryArgs, CardWhereArgs } from './types/card-query-args.type';
import { Sequelize } from 'sequelize-typescript';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { RandomCardGenerationError } from './types/random-card-generation-error.type';
import type { Rarity } from './types/card.enums';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';

/** The fields a card query selects from the card and each of its included models. */
export interface CardQueryFields {
  cardFields: ModelField<Card>[];
  cardFaceFields: ModelField<CardFace>[];
  rulingFields: ModelField<Ruling>[];
  priceFields: ModelField<LatestPrice>[];
}

@Injectable()
export class CardService {
  private readonly logger = new Logger(CardService.name);

  constructor(
    @InjectModel(Card)
    private readonly cardModel: typeof Card,
    private readonly sequelize: Sequelize,
  ) {}

  async findone(id: string, fields: CardQueryFields): Promise<Card | EntityNotFoundError> {
    const card = await this.cardModel.findByPk(id, {
      attributes: fields.cardFields,
      include: this.relationIncludes(fields),
    });

    if (!card) {
      return new EntityNotFoundError('Card', id);
    }

    return card;
  }

  async findAll(query: CardQueryArgs, fields: CardQueryFields) {
    return this.findCards(
      {
        where: query.where,
        // Ends with the id, so cards that tie on the other keys keep their places across pages
        order: [...(toOrder(query.order) ?? [['name', 'ASC']]), ['id', 'ASC']],
        limit: query.limit,
        offset: query.limit * (query.page - 1),
      },
      fields,
    );
  }

  async findAndCountAll(query: CardQueryArgs, fields: CardQueryFields) {
    const count = await this.countAll(query.where);
    const rows = await this.findAll(query, fields);

    return { count, rows };
  }

  async countAll(where: WhereInput | null | undefined) {
    const joins = filterIncludes(this.cardModel, where);
    const count = await this.cardModel.count({
      distinct: joins.length > 0, // only joined relations give a card more than one row
      where: toWhereOptions(this.cardModel, where),
      include: joins,
    });

    return count;
  }

  async findOneRandom(
    query: CardWhereArgs,
    fields: CardQueryFields,
  ): Promise<Card | RandomCardGenerationError> {
    const [card] = await this.findCards(
      { where: query.where, order: this.sequelize.random(), limit: 1 },
      fields,
    );

    if (!card) {
      this.logger.error('Failed to generate random card');
      return new RandomCardGenerationError();
    }

    return card;
  }

  async findManyRandom(
    count: number,
    allow_duplicates: boolean,
    query: CardWhereArgs,
    fields: CardQueryFields,
  ): Promise<Card[] | RandomCardGenerationError> {
    let results: Array<Card | RandomCardGenerationError>;

    if (allow_duplicates) {
      results = await Promise.all(
        Array.from({ length: count }).map(async () => {
          const result = await this.findOneRandom(query, fields);

          return result;
        }),
      );
    } else {
      results = await this.findCards(
        { where: query.where, order: this.sequelize.random(), limit: count },
        fields,
      );
    }

    // With duplicates allowed, each pick can fail on its own
    const cards = results.filter((result): result is Card => result instanceof Card);

    if (cards.length < count) {
      this.logger.error('Failed to generate random cards');
      return new RandomCardGenerationError();
    }

    return cards;
  }

  /**
   * The cards that match `where`, in `order`, skipping `offset` and at most `limit` of them, with
   * the selected fields of their faces, rulings and prices.
   *
   * Takes two queries. Joined rulings and faces give a card one row each, so a single query would
   * limit rows and not cards. The first finds the ids of the cards, joining only the relations that
   * the filter needs and grouping their rows by card; the second loads those cards with all of
   * their faces, rulings and prices.
   */
  private async findCards(
    options: { where: WhereInput | null | undefined; order: Order; limit: number; offset?: number },
    fields: CardQueryFields,
  ): Promise<Card[]> {
    const joins = filterIncludes(this.cardModel, options.where);
    const matches = await this.cardModel.findAll({
      attributes: ['id'],
      where: toWhereOptions(this.cardModel, options.where),
      include: joins,
      group: joins.length > 0 ? [`${this.cardModel.name}.id`] : undefined,
      order: options.order,
      limit: options.limit,
      offset: options.offset,
      subQuery: false,
      raw: true,
    });

    if (matches.length === 0) {
      return [];
    }

    const ids = matches.map((match) => match.id);
    const cardsById = await this.findByIds(ids, fields);

    return ids.map((id) => cardsById.get(id)).filter((card): card is Card => card !== undefined);
  }

  /** The cards with the ids, by id, with the selected fields of their faces, rulings and prices. */
  async findByIds(ids: string[], fields: CardQueryFields): Promise<Map<string, Card>> {
    const cards = await this.cardModel.findAll({
      attributes: fields.cardFields,
      where: { id: ids },
      include: this.relationIncludes(fields),
    });

    return new Map(cards.map((card) => [card.id, card]));
  }

  /**
   * How many differently named cards of each rarity the boosters of each set have, not counting
   * basic lands.
   */
  async countBoosterCards(): Promise<{ set_id: string; rarity: Rarity; count: number }[]> {
    const rows = await this.cardModel.unscoped().findAll({
      attributes: ['set_id', 'rarity', [fn('COUNT', fn('DISTINCT', col('name'))), 'count']],
      where: { booster: true, type_line: { [Op.notLike]: 'Basic %' } },
      group: ['set_id', 'rarity'],
      raw: true,
    });

    // Postgres returns counts as strings
    return rows.map((row) => ({
      ...row,
      count: Number((row as unknown as { count: string }).count),
    }));
  }

  /** The cards that boosters of the set have, with the fields that decide their place in a pack. */
  findBoosterCards(setId: string) {
    return this.cardModel.findAll({
      attributes: ['id', 'name', 'rarity', 'type_line'],
      where: { set_id: setId, booster: true },
    });
  }

  async exists(id: string) {
    return (await this.cardModel.count({ where: { id } })) > 0;
  }

  /** Includes for the faces, rulings and prices of cards, with their selected fields. */
  relationIncludes(fields: CardQueryFields): Includeable[] {
    return [
      { model: CardFace, attributes: fields.cardFaceFields },
      { model: Ruling, attributes: fields.rulingFields },
      { model: LatestPrice, as: 'prices', attributes: fields.priceFields },
    ];
  }
}
