import {
  Args,
  createUnionType,
  ObjectType,
  OmitType,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { Set } from './models/set.model';
import { Card } from '../card/models/card.model';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { SetWhereArgs } from './types/set-query-args.type';
import { SetService } from './set.service';
import { CardFace } from '../card/models/card-face.model';
import { Ruling } from '../ruling/models/ruling.model';
import { LatestPrice } from '../card/models/price.model';
import { CardList } from '../card/resolvers/card.resolver';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { ListResult } from 'src/common/types/list-result.type';

const SetResult = createUnionType({
  name: 'SetResult',
  description: 'The set, or EntityNotFoundError if no set has the id.',
  types: () => [Set, EntityNotFoundError],
});

@ObjectType()
class SetHeader extends OmitType(Set, ['cards']) {}

@ObjectType()
export class SetHeaderList extends ListResult(SetHeader) {}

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
    @Args() query: SetWhereArgs,
    @SelectedFields(Set, 'rows') setFields: ModelField<Set>[],
  ) {
    const rows = await this.setService.findAll(query, { setFields });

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
    const cards = await parent.getCards({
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
