import { createUnionType } from '@nestjs/graphql';
import { CardList } from 'src/modules/set/types/card-list.type';
import { RandomCardGenerationError } from './random-card-generation-error.type';

export const RandomCardsResult = createUnionType({
  name: 'RandomCardsResult',
  description:
    'The random cards, or RandomCardGenerationError if not enough cards match the parameters.',
  types: () => [CardList, RandomCardGenerationError] as const,
  // The card list is returned as a plain object, not a CardList instance, so it is the fallback
  resolveType: (value) =>
    value instanceof RandomCardGenerationError ? RandomCardGenerationError : CardList,
});
