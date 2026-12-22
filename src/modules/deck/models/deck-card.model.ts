import { Field, Int, ObjectType } from '@nestjs/graphql';
import { BelongsTo, Column, DataType, ForeignKey, Index, Model, Table } from 'sequelize-typescript';
import { Card } from 'src/modules/card/models/card.model';
import { DeckBoard } from '../types/deck.enums';
import { Deck } from './deck.model';

export interface DeckCardAttributes {
  deck_id: string;
  card_id: string;
  board: DeckBoard;
  quantity: number;
}

// A deck has a card at most once per board, so the deck, card and board are the primary key
@Table({ tableName: 'DeckCards', underscored: true, timestamps: false })
@ObjectType({ description: 'The copies of a card in one board of a deck.' })
export class DeckCard extends Model<DeckCardAttributes> {
  @ForeignKey(() => Deck)
  @Column({
    primaryKey: true,
    type: DataType.UUID,
  })
  deck_id: string;

  @BelongsTo(() => Deck, { onDelete: 'CASCADE' })
  deck: Deck;

  @ForeignKey(() => Card)
  @Index
  @Column({
    primaryKey: true,
    type: DataType.UUID,
  })
  card_id: string;

  @BelongsTo(() => Card, { onDelete: 'CASCADE' })
  @Field(() => Card)
  card: Card;

  @Column({
    primaryKey: true,
    type: DataType.STRING,
    validate: { isIn: [Object.values(DeckBoard)] },
  })
  @Field(() => DeckBoard)
  board: DeckBoard;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    validate: { min: 1 },
  })
  @Field(() => Int)
  quantity: number;
}
