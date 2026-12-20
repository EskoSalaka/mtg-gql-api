import { createUnionType } from '@nestjs/graphql';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { Card } from '../models/card.model';

export const CardResult = createUnionType({
  name: 'CardResult',
  description: 'The card, or EntityNotFoundError if no card has the id.',
  types: () => [Card, EntityNotFoundError] as const,
});
