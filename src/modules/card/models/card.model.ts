import type { Optional } from 'sequelize';
import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  DefaultScope,
  ForeignKey,
  HasMany,
  HasOne,
  Index,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import {
  BorderColor,
  Color,
  Finish,
  Frame,
  FrameEffect,
  Game,
  GameChangerCategory,
  ImageStatus,
  Language,
  Layout,
  ManaType,
  Rarity,
  SecurityStamp,
} from '../types/card.enums';
import { SetType } from 'src/modules/set/types/set.enums';
import { Field, Float, Int, ObjectType } from '@nestjs/graphql';
import { URLResolver, UUIDResolver } from 'graphql-scalars';
import { CardImagery } from '../types/card-imagery.type';
import { CardFace } from './card-face.model';
import { Set } from 'src/modules/set/models/set.model';
import { Legalities } from '../types/legalities.type';
import { RelatedCardInfo } from '../types/related-object.type';
import { Ruling } from '../../ruling/models/ruling.model';
import { LatestPrice, Price } from './price.model';
import { CardPreview } from '../types/card-preview.type';
import { CardRelatedUris } from '../types/card-related-uris.type';
import { CardPurchaseUris } from '../types/card-purchase-uris.type';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsDefined,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export interface CardAttributes {
  //Core Card Fields
  id: string;
  lang: Language | null;
  arena_id: number | null;
  mtgo_id: number | null;
  mtgo_foil_id: number | null;
  multiverse_ids: number[] | null;
  resource_id: string | null;
  tcgplayer_id: number | null;
  tcgplayer_etched_id: number | null;
  cardmarket_id: number | null;
  object: string;
  layout: Layout;
  oracle_id: string | null;
  prints_search_uri: string | null;
  rulings_uri: string | null;
  scryfall_uri: string;
  uri: string;

  //Gameplay Fields
  all_parts: RelatedCardInfo[] | null;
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
  legalities: Legalities | null;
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
  frame_effects: FrameEffect[] | null;
  frame: Frame;
  full_art: boolean;
  games: Game[] | null;
  highres_image: boolean;
  illustration_id: string | null;
  image_status: ImageStatus;
  image_uris: CardImagery | null;
  oversized: boolean;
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
  created_at: Date;
  updated_at: Date;
}

export interface CardCreationAttributes extends Optional<
  CardAttributes,
  'created_at' | 'updated_at'
> {}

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
  @IsUUID()
  override id: string;

  @Index
  @Column(DataType.STRING)
  @Field(() => Language, { nullable: true })
  @IsEnum(Language)
  lang: Language | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  arena_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  mtgo_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  mtgo_foil_id: number | null;

  @Column(DataType.JSONB)
  @Field(() => [Int], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  multiverse_ids: number[] | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  resource_id: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  tcgplayer_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  tcgplayer_etched_id: number | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  cardmarket_id: number | null;

  @Column(DataType.STRING)
  @Field()
  @IsString()
  object: string;

  @Column(DataType.STRING)
  @Field(() => Layout)
  @IsEnum(Layout)
  layout: Layout;

  @Index
  @Column({ type: DataType.UUID, allowNull: true })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsUUID()
  oracle_id: string | null;

  @Column(DataType.STRING)
  @Field(() => URLResolver, { nullable: true })
  @IsUrl()
  prints_search_uri: string | null;

  @Column(DataType.STRING)
  @Field(() => URLResolver, { nullable: true })
  @IsUrl()
  rulings_uri: string | null;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  @IsUrl()
  scryfall_uri: string;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  @IsUrl()
  uri: string;

  //Gameplay Fields
  @Column(DataType.JSONB)
  @Field(() => [RelatedCardInfo], { nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RelatedCardInfo)
  all_parts: RelatedCardInfo[] | null;

  @Column(DataType.DECIMAL)
  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  cmc: number | null;

  @Column(DataType.JSONB)
  @Field(() => [Color])
  @IsArray()
  @IsEnum(Color, { each: true })
  color_identity: Color[];

  @Column(DataType.JSONB)
  @Field(() => [Color], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(Color, { each: true })
  color_indicator: Color[] | null;

  @Column(DataType.JSONB)
  @Index
  @Field(() => [Color], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(Color, { each: true })
  colors: Color[] | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  defense: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  edhrec_rank: number | null;

  @Column(DataType.BOOLEAN)
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  game_changer: boolean | null;

  @Column(DataType.STRING)
  @Field(() => GameChangerCategory, { nullable: true })
  @IsOptional()
  @IsEnum(GameChangerCategory)
  game_changer_category: GameChangerCategory | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  hand_modifier: string | null;

  @Column(DataType.JSONB)
  @Field(() => [String])
  @IsArray()
  @IsString({ each: true })
  keywords: string[];

  @Column(DataType.JSONB)
  @Field(() => Legalities, { nullable: true })
  @IsDefined()
  @ValidateNested()
  @Type(() => Legalities)
  legalities: Legalities | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  life_modifier: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  loyalty: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  mana_cost: string | null;

  @Column(DataType.STRING)
  @Index
  @Field()
  @IsString()
  name: string;

  @Column(DataType.TEXT('long'))
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  oracle_text: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  penny_rank: number | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  power: string | null;

  // Note, that this is not a Color, it also includes Colorless and the special {T} symbol.
  @Column(DataType.JSONB)
  @Field(() => [ManaType], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(ManaType, { each: true })
  produced_mana: ManaType[] | null;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  reserved: boolean;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  toughness: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  type_line: string | null;

  //Print Fields
  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  artist: string | null;

  @Column(DataType.JSONB)
  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  artist_ids: string[] | null;

  @Column(DataType.JSONB)
  @Field(() => [Int], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  attraction_lights: number[] | null;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  booster: boolean;

  @Column(DataType.STRING)
  @Field(() => BorderColor)
  @IsEnum(BorderColor)
  border_color: BorderColor;

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsUUID()
  card_back_id: string | null;

  @Column(DataType.STRING)
  @Field()
  @IsString()
  collector_number: string;

  @Column(DataType.BOOLEAN)
  @Field(() => Boolean, { nullable: true })
  @IsOptional()
  @IsBoolean()
  content_warning: boolean | null;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  digital: boolean;

  @Column(DataType.JSONB)
  @Field(() => [Finish], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(Finish, { each: true })
  finishes: Finish[] | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  flavor_name: string | null;

  @Column(DataType.TEXT('long'))
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  flavor_text: string | null;

  @Column(DataType.JSONB)
  @Field(() => [FrameEffect], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(FrameEffect, { each: true })
  frame_effects: FrameEffect[] | null;

  @Column(DataType.STRING)
  @Field(() => Frame)
  @IsEnum(Frame)
  frame: Frame;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  full_art: boolean;

  @Column(DataType.JSONB)
  @Field(() => [Game], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(Game, { each: true })
  games: Game[] | null;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  highres_image: boolean;

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsUUID()
  illustration_id: string | null;

  @Column(DataType.STRING)
  @Field(() => ImageStatus)
  @IsEnum(ImageStatus)
  image_status: ImageStatus;

  @Column(DataType.JSONB)
  @Field(() => CardImagery, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => CardImagery)
  image_uris: CardImagery | null;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  oversized: boolean;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  printed_name: string | null;

  @Column(DataType.TEXT('long'))
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  printed_text: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  printed_type_line: string | null;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  promo: boolean;

  @Column(DataType.JSONB)
  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  promo_types: string[] | null;

  @Column(DataType.JSONB)
  @Field(() => CardPurchaseUris, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => CardPurchaseUris)
  purchase_uris: CardPurchaseUris | null;

  @Column(DataType.STRING)
  @Field(() => Rarity)
  @IsEnum(Rarity)
  rarity: Rarity;

  @Column(DataType.JSONB)
  @Field(() => CardRelatedUris, { nullable: true })
  @IsDefined()
  @ValidateNested()
  @Type(() => CardRelatedUris)
  related_uris: CardRelatedUris | null;

  @Column(DataType.DATE)
  @Field()
  @IsDateString() // Scryfall sends 'YYYY-MM-DD'; Sequelize stores it as a date
  released_at: Date;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  reprint: boolean;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  @IsUrl()
  scryfall_set_uri: string;

  @Column(DataType.STRING)
  @Field()
  @IsString()
  set_name: string;

  @Column(DataType.STRING)
  @Field(() => URLResolver)
  @IsUrl()
  set_search_uri: string;

  @Column(DataType.STRING)
  @Field(() => SetType)
  @IsEnum(SetType)
  set_type: SetType;

  @Column(DataType.STRING)
  @Field()
  @IsUrl()
  set_uri: string;

  @Column(DataType.STRING)
  @Field()
  @IsString() // Scryfall calls it `set`, see CardDTO
  set_code: string;

  @Index
  @Column(DataType.UUID)
  @ForeignKey(() => Set)
  @Field(() => UUIDResolver)
  @IsUUID()
  set_id: string;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  story_spotlight: boolean;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  textless: boolean;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  variation: boolean;

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsUUID()
  variation_of: string | null;

  @Column(DataType.STRING)
  @Field(() => SecurityStamp, { nullable: true })
  @IsOptional()
  @IsEnum(SecurityStamp)
  security_stamp: SecurityStamp | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  watermark: string | null;

  @Column(DataType.JSONB)
  @Field(() => CardPreview, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => CardPreview)
  preview: CardPreview | null;

  @CreatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
    field: 'createdAt', // Cards isn't underscored, unlike the other tables
  })
  created_at: Date;

  @UpdatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
    field: 'updatedAt',
  })
  updated_at: Date;

  // Associations
  @HasMany(() => CardFace)
  @Field(() => [CardFace])
  card_faces: CardFace[];

  @HasMany(() => Ruling, {
    as: 'rulings',
    constraints: false,
    sourceKey: 'oracle_id',
    foreignKey: 'oracle_id',
  })
  @Field(() => [Ruling])
  rulings: Ruling[];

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
