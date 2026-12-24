import { ObjectType } from '@nestjs/graphql';
import { BaseError } from 'src/common/types/errors.type';

@ObjectType({
  implements: () => [BaseError],
  description: "The set's boosters don't have enough different cards for the requested pack.",
})
export class BoosterGenerationError extends BaseError {
  constructor(setName: string, kind: string, wanted: number, available: number) {
    super(
      `Not enough ${kind} in the boosters of ${setName}: the pack needs ${wanted}, the set has ${available}.`,
    );
  }
}
