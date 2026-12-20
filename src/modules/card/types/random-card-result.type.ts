import { createUnionType } from '@nestjs/graphql';
import { Card } from '../models/card.model';
import { RandomCardGenerationError } from './random-card-generation-error.type';

export const RandomCardResult = createUnionType({
  name: 'RandomCardResult',
  description: 'A random card, or RandomCardGenerationError if no card matches the parameters.',
  types: () => [Card, RandomCardGenerationError] as const,
});
