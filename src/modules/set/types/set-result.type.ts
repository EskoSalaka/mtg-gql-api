import { createUnionType } from '@nestjs/graphql';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { Set } from '../models/set.model';

export const SetResult = createUnionType({
  name: 'SetResult',
  description: 'The set, or EntityNotFoundError if no set has the id.',
  types: () => [Set, EntityNotFoundError] as const,
});
