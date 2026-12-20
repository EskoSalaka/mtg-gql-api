import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { InjectModel } from '@nestjs/sequelize';
import { Ruling } from '../ruling/models/ruling.model';
import { RulingHeaderPage } from './types/rulings-page';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import type { PageInfo } from 'src/common/types/page-info.type';
import { Card } from '../card/models/card.model';
import { CardFace } from '../card/models/card-face.model';
import { LatestPrice } from '../card/models/price.model';
import _ from 'lodash';
import { toOrder, toWhereOptions } from 'src/common/filters/find-options';
import { RulingQueryArgs } from './types/ruling-query-args.type';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { RulingResult } from './types/ruling-result.type';

@Resolver(() => Ruling)
export class RulingResolver {
  constructor(
    @InjectModel(Ruling)
    private rulingModel: typeof Ruling,
  ) {}

  @Query(() => RulingResult)
  async ruling(
    @Args('id') id: string,
    @SelectedFields(Ruling) rulingFields: ModelField<Ruling>[],
  ): Promise<typeof RulingResult> {
    let ruling = await this.rulingModel.findByPk(id, {
      attributes: rulingFields,
    });

    if (!ruling) {
      return new EntityNotFoundError('Ruling', id);
    }

    return ruling;
  }

  @Query(() => RulingHeaderPage)
  async rulings(
    @Args() query: RulingQueryArgs,
    @SelectedFields(Ruling, 'rows') rulingFields: ModelField<Ruling>[],
  ) {
    const where = toWhereOptions(this.rulingModel, query.where);

    const count = await this.rulingModel.count({
      distinct: true,
      where,
    });

    const rows = await this.rulingModel.findAll({
      limit: query.limit,
      offset: query.limit * (query.page - 1),
      where,
      order: toOrder(query.order),
      attributes: rulingFields,
    });

    let total_pages = Math.ceil(count / query.limit);
    let page_info: PageInfo = {
      limit: query.limit,
      page: query.page,
      has_more: query.page < total_pages,
      total_rows: count,
      total_pages,
    };

    return {
      rows,
      page_info,
    };
  }

  @ResolveField(() => [Card])
  async cards(
    @Parent() parent: Ruling,
    @SelectedFields(Card) cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rulings') rulingSubFields: ModelField<Ruling>[],
  ) {
    let ruling = await this.rulingModel.findByPk(parent.id, {
      include: [
        {
          model: Card,
          attributes: cardFields,
          include: [
            {
              model: CardFace,
              attributes: cardFaceFields,
              duplicating: false,
            },
            {
              model: Ruling,
              as: 'rulings',
              attributes: rulingSubFields,
              duplicating: false,
            },
            {
              model: LatestPrice,
              as: 'prices',
              duplicating: false,
            },
          ],
        },
      ],
    });

    return ruling?.cards ?? [];
  }
}
