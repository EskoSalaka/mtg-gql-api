import { Field, Float, ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreatedAt,
  DataType,
  DefaultScope,
  ForeignKey,
  Index,
  Model,
  PrimaryKey,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { Card } from './card.model';
import { UUIDResolver } from 'graphql-scalars';
import { Color, Layout } from '../types/card.enums';
import { CardImagery } from '../types/card-imagery.type';
import { Optional } from 'sequelize';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export interface CardFaceAttributes {
  id: string;
  artist: string | null;
  artist_id: string | null;
  cmc: number | null;
  color_indicator: Color[] | null;
  colors: Color[] | null;
  defense: string | null;
  flavor_name: string | null;
  flavor_text: string | null;
  illustration_id: string | null;
  image_uris: CardImagery | null;
  layout: Layout | null;
  loyalty: string | null;
  mana_cost: string;
  name: string;
  object: string;
  oracle_id: string | null;
  oracle_text: string | null;
  power: string | null;
  printed_name: string | null;
  printed_text: string | null;
  printed_type_line: string | null;
  toughness: string | null;
  type_line: string | null;
  watermark: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface CardFaceCreationAttributes extends Optional<
  CardFaceAttributes,
  'id' | 'created_at' | 'updated_at'
> {}

export const cardFaceUpdateFields: Array<keyof CardFaceCreationAttributes> = [
  'artist',
  'artist_id',
  'cmc',
  'color_indicator',
  'colors',
  'defense',
  'flavor_name',
  'flavor_text',
  'illustration_id',
  'image_uris',
  'layout',
  'loyalty',
  'mana_cost',
  'name',
  'object',
  'oracle_id',
  'oracle_text',
  'power',
  'printed_name',
  'printed_text',
  'printed_type_line',
  'toughness',
  'type_line',
  'watermark',
];
@DefaultScope(() => ({
  attributes: ['id'],
}))
@Table({ tableName: 'CardFaces', underscored: true, timestamps: true })
@ObjectType()
export class CardFace extends Model<CardFaceAttributes, CardFaceCreationAttributes> {
  @Column({
    type: DataType.STRING,
    primaryKey: true,
  })
  @Field()
  @Index
  @IsString()
  override id: string;

  @ForeignKey(() => Card)
  @PrimaryKey
  @Column(DataType.UUID)
  @Field(() => UUIDResolver)
  @Index
  @IsUUID()
  card_id: string;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  artist: string | null;

  @Column(DataType.STRING)
  @Field(() => UUIDResolver, { nullable: true })
  @IsOptional()
  @IsUUID()
  artist_id: string | null;

  @Column(DataType.DECIMAL)
  @Field(() => Float, { nullable: true })
  @IsOptional()
  @IsNumber()
  cmc: number | null;

  @Column(DataType.JSONB)
  @Field(() => [Color], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsEnum(Color, { each: true })
  color_indicator: Color[] | null;

  @Column(DataType.JSONB)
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

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsUUID()
  illustration_id: string | null;

  @Column(DataType.JSONB)
  @Field(() => CardImagery, { nullable: true })
  @IsOptional()
  @ValidateNested()
  @Type(() => CardImagery)
  image_uris: CardImagery | null;

  @Column(DataType.STRING)
  @Field(() => Layout, { nullable: true })
  @IsOptional()
  @IsEnum(Layout)
  layout: Layout | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  loyalty: string | null;

  @Column(DataType.STRING)
  @Field()
  @Index
  @IsString() // empty on most faces, e.g. the back of a transform card
  mana_cost: string;

  @Column(DataType.STRING)
  @Field()
  @Index
  @IsString()
  name: string;

  @Column(DataType.STRING)
  @Field()
  @IsString()
  object: string;

  @Column(DataType.UUID)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsUUID()
  oracle_id: string | null;

  @Column(DataType.TEXT('long'))
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  oracle_text: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  power: string | null;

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

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  watermark: string | null;

  @CreatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  created_at: Date;

  @UpdatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  updated_at: Date;
}
