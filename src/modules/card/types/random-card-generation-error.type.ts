import { ObjectType } from '@nestjs/graphql';
import { BaseError } from 'src/common/types/errors.type';

@ObjectType({
  implements: () => [BaseError],
  description:
    'Not enough cards match the given parameters to pick the requested random cards from.',
})
export class RandomCardGenerationError extends BaseError {
  constructor() {
    super('Unable to generate random cards for the given parameters.');
  }
}
