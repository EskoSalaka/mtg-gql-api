import { ArgsType } from '@nestjs/graphql';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';
import { ModelOrderInput } from 'src/common/filters/model-order-input.type';
import { ModelWhereInput } from 'src/common/filters/model-where-input.type';
import { DefaultQueryArgs, WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { RulingWhereInput } from 'src/modules/ruling/types/ruling-query-args.type';
import { CardFace } from '../models/card-face.model';
import { Card } from '../models/card.model';
import { LatestPrice } from '../models/price.model';

// Links to Scryfall, images and stores, not card data
const CARD_URI_COLUMNS: ModelField<Card>[] = [
  'object',
  'uri',
  'scryfall_uri',
  'prints_search_uri',
  'rulings_uri',
  'scryfall_set_uri',
  'set_search_uri',
  'set_uri',
  'image_uris',
  'purchase_uris',
  'related_uris',
];

export const CardFaceWhereInput = ModelWhereInput(CardFace, {
  exclude: ['id', 'card_id', 'object', 'image_uris'],
});

export const PriceWhereInput = ModelWhereInput(LatestPrice, {
  name: 'Price',
  include: ['usd', 'usd_foil', 'usd_etched', 'eur', 'eur_foil', 'eur_etched', 'tix'],
});

export const CardWhereInput = ModelWhereInput(Card, {
  exclude: CARD_URI_COLUMNS,
  relations: {
    card_faces: () => CardFaceWhereInput,
    rulings: () => RulingWhereInput,
    prices: () => PriceWhereInput,
  },
});

export const CardOrderInput = ModelOrderInput(Card, {
  exclude: [
    ...CARD_URI_COLUMNS,
    'id',
    'oracle_id',
    'set_id',
    'card_back_id',
    'illustration_id',
    'variation_of',
  ],
});

@ArgsType()
export class CardQueryArgs extends DefaultQueryArgs(CardWhereInput, CardOrderInput) {}

@ArgsType()
export class CardWhereArgs extends WhereQueryArgs(CardWhereInput) {}
