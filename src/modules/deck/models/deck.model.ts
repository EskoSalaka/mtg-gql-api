import { Field, ObjectType } from '@nestjs/graphql';
import { UUIDResolver } from 'graphql-scalars';
import type { Optional } from 'sequelize';
import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Index,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { User } from 'src/modules/user/models/user.model';
import { DeckFormat, DeckVisibility } from '../types/deck.enums';

export interface DeckAttributes {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  visibility: DeckVisibility;
  cloned_from_id: string | null;
  format: DeckFormat;
  created_at: Date;
  updated_at: Date;
}

export interface DeckCreationAttributes extends Optional<
  DeckAttributes,
  'id' | 'description' | 'visibility' | 'cloned_from_id' | 'format' | 'created_at' | 'updated_at'
> {}

@Table({ tableName: 'Decks', underscored: true, timestamps: true })
@ObjectType({ description: 'A deck of cards. Only its owner can change it.' })
export class Deck extends Model<DeckAttributes, DeckCreationAttributes> {
  @Column({
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  @Field(() => UUIDResolver)
  override id: string;

  @ForeignKey(() => User)
  @Index
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  owner_id: string;

  @BelongsTo(() => User, { onDelete: 'CASCADE' })
  owner: User;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  @Field()
  name: string;

  @Column({
    type: DataType.TEXT,
    allowNull: true,
  })
  @Field(() => String, { nullable: true })
  description: string | null;

  @Index
  @Column({
    type: DataType.STRING,
    allowNull: false,
    defaultValue: DeckVisibility.private,
    validate: { isIn: [Object.values(DeckVisibility)] },
  })
  @Field(() => DeckVisibility)
  visibility: DeckVisibility;

  @ForeignKey(() => Deck)
  @Column({
    type: DataType.UUID,
    allowNull: true,
  })
  @Field(() => UUIDResolver, {
    nullable: true,
    description:
      "The deck this one was cloned from. Null if it wasn't, or if that deck is deleted.",
  })
  cloned_from_id: string | null;

  @BelongsTo(() => Deck, { onDelete: 'SET NULL' })
  cloned_from: Deck | null;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    defaultValue: DeckFormat.casual,
    validate: { isIn: [Object.values(DeckFormat)] },
  })
  @Field(() => DeckFormat)
  format: DeckFormat;

  @CreatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  @Field()
  created_at: Date;

  @UpdatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  @Field({ description: 'When the deck or its cards last changed.' })
  updated_at: Date;
}
