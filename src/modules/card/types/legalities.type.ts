import { Field, ObjectType } from '@nestjs/graphql';
import { IsEnum, IsOptional } from 'class-validator';
import { Legality } from './card.enums';

@ObjectType({ description: 'An object describing the legality of a card across play formats.' })
export class Legalities {
  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  standard: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  future: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  historic: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  timeless: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  gladiator: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  pioneer: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  explorer: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  modern: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  legacy: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  pauper: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  vintage: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  penny: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  commander: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  oathbreaker: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  standardbrawl: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  brawl: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  competitivebrawl: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  alchemy: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  paupercommander: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  duel: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  oldschool: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  premodern: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  predh: Legality | null;

  @IsOptional()
  @IsEnum(Legality)
  @Field(() => Legality, { nullable: true })
  tlr: Legality | null;
}
