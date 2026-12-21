import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UUIDResolver } from 'graphql-scalars';
import {
  Column,
  CreatedAt,
  DataType,
  DefaultScope,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import type { Optional } from 'sequelize';
import { Color } from 'src/modules/card/types/card.enums';
import { IsArray, IsBoolean, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';

export interface SymbologyAttributes {
  id: string;
  object: string;
  symbol: string;
  svg_uri: string;
  loose_variant: string | null;
  english: string;
  transposable: boolean;
  represents_mana: boolean;
  appears_in_mana_costs: boolean;
  mana_value: number | null;
  hybrid: boolean;
  phyrexian: boolean;
  cmc: number | null;
  funny: boolean;
  colors: Color[];
  gatherer_alternates: string[] | null;
  created_at: Date;
  updated_at: Date;
}

export interface SymbologyCreationAttributes extends Optional<
  SymbologyAttributes,
  'id' | 'created_at' | 'updated_at'
> {}

@DefaultScope(() => ({
  attributes: ['id'],
}))
@Table({ tableName: 'Symbology', underscored: true, timestamps: true })
@ObjectType()
export class Symbology extends Model<SymbologyAttributes, SymbologyCreationAttributes> {
  @Column({
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  @Field(() => UUIDResolver)
  override id: string;

  @Column({
    type: DataType.STRING,
  })
  @Field(() => String)
  @IsString()
  object: string;

  @Column({
    type: DataType.STRING,
  })
  @Field(() => String)
  @IsString()
  symbol: string;

  @Column({
    type: DataType.STRING,
  })
  @Field(() => String)
  @IsString()
  svg_uri: string;

  @Column({
    type: DataType.STRING,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  loose_variant: string | null;

  @Column({
    type: DataType.STRING,
  })
  @Field(() => String)
  @IsString()
  english: string;

  @Column({
    type: DataType.BOOLEAN,
  })
  @Field(() => Boolean)
  @IsBoolean()
  transposable: boolean;

  @Column({
    type: DataType.BOOLEAN,
  })
  @Field(() => Boolean)
  @IsBoolean()
  represents_mana: boolean;

  @Column({
    type: DataType.BOOLEAN,
  })
  @Field(() => Boolean)
  @IsBoolean()
  appears_in_mana_costs: boolean;

  @Column({
    type: DataType.INTEGER,
  })
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsNumber() // not IsInt: half-mana symbols such as {½} are 0.5
  mana_value: number | null;

  @Column({
    type: DataType.BOOLEAN,
  })
  @Field(() => Boolean)
  @IsBoolean()
  hybrid: boolean;

  @Column({
    type: DataType.BOOLEAN,
  })
  @Field(() => Boolean)
  @IsBoolean()
  phyrexian: boolean;

  @Column({
    type: DataType.INTEGER,
  })
  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsNumber() // not IsInt: half-mana symbols such as {½} are 0.5
  cmc: number | null;

  @Column({
    type: DataType.BOOLEAN,
  })
  @Field(() => Boolean)
  @IsBoolean()
  funny: boolean;

  @Column(DataType.JSONB)
  @Field(() => [Color])
  @IsArray()
  @IsEnum(Color, { each: true })
  colors: Color[];

  @Column(DataType.JSONB)
  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  gatherer_alternates: string[] | null;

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
