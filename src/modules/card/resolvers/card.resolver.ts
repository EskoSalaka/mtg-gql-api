import {
  Args,
  createUnionType,
  Field,
  InputType,
  ObjectType,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { Card } from '../models/card.model';
import { CardFace } from '../models/card-face.model';
import { LatestPrice } from '../models/price.model';
import { Ruling } from '../../ruling/models/ruling.model';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { Inject, Logger } from '@nestjs/common';
import { Allow, Max, Min } from 'class-validator';
import { CardQueryArgs, CardWhereArgs } from '../types/card-query-args.type';
import { CardService } from '../card.service';
import { Set } from '../../set/models/set.model';
import type DataLoader from 'dataloader';
import { SetLoader, SetLoaderKey } from '../../set/dataloaders/set.loader';
import { Loader } from 'src/common/interceptors/dataloader.interceptor';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { ListResult } from 'src/common/types/list-result.type';
import {
  buildPaginatedListResult,
  PaginatedListResult,
} from 'src/common/types/paginated-list-result.type';
import { RandomCardGenerationError } from '../types/random-card-generation-error.type';

@ObjectType()
export class CardList extends ListResult(Card) {}

@ObjectType()
class CardPage extends PaginatedListResult(Card) {}

const CardResult = createUnionType({
  name: 'CardResult',
  description: 'The card, or EntityNotFoundError if no card has the id.',
  types: () => [Card, EntityNotFoundError],
});

const RandomCardResult = createUnionType({
  name: 'RandomCardResult',
  description: 'A random card, or RandomCardGenerationError if no card matches the parameters.',
  types: () => [Card, RandomCardGenerationError],
});

const RandomCardsResult = createUnionType({
  name: 'RandomCardsResult',
  description:
    'The random cards, or RandomCardGenerationError if not enough cards match the parameters.',
  types: () => [CardList, RandomCardGenerationError],
  // The card list is returned as a plain object, not a CardList instance, so it is the fallback
  resolveType: (value) =>
    value instanceof RandomCardGenerationError ? RandomCardGenerationError : CardList,
});

@InputType()
class RandomCardsOptionsInput {
  @Field({ defaultValue: 1 })
  @Allow()
  @Min(1)
  @Max(100)
  count: number;

  @Field({ defaultValue: false })
  @Allow()
  allow_dulicates: boolean;
}

@Resolver(() => Card)
export class CardResolver {
  private readonly logger = new Logger(CardResolver.name);

  constructor(@Inject(CardService) private cardService: CardService) {}

  @Query(() => CardResult)
  async card(
    @Args('id') id: string,
    @SelectedFields(Card) cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'prices') priceFields: ModelField<LatestPrice>[],
  ): Promise<typeof CardResult> {
    return this.cardService.findone(id, {
      cardFields,
      cardFaceFields,
      rulingFields,
      priceFields,
    });
  }

  @Query(() => CardPage)
  async cards(
    @Args() query: CardQueryArgs,
    @SelectedFields(Card, 'rows') cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'rows.card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rows.rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'rows.prices') priceFields: ModelField<LatestPrice>[],
  ) {
    const { count, rows } = await this.cardService.findAndCountAll(query, {
      cardFields,
      cardFaceFields,
      rulingFields,
      priceFields,
    });

    return buildPaginatedListResult(query, rows, count);
  }

  @Query(() => RandomCardResult)
  async random_card(
    @Args() query: CardWhereArgs,
    @SelectedFields(Card) cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'prices') priceFields: ModelField<LatestPrice>[],
  ): Promise<typeof RandomCardResult> {
    return this.cardService.findOneRandom(query, {
      cardFields,
      cardFaceFields,
      rulingFields,
      priceFields,
    });
  }

  @Query(() => RandomCardsResult)
  async random_cards(
    @Args('options') options: RandomCardsOptionsInput,
    @Args() query: CardWhereArgs,
    @SelectedFields(Card, 'rows') cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'rows.card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rows.rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'rows.prices') priceFields: ModelField<LatestPrice>[],
  ): Promise<typeof RandomCardsResult> {
    const result = await this.cardService.findManyRandom(
      options.count,
      options.allow_dulicates,
      query,
      {
        cardFields,
        cardFaceFields,
        rulingFields,
        priceFields,
      },
    );

    if (result instanceof RandomCardGenerationError) {
      return result;
    }

    return { rows: result, total_rows: options.count };
  }

  @ResolveField(() => Set)
  async set(
    @Parent() parent: Card,
    @SelectedFields(Set) setFields: ModelField<Set>[],
    @Loader(SetLoader) setLoader: DataLoader<SetLoaderKey, Set>,
  ) {
    return setLoader.load({ id: parent.set_id, fields: setFields });
  }
}
