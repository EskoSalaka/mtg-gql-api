import { ArgsType, Field, Int } from '@nestjs/graphql';
import { Allow, Max, Min } from 'class-validator';
import { UUIDResolver } from 'graphql-scalars';

/** How many cards of each kind a booster pack has. */
@ArgsType()
export class BoosterContentsArgs {
  @Field(() => Int, {
    defaultValue: 1,
    description:
      'Rares per pack, 0 to 30. Each has a 1 in 8 chance to be a mythic rare instead, if the set has them.',
  })
  @Min(0)
  @Max(30)
  rares: number;

  @Field(() => Int, { defaultValue: 3, description: 'Uncommons per pack, 0 to 30.' })
  @Min(0)
  @Max(30)
  uncommons: number;

  @Field(() => Int, {
    defaultValue: 10,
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

@ArgsType()
export class BoosterPacksArgs extends BoosterContentsArgs {
  @Field(() => UUIDResolver, { description: 'The set to open packs of.' })
  @Allow()
  set_id: string;

  @Field(() => Int, { defaultValue: 1, description: 'How many packs to open, 1 to 36.' })
  @Min(1)
  @Max(36)
  count: number;
}
