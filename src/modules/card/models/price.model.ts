import { Field, ObjectType } from '@nestjs/graphql';
import { Column, DataType, DefaultScope, ForeignKey, Model, Table } from 'sequelize-typescript';

import { Optional } from 'sequelize';
import { Card } from './card.model';
import { UUIDResolver } from 'graphql-scalars';
import { IsOptional, IsString, IsUUID } from 'class-validator';

export interface PriceAttributes {
  id: string;
  card_id: string;
  usd: string | null;
  usd_foil: string | null;
  usd_etched: string | null;
  eur: string | null;
  eur_foil: string | null;
  eur_etched: string | null;
  tix: string | null;
  created_at: Date | null;
  updated_at: Date | null;
}

export interface PriceCreationAttributes extends Optional<
  PriceAttributes,
  'id' | 'created_at' | 'updated_at'
> {}

export const priceUpdateFields: Array<keyof PriceAttributes> = [
  'usd',
  'usd_foil',
  'usd_etched',
  'eur',
  'eur_foil',
  'eur_etched',
  'tix',
  'updated_at',
];
@DefaultScope(() => ({
  attributes: ['id'],
}))
@Table({ tableName: 'Prices', underscored: true, timestamps: true })
@ObjectType()
export class Price extends Model<PriceAttributes, PriceCreationAttributes> {
  @Column({
    type: DataType.STRING,
    primaryKey: true,
    defaultValue: DataType.UUIDV4,
  })
  @Field()
  override id: string;

  @ForeignKey(() => Card)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  @Field(() => UUIDResolver)
  @IsUUID()
  card_id: string;

  @Column({
    type: DataType.DECIMAL,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  usd: string | null;

  @Column({
    type: DataType.DECIMAL,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  usd_foil: string | null;

  @Column({
    type: DataType.DECIMAL,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  usd_etched: string | null;

  @Column({
    type: DataType.DECIMAL,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  eur: string | null;

  @Column({
    type: DataType.DECIMAL,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  eur_foil: string | null;

  @Column({
    type: DataType.DECIMAL,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  eur_etched: string | null;

  @Column({
    type: DataType.DECIMAL,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  @IsOptional()
  @IsString()
  tix: string | null;

  @Field(() => Date, { nullable: true })
  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  created_at: Date | null;

  @Field(() => Date, { nullable: true })
  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  updated_at: Date | null;
}

@Table({ tableName: 'LatestPrices', underscored: true, timestamps: true })
@ObjectType()
export class LatestPrice extends Price {
  @ForeignKey(() => Card)
  @Column({
    type: DataType.UUID,
    allowNull: false,
    unique: true,
  })
  @Field(() => UUIDResolver)
  override card_id: string;
}
