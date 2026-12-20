import {
  BelongsTo,
  Column,
  DataType,
  DefaultScope,
  ForeignKey,
  HasMany,
  HasOne,
  Index,
  Model,
  Table,
} from 'sequelize-typescript';
import Color from '../types/color.type';
import ManaType from '../types/mana-type.type';
import Game from '../types/game.type';
import GameChangerCategory from '../types/game-changer-category.type';
import Rarity from '../types/rarity.type';
import BorderColor from '../types/border-color.type';
import ImageStatus from '../types/image-status.type';
import SecurityStamp from '../types/security-stamp.type';
import Finish from '../types/finish.type';
import SetType from 'src/modules/set/types/set-type.type';
import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { URLResolver, UUIDResolver } from 'graphql-scalars';
import Language from '../types/language.type';
import { CardImagery } from '../types/card-imagery.type';
import { CardFace } from './card-face.model';
import { Set } from 'src/modules/set/models/set.model';
import Layout from '../types/layout.type';
import Frame from '../types/frame.type';
import FrameEffect from '../types/frame-effect.type';
import { Legalities } from '../types/legalities.type';
import { RelatedCardInfo } from '../types/related-object.type';
import { Ruling } from '../../ruling/models/ruling.model';
import { LatestPrice, Price } from './price.model';
import { CardPreview } from '../types/card-preview.type';
import { CardRelatedUris } from '../types/card-related-uris.type';
import { CardPurchaseUris } from '../types/card-purchase-uris.type';

export interface CardAttributes {
  //Core Card Fields
  id: string;
  lang: Language;
  arena_id: number | null;
  mtgo_id: number | null;
  mtgo_foil_id: number | null;
  multiverse_ids: number[] | null;
  resource_id: string | null;
  tcgplayer_id: number | null;
  tcgplayer_etched_id: number | null;
  cardmarket_id: number | null;
  object: string;
  layout: string;
  oracle_id: string | null;
  prints_search_uri: string;
  rulings_uri: string;
  scryfall_uri: string;
  uri: string;

  //Gameplay Fields
  all_parts: any | null;
  cmc: number | null;
  color_identity: Color[];
  color_indicator: Color[] | null;
  colors: Color[] | null;
  defense: string | null;
  edhrec_rank: number | null;
  game_changer: boolean | null;
  game_changer_category: GameChangerCategory | null;
  hand_modifier: string | null;
  keywords: string[];
  legalities: Legalities;
  life_modifier: string | null;
  loyalty: string | null;
  mana_cost: string | null;
  name: string;
  oracle_text: string | null;
  penny_rank: number | null;
  power: string | null;
  produced_mana: ManaType[] | null;
  reserved: boolean;
  toughness: string | null;
  type_line: string | null;

  //Print Fields
  artist: string | null;
  artist_ids: string[] | null;
  attraction_lights: number[] | null;
  booster: boolean;
  border_color: BorderColor;
  card_back_id: string | null;
  collector_number: string;
  content_warning: boolean | null;
  digital: boolean;
  finishes: Finish[] | null;
  flavor_name: string | null;
  flavor_text: string | null;
  frame_effects: string[] | null;
  frame: string;
  full_art: boolean;
  games: Game[] | null;
  highres_image: boolean;
  illustration_id: string | null;
  image_status: ImageStatus;
  image_uris: CardImagery | null;
  oversized: boolean;
  prices: Price;
  printed_name: string | null;
  printed_text: string | null;
  printed_type_line: string | null;
  promo: boolean;
  promo_types: string[] | null;
  purchase_uris: CardPurchaseUris | null;
  rarity: Rarity;
  related_uris: CardRelatedUris | null;
  released_at: Date;
  reprint: boolean;
  scryfall_set_uri: string;
  set_name: string;
  set_search_uri: string;
  set_type: SetType;
  set_uri: string;
  set_code: string;
  set_id: string;
  story_spotlight: boolean;
  textless: boolean;
  variation: boolean;
  variation_of: string | null;
  security_stamp: SecurityStamp | null;
  watermark: string | null;
  preview: CardPreview | null;
}

export interface CardCreationAttributes extends CardAttributes {}

// Every column except the primary key, so re-running the update refreshes all card data.
// `prices` is not listed: it is stored in the Price / LatestPrice tables, not on Card.
export const cardUpdateFields: Array<keyof CardCreationAttributes> = [
  //Core Card Fields
  'lang',
  'arena_id',
  'mtgo_id',
  'mtgo_foil_id',
  'multiverse_ids',
  'resource_id',
  'tcgplayer_id',
  'tcgplayer_etched_id',
  'cardmarket_id',
  'object',
  'layout',
  'oracle_id',
  'prints_search_uri',
  'rulings_uri',
  'scryfall_uri',
  'uri',
  //Gameplay Fields
  'all_parts',
  'cmc',
  'color_identity',
  'color_indicator',
  'colors',
  'defense',
  'edhrec_rank',
  'game_changer',
  'game_changer_category',
  'hand_modifier',
  'keywords',
  'legalities',
  'life_modifier',
  'loyalty',
  'mana_cost',
  'name',
  'oracle_text',
  'penny_rank',
  'power',
  'produced_mana',
  'reserved',
  'toughness',
  'type_line',
  //Print Fields
  'artist',
  'artist_ids',
  'attraction_lights',
  'booster',
  'border_color',
  'card_back_id',
  'collector_number',
  'content_warning',
  'digital',
  'finishes',
  'flavor_name',
  'flavor_text',
  'frame_effects',
  'frame',
  'full_art',
  'games',
  'highres_image',
  'illustration_id',
  'image_status',
  'image_uris',
  'oversized',
  'printed_name',
  'printed_text',
  'printed_type_line',
  'promo',
  'promo_types',
  'purchase_uris',
  'rarity',
  'related_uris',
  'released_at',
  'reprint',
  'scryfall_set_uri',
  'set_name',
  'set_search_uri',
  'set_type',
  'set_uri',
  'set_code',
  'set_id',
  'story_spotlight',
  'textless',
  'variation',
  'variation_of',
  'security_stamp',
  'watermark',
  'preview',
];
@DefaultScope(() => ({
  attributes: ['id', 'set_id', 'oracle_id'],
}))
@Table({ tableName: 'Cards', timestamps: true })
@ObjectType()
export class Card extends Model<CardAttributes, CardCreationAttributes> {
  //Core Card Fields
  @Column({
    primaryKey: true,
    type: DataType.UUID,
  })
  @Field(() => UUIDResolver)
  override id: string;

  @Index
  @Column(DataType.STRING)
  @Field(() => Language, { nullable: true })
  lang: Language;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  arena_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  mtgo_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  mtgo_foil_id: number | null;

  @Column(DataType.JSONB)
  @Field(() => [Int], { nullable: true })
  multiverse_ids: number[] | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  resource_id: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  tcgplayer_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  tcgplayer_etched_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  cardmarket_id: number | null;

  @Column(DataType.STRING)
  @Field()
  object: string;

  @Column(DataType.STRING)
  @Field(() => Layout)
  layout: string;

  @Index
  @Column({ type: DataType.UUID, allowNull: true })
  @Field(() => String, { nullable: true })
  oracle_id: string | null;

  @Column(DataType.STRING)
  @Field(() => URLResolver, { nullable: true })
  prints_search_uri: string;

  @Column(DataType.STRING)
  @Field(() => URLResolver, { nullable: true })
  rulings_uri: string;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  scryfall_uri: string;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  uri: string;

  //Gameplay Fields
  @Column(DataType.JSONB)
  @Field(() => [RelatedCardInfo], { nullable: true })
  all_parts: RelatedCardInfo[] | null;

  @Column(DataType.DECIMAL)
  @Field(() => Float, { nullable: true })
  cmc: number | null;

  @Column(DataType.JSONB)
  @Field(() => [Color])
  color_identity: Color[];

  @Column(DataType.JSONB)
  @Field(() => [Color], { nullable: true })
  color_indicator: Color[] | null;

  @Column(DataType.JSONB)
  @Index
  @Field(() => [Color], { nullable: true })
  colors: Color[] | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  defense: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  edhrec_rank: number | null;

  @Column(DataType.BOOLEAN)
  @Field(() => Boolean, { nullable: true })
  game_changer: boolean | null;

  @Column(DataType.STRING)
  @Field(() => GameChangerCategory, { nullable: true })
  game_changer_category: GameChangerCategory | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  hand_modifier: string | null;

  @Column(DataType.JSONB)
  @Field(() => [String])
  keywords: string[];

  @Column(DataType.JSONB)
  @Field(() => Legalities, { nullable: true })
  legalities: Legalities;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  life_modifier: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  loyalty: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  mana_cost: string | null;

  @Column(DataType.STRING)
  @Index
  @Field()
  name: string;

  @Column(DataType.TEXT('long'))
  @Field(() => String, { nullable: true })
  oracle_text: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  penny_rank: number | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  power: string | null;

  // Note, that this is not a Color, it also includes Colorless and the special {T} symbol.
  @Column(DataType.JSONB)
  @Field(() => [ManaType], { nullable: true })
  produced_mana: ManaType[] | null;

  @Column(DataType.BOOLEAN)
  @Field()
  reserved: boolean;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  toughness: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  type_line: string | null;

  //Print Fields
  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  artist: string | null;

  @Column(DataType.JSONB)
  @Field(() => [String], { nullable: true })
  artist_ids: string[] | null;

  @Column(DataType.JSONB)
  @Field(() => [Int], { nullable: true })
  attraction_lights: number[] | null;

  @Column(DataType.BOOLEAN)
  @Field()
  booster: boolean;

  @Column(DataType.STRING)
  @Field(() => BorderColor)
  border_color: BorderColor;

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  card_back_id: string | null;

  @Column(DataType.STRING)
  @Field()
  collector_number: string;

  @Column(DataType.BOOLEAN)
  @Field(() => Boolean, { nullable: true })
  content_warning: boolean | null;

  @Column(DataType.BOOLEAN)
  @Field()
  digital: boolean;

  @Column(DataType.JSONB)
  @Field(() => [Finish], { nullable: true })
  finishes: Finish[] | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  flavor_name: string | null;

  @Column(DataType.TEXT('long'))
  @Field(() => String, { nullable: true })
  flavor_text: string | null;

  @Column(DataType.JSONB)
  @Field(() => [FrameEffect], { nullable: true })
  frame_effects: string[] | null;

  @Column(DataType.STRING)
  @Field(() => Frame)
  frame: string;

  @Column(DataType.BOOLEAN)
  @Field()
  full_art: boolean;

  @Column(DataType.JSONB)
  @Field(() => [Game], { nullable: true })
  games: Game[] | null;

  @Column(DataType.BOOLEAN)
  @Field()
  highres_image: boolean;

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  illustration_id: string | null;

  @Column(DataType.STRING)
  @Field(() => ImageStatus)
  image_status: ImageStatus;

  @Column(DataType.JSONB)
  @Field(() => CardImagery, { nullable: true })
  image_uris: CardImagery | null;

  @Column(DataType.BOOLEAN)
  @Field()
  oversized: boolean;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  printed_name: string | null;

  @Column(DataType.TEXT('long'))
  @Field(() => String, { nullable: true })
  printed_text: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  printed_type_line: string | null;

  @Column(DataType.BOOLEAN)
  @Field()
  promo: boolean;

  @Column(DataType.JSONB)
  @Field(() => [String], { nullable: true })
  promo_types: string[] | null;

  @Column(DataType.JSONB)
  @Field(() => CardPurchaseUris, { nullable: true })
  purchase_uris: CardPurchaseUris | null;

  @Column(DataType.STRING)
  @Field(() => Rarity)
  rarity: Rarity;

  @Column(DataType.JSONB)
  @Field(() => CardRelatedUris, { nullable: true })
  related_uris: CardRelatedUris | null;

  @Column(DataType.DATE)
  @Field()
  released_at: Date;

  @Column(DataType.BOOLEAN)
  @Field()
  reprint: boolean;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  scryfall_set_uri: string;

  @Column(DataType.STRING)
  @Field()
  set_name: string;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  set_search_uri: string;

  @Column(DataType.STRING)
  @Field(() => SetType)
  set_type: SetType;

  @Column(DataType.STRING)
  @Field()
  set_uri: string;

  @Column(DataType.STRING)
  @Field()
  set_code: string;

  @Column(DataType.UUID)
  @ForeignKey(() => Set)
  @Field(() => UUIDResolver)
  set_id: string;

  @Column(DataType.BOOLEAN)
  @Field()
  story_spotlight: boolean;

  @Column(DataType.BOOLEAN)
  @Field()
  textless: boolean;

  @Column(DataType.BOOLEAN)
  @Field()
  variation: boolean;

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  variation_of: string | null;

  @Column(DataType.STRING)
  @Field(() => SecurityStamp, { nullable: true })
  security_stamp: SecurityStamp | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  watermark: string | null;

  @Column(DataType.JSONB)
  @Field(() => CardPreview, { nullable: true })
  preview: CardPreview | null;

  // Associations
  @HasMany(() => CardFace)
  @Field(() => [CardFace], { nullable: true })
  card_faces: CardFace[] | null;

  @HasMany(() => Ruling, {
    as: 'rulings',
    constraints: false,
    sourceKey: 'oracle_id',
    foreignKey: 'oracle_id',
  })
  @Field(() => [Ruling], { nullable: true })
  rulings: Ruling[] | null;

  @HasMany(() => Price)
  @Field(() => Price)
  prices_history: Price[] | null;

  @HasOne(() => LatestPrice)
  @Field(() => LatestPrice)
  prices: LatestPrice | null;

  @Field(() => Set, { name: 'set' })
  @BelongsTo(() => Set)
  Set: typeof Set;
}
