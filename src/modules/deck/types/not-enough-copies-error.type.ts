import { ObjectType } from '@nestjs/graphql';
import { BaseError } from 'src/common/types/errors.type';
import type { DeckBoard } from './deck.enums';

@ObjectType({
  implements: () => [BaseError],
  description: 'The board has fewer copies of the card than there were to move.',
})
export class NotEnoughCopiesError extends BaseError {
  constructor(board: DeckBoard, quantity: number) {
    super(`Not enough copies of the card in ${board} to move ${quantity}.`);
  }
}
