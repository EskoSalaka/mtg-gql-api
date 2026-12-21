import { Field, ObjectType } from '@nestjs/graphql';
import {
  Column,
  CreatedAt,
  DataType,
  DefaultScope,
  HasMany,
  Index,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { Optional } from 'sequelize';
import { Type } from 'class-transformer';
import { IsDate, IsString, IsUUID } from 'class-validator';
import { Card } from 'src/modules/card/models/card.model';

export interface RulingAttributes {
  id: string;
  oracle_id: string;
  source: string;
  published_at: Date;
  comment: string;
  created_at: Date;
  updated_at: Date;
}

export interface RulingCreationAttributes extends Optional<
  RulingAttributes,
  'id' | 'created_at' | 'updated_at'
> {}

export const rulingUpdateFields: Array<keyof RulingAttributes> = [
  'source',
  'published_at',
  'comment',
];

@DefaultScope(() => ({
  attributes: ['id'],
}))
@Table({ tableName: 'Rulings', underscored: true, timestamps: true })
@ObjectType()
export class Ruling extends Model<RulingAttributes, RulingCreationAttributes> {
  @Column({
    type: DataType.UUID,
    primaryKey: true,
    defaultValue: DataType.UUIDV4,
  })
  @Field(() => String)
  override id: string;

  @Index
  @Column({
    type: DataType.UUID,
  })
  @Field(() => String)
  @IsUUID()
  oracle_id: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  @Index
  @Field(() => String)
  @IsString()
  source: string;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  @Index
  @Field(() => Date)
  @Type(() => Date)
  @IsDate()
  published_at: Date;

  @Column({
    type: DataType.TEXT,
    allowNull: false,
  })
  @Index
  @Field(() => String)
  @IsString()
  comment: string;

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

  @HasMany(() => Card, {
    as: 'cards',
    constraints: false,
    sourceKey: 'oracle_id',
    foreignKey: 'oracle_id',
  })
  @Field(() => [Card])
  cards: Card[];
}
