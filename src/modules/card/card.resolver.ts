import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { Card } from './models/card.model';
import { CardFace } from './models/card-face.model';
import { LatestPrice } from './models/price.model';
import { Ruling } from '../ruling/models/ruling.model';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import * as _ from 'lodash';
import { Inject, Logger } from '@nestjs/common';
import { DefaultQueryArgs, WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { CardPage } from './types/card-page.type';
import { CardService } from './card.service';
import { Set } from '../set/models/set.model';
import type DataLoader from 'dataloader';
import { SetLoader, SetLoaderKey } from '../set/dataloaders/set.loader';
import { Loader } from 'src/common/interceptors/dataloader.interceptor';
import { buildPaginatedListResult } from 'src/common/types/paginated-list-result.type';
import { RandomCardsOptionsInput } from './types/random-cards-options-input.type';
import { CardResult } from './types/card-result.type';
import { RandomCardResult } from './types/random-card-result.type';
import { RandomCardsResult } from './types/random-cards-result.type';
import { RandomCardGenerationError } from './types/random-card-generation-error.type';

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
    @Args() query: DefaultQueryArgs,
    @SelectedFields(Card, 'rows') cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'rows.card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rows.rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'rows.prices') priceFields: ModelField<LatestPrice>[],
  ) {
    let { count, rows } = await this.cardService.findAndCountAll(query, {
      cardFields,
      cardFaceFields,
      rulingFields,
      priceFields,
    });

    return buildPaginatedListResult(query, rows, count);
  }

  @Query(() => RandomCardResult)
  async random_card(
    @Args() query: WhereQueryArgs,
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
    @Args() query: WhereQueryArgs,
    @SelectedFields(Card, 'rows') cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'rows.card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rows.rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'rows.prices') priceFields: ModelField<LatestPrice>[],
  ): Promise<typeof RandomCardsResult> {
    let result = await this.cardService.findManyRandom(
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
