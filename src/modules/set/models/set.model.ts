import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UUIDResolver } from 'graphql-scalars';
import {
  Column,
  CreatedAt,
  DataType,
  DefaultScope,
  HasMany,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { Card } from 'src/modules/card/models/card.model';
import { SetType } from '../types/set.enums';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
} from 'class-validator';
import type { HasManyGetAssociationsMixin, Optional } from 'sequelize';

export interface SetAttributes {
  id: string;
  object: string;
  code: string;
  mtgo_code: string | null;
  arena_code: string | null;
  tcgplayer_id: number | null;
  name: string;
  set_type: SetType;
  released_at: Date | null;
  block_code: string | null;
  block: string | null;
  parent_set_code: string | null;
  card_count: number;
  printed_size: number | null;
  digital: boolean;
  foil_only: boolean;
  nonfoil_only: boolean;
  scryfall_uri: string;
  uri: string;
  icon_svg_uri: string;
  search_uri: string;
  created_at: Date;
  updated_at: Date;
}

export interface SetCreationAttributes extends Optional<
  SetAttributes,
  'created_at' | 'updated_at'
> {}

export const setUpdateFields: Array<keyof SetCreationAttributes> = [
  'object',
  'code',
  'mtgo_code',
  'arena_code',
  'tcgplayer_id',
  'name',
  'set_type',
  'released_at',
  'block_code',
  'block',
  'parent_set_code',
  'card_count',
  'printed_size',
  'digital',
  'foil_only',
  'nonfoil_only',
  'scryfall_uri',
  'uri',
  'icon_svg_uri',
  'search_uri',
];

@DefaultScope(() => ({
  attributes: ['id'],
}))
@Table({ tableName: 'Sets', underscored: true, timestamps: true })
@ObjectType()
export class Set extends Model<SetAttributes, SetCreationAttributes> {
  //Core Set Fields
  @Column({
    primaryKey: true,
    type: DataType.UUID,
  })
  @Field(() => UUIDResolver)
  @IsUUID()
  override id: string;

  @Column(DataType.STRING)
  @Field()
  @IsString()
  object: string;

  @Column(DataType.STRING)
  @Field(() => String)
  @IsString()
  code: string;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  mtgo_code: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  arena_code: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  tcgplayer_id: number | null;

  @Column(DataType.STRING)
  @Field()
  @IsString()
  name: string;

  @Column(DataType.STRING)
  @Field(() => SetType)
  @IsEnum(SetType)
  set_type: SetType;

  @Column(DataType.DATE)
  @Field(() => Date, { nullable: true })
  @IsOptional()
  @IsDateString() // Scryfall sends 'YYYY-MM-DD'; Sequelize stores it as a date
  released_at: Date | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  block_code: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  block: string | null;

  @Column(DataType.STRING)
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  parent_set_code: string | null;

  @Column(DataType.INTEGER)
  @Field(() => Int)
  @IsInt()
  card_count: number;

  @Column(DataType.INTEGER)
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  printed_size: number | null;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  digital: boolean;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  foil_only: boolean;

  @Column(DataType.BOOLEAN)
  @Field()
  @IsBoolean()
  nonfoil_only: boolean;

  @Column(DataType.STRING)
  @Field()
  @IsUrl()
  scryfall_uri: string;

  @Column(DataType.STRING)
  @Field()
  @IsUrl()
  uri: string;

  @Column(DataType.STRING)
  @Field()
  @IsUrl()
  icon_svg_uri: string;

  @Column(DataType.STRING)
  @Field()
  @IsUrl()
  search_uri: string;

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

  @HasMany(() => Card)
  cards: Card[];

  declare getCards: HasManyGetAssociationsMixin<Card>;
}
