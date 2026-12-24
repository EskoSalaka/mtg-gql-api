import { Args, createUnionType, Field, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { ListResult } from 'src/common/types/list-result.type';
import { CardService } from 'src/modules/card/card.service';
import { CardFace } from 'src/modules/card/models/card-face.model';
import { Card } from 'src/modules/card/models/card.model';
import { LatestPrice } from 'src/modules/card/models/price.model';
import { Ruling } from 'src/modules/ruling/models/ruling.model';
import { Set as CardSet } from 'src/modules/set/models/set.model';
import { SetHeaderList } from 'src/modules/set/set.resolver';
import { SetService } from 'src/modules/set/set.service';
import { BoosterService } from './booster.service';
import { BoosterPacksArgs } from './types/booster-args.type';
import { BoosterGenerationError } from './types/booster-generation-error.type';

@ObjectType({ description: 'An opened booster pack.' })
class BoosterPack {
  @Field(() => [Card], {
    description: 'The rares first, then the uncommons, the commons and the basic land.',
  })
  cards: Card[];
}

@ObjectType()
class BoosterPackList extends ListResult(BoosterPack) {
  constructor(rows: BoosterPack[]) {
    super();
    this.rows = rows;
    this.total_rows = rows.length;
  }
}

const BoosterPacksResult = createUnionType({
  name: 'BoosterPacksResult',
  description:
    'The packs, EntityNotFoundError if no set has the id, or BoosterGenerationError if the set has too few cards for the pack.',
  types: () => [BoosterPackList, EntityNotFoundError, BoosterGenerationError] as const,
});

@Resolver()
export class BoosterResolver {
  constructor(
    private boosterService: BoosterService,
    private cardService: CardService,
    private setService: SetService,
  ) {}

  @Query(() => SetHeaderList, {
    description: 'The sets with enough booster cards for a default pack, the newest first.',
  })
  async booster_sets(@SelectedFields(CardSet, 'rows') setFields: ModelField<CardSet>[]) {
    const rows = await this.setService.findByIds(await this.boosterService.findSetIds(), {
      setFields,
    });

    return { rows, total_rows: rows.length };
  }

  @Query(() => BoosterPacksResult, {
    description:
      'Opens random booster packs of a set. The defaults are a draft booster: 1 rare, 3 uncommons, 10 commons and a basic land.',
  })
  async booster_packs(
    @Args() { set_id, ...packsOfSet }: BoosterPacksArgs,
    @SelectedFields(Card, 'rows.cards') cardFields: ModelField<Card>[],
    @SelectedFields(CardFace, 'rows.cards.card_faces') cardFaceFields: ModelField<CardFace>[],
    @SelectedFields(Ruling, 'rows.cards.rulings') rulingFields: ModelField<Ruling>[],
    @SelectedFields(LatestPrice, 'rows.cards.prices') priceFields: ModelField<LatestPrice>[],
  ): Promise<typeof BoosterPacksResult> {
    const set = await this.setService.findOne(set_id, { setFields: ['id', 'name'] });
    if (set instanceof EntityNotFoundError) {
      return set;
    }

    const packs = await this.boosterService.openPacks(set, packsOfSet);
    if (packs instanceof BoosterGenerationError) {
      return packs;
    }

    const cards = await this.cardService.findByIds([...new Set(packs.flat())], {
      cardFields,
      cardFaceFields,
      rulingFields,
      priceFields,
    });

    return new BoosterPackList(packs.map((ids) => ({ cards: ids.map((id) => cards.get(id)!) })));
  }
}
