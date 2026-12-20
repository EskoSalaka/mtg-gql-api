import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import type { Order, WhereOptions } from 'sequelize';
import { toOrder, toWhereOptions } from 'src/common/filters/find-options';
import type { WhereInput } from 'src/common/filters/model-where-input.type';
import { CardFace } from './models/card-face.model';
import { Ruling } from '../ruling/models/ruling.model';
import { LatestPrice } from './models/price.model';
import { Card } from './models/card.model';
import type { CardQueryArgs, CardWhereArgs } from './types/card-query-args.type';
import { Sequelize } from 'sequelize-typescript';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { RandomCardGenerationError } from './types/random-card-generation-error.type';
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
    let card = await this.cardModel.findByPk(id, {
      attributes: fields.cardFields,
      include: [
        {
          model: CardFace,
          attributes: fields.cardFaceFields,
          duplicating: false,
        },
        {
          model: Ruling,
          attributes: fields.rulingFields,
          duplicating: false,
        },
        {
          model: LatestPrice,
          as: 'prices',
          attributes: fields.priceFields,
          duplicating: false,
        },
      ],
    });

    if (!card) {
      return new EntityNotFoundError('Card', id);
    }

    return card;
  }

  async findAll(query: CardQueryArgs, fields: CardQueryFields) {
    return this.findCards(
      {
        limit: query.limit,
        offset: query.limit * (query.page - 1),
        where: toWhereOptions(this.cardModel, query.where),
        order: toOrder(query.order) ?? [['name', 'ASC']],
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
    const count = await this.cardModel.count({
      distinct: true,
      where: toWhereOptions(this.cardModel, where),
      include: [
        CardFace,
        Ruling,
        {
          model: LatestPrice,
          as: 'prices',
          duplicating: false,
        },
      ],
    });

    return count;
  }

  async findOneRandom(
    query: CardWhereArgs,
    fields: CardQueryFields,
  ): Promise<Card | RandomCardGenerationError> {
    const result = await this.findCards(
      {
        limit: 1,
        where: toWhereOptions(this.cardModel, query.where),
        order: this.sequelize.random(),
      },
      fields,
    );

    if (result.length === 0) {
      this.logger.error('Failed to generate random card');
      return new RandomCardGenerationError();
    }

    return result[0];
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
        {
          limit: count,
          where: toWhereOptions(this.cardModel, query.where),
          order: this.sequelize.random(),
        },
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
   * Cards with the selected fields of their faces, rulings and prices. Relation filters in `where`
   * refer to these includes, which is why none of them may use a subquery.
   */
  private async findCards(
    options: { limit: number; offset?: number; where?: WhereOptions; order: Order },
    fields: CardQueryFields,
  ) {
    const rows = await this.cardModel.findAll({
      ...options,
      attributes: fields.cardFields,
      include: [
        {
          model: CardFace,
          attributes: fields.cardFaceFields,
          duplicating: false,
        },
        {
          model: Ruling,
          attributes: fields.rulingFields,
          duplicating: false,
        },
        {
          model: LatestPrice,
          as: 'prices',
          attributes: fields.priceFields,
          duplicating: false,
        },
      ],
    });

    return rows;
  }
}
