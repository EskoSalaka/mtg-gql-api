import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { Set } from './models/set.model';
import { Card } from '../card/models/card.model';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { SetHeaderList } from './types/set-header-list.type';
import { CardList } from './types/card-list.type';
import { SetService } from './set.service';
import { SetResult } from './types/set-result.type';
import { CardFace } from '../card/models/card-face.model';
import { Ruling } from '../ruling/models/ruling.model';
import { LatestPrice } from '../card/models/price.model';

@Resolver(() => Set)
export class SetResolver {
  constructor(private setService: SetService) {}

  @Query(() => SetResult)
  async set(
    @Args('id') id: string,
    @SelectedFields(Set) setFields: ModelField<Set>[],
  ): Promise<typeof SetResult> {
    return this.setService.findOne(id, { setFields });
  }

  @Query(() => SetHeaderList)
  async sets(
    @Args() query: WhereQueryArgs,
    @SelectedFields(Set, 'rows') setFields: ModelField<Set>[],
  ) {
    let rows = await this.setService.findAll(query, { setFields });

    return { rows, total_rows: rows.length };
  }

  @ResolveField(() => CardList)
  async cards(
    @Parent() parent: Set,
    @SelectedFields(Card, 'rows') cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'rows.card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rows.rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'rows.prices') priceFields: ModelField<LatestPrice>[],
  ) {
    let cards = await parent.getCards({
      attributes: cardFields,
      include: [
        {
          model: CardFace,
          attributes: cardFaceFields,
          duplicating: false,
        },
        {
          model: Ruling,
          attributes: rulingFields,
          duplicating: false,
        },
        {
          model: LatestPrice,
          as: 'prices',
          attributes: priceFields,
          duplicating: false,
        },
      ],
    });

    return { rows: cards, total_rows: cards.length };
  }
}
