import { createUnionType } from '@nestjs/graphql';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { Ruling } from '../models/ruling.model';

export const RulingResult = createUnionType({
  name: 'RulingResult',
  description: 'The ruling, or EntityNotFoundError if no ruling has the id.',
  types: () => [Ruling, EntityNotFoundError] as const,
});
