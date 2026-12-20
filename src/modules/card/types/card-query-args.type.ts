import { ArgsType } from '@nestjs/graphql';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';
import { ModelOrderInput } from 'src/common/filters/model-order-input.type';
import { ModelWhereInput } from 'src/common/filters/model-where-input.type';
import { DefaultQueryArgs, WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { RulingWhereInput } from 'src/modules/ruling/types/ruling-query-args.type';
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

export const PriceWhereInput = ModelWhereInput(LatestPrice, {
  name: 'Price',
  include: ['usd', 'usd_foil', 'usd_etched', 'eur', 'eur_foil', 'eur_etched', 'tix'],
});

/**
 * The columns that cards and their faces both have. Cards with faces keep most of these only on
 * the faces (e.g. oracle_text, power), so filters on them also match the faces. Not layout: on
 * a face it is the layout of that face.
 */
const CARD_FACE_COLUMNS: ModelField<Card>[] = [
  'name',
  'printed_name',
  'flavor_name',
  'mana_cost',
  'cmc',
  'colors',
  'color_indicator',
  'type_line',
  'printed_type_line',
  'oracle_text',
  'printed_text',
  'flavor_text',
  'power',
  'toughness',
  'loyalty',
  'defense',
  'artist',
  'illustration_id',
  'watermark',
  'oracle_id',
];

const CARD_WHERE_DESCRIPTION = [
  'Filters cards. A card matches when every given field matches.',
  'Cards with several faces, such as transform and adventure cards, keep most of their game text on their faces. So the fields that cards and faces both have match when the card or one of its faces matches; their descriptions say so. For example, `name: { eq: "Insectile Aberration" }` finds Delver of Secrets by its back face.',
  [
    '- Fields in the same filter object must match on the same part: the card or one face. `{ power: { eq: "2" }, toughness: { eq: "2" } }` finds 2/2s.',
    '- In `and`, each filter is checked on its own, so different faces can match them: `and: [{ type_line: { iLike: "%Instant%" } }, { oracle_text: { iLike: "%flying%" } }]` finds Brazen Borrower, whose creature face has flying and whose adventure is an instant.',
    '- `isNull: true` matches when no part has a value, and `not` when no part matches.',
    '- To find only cards with faces, also filter by `layout`, e.g. `layout: { in: [transform, modal_dfc] }`.',
  ].join('\n'),
].join('\n\n');

export const CardWhereInput = ModelWhereInput(Card, {
  description: CARD_WHERE_DESCRIPTION,
  exclude: CARD_URI_COLUMNS,
  relations: {
    rulings: () => RulingWhereInput,
    prices: () => PriceWhereInput,
  },
  sharedFields: { card_faces: CARD_FACE_COLUMNS },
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
