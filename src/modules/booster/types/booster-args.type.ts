import { ArgsType, Field, InputType, Int } from '@nestjs/graphql';
import { Allow, Max, Min } from 'class-validator';
import { UUIDResolver } from 'graphql-scalars';

/** The contents of a draft booster, not counting the basic land. */
export const DEFAULT_PACK = { rares: 1, uncommons: 3, commons: 10 };

/** The arguments of booster_packs, and an input for opening packs of several sets at once. */
@ArgsType()
@InputType('BoosterPacksInput', {
  description: 'Booster packs of a set, all with the same number of cards of each kind.',
})
export class BoosterPacksArgs {
  @Field(() => UUIDResolver, { description: 'The set to open packs of.' })
  @Allow()
  set_id: string;

  @Field(() => Int, { defaultValue: 1, description: 'How many packs to open, 1 to 36.' })
  @Min(1)
  @Max(36)
  count: number;

  @Field(() => Int, {
    defaultValue: DEFAULT_PACK.rares,
    description:
      'Rares per pack, 0 to 30. Each has a 1 in 8 chance to be a mythic rare instead, if the set has them.',
  })
  @Min(0)
  @Max(30)
  rares: number;

  @Field(() => Int, {
    defaultValue: DEFAULT_PACK.uncommons,
    description: 'Uncommons per pack, 0 to 30.',
  })
  @Min(0)
  @Max(30)
  uncommons: number;

  @Field(() => Int, {
    defaultValue: DEFAULT_PACK.commons,
    description: 'Commons per pack, 0 to 30, not counting the basic land.',
  })
  @Min(0)
  @Max(30)
  commons: number;

  @Field({
    defaultValue: true,
    description:
      "Whether each pack also has a basic land. Left out if the set's boosters have no basic lands.",
  })
  @Allow()
  land: boolean;
}
