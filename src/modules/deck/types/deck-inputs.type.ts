import { ArgsType, Field, InputType, Int } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import {
  Allow,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { UUIDResolver } from 'graphql-scalars';
import { ModelOrderInput } from 'src/common/filters/model-order-input.type';
import { ModelWhereInput } from 'src/common/filters/model-where-input.type';
import { DefaultQueryArgs } from 'src/common/types/default-query-args.type';
import { User } from 'src/modules/user/models/user.model';
import { Deck } from '../models/deck.model';
import { DeckBoard, DeckVisibility } from '../types/deck.enums';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export const DeckOwnerWhereInput = ModelWhereInput(User, {
  name: 'DeckOwner',
  include: ['username'],
  description: "Filters decks by their owner's username.",
});

export const DeckWhereInput = ModelWhereInput(Deck, {
  include: ['name', 'description', 'visibility', 'created_at', 'updated_at'],
  relations: { owner: () => DeckOwnerWhereInput },
});

export const DeckOrderInput = ModelOrderInput(Deck, {
  include: ['name', 'created_at', 'updated_at'],
});

@ArgsType()
export class DeckQueryArgs extends DefaultQueryArgs(DeckWhereInput, DeckOrderInput) {}

@InputType({ description: 'A new deck.' })
export class CreateDeckInput {
  @Field({ description: '1 to 100 characters.' })
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  name: string;

  @Field(() => String, { nullable: true, description: 'At most 10000 characters.' })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  description?: string | null;

  @Field(() => DeckVisibility, { defaultValue: DeckVisibility.private })
  @Allow()
  visibility: DeckVisibility;
}

@InputType({ description: 'Changes to a deck. The fields left out stay as they are.' })
export class UpdateDeckInput {
  // Optional, but not nullable in the database: ValidateIf lets only a missing value through
  @Field({ nullable: true, description: '1 to 100 characters.' })
  @ValidateIf((input: UpdateDeckInput) => input.name !== undefined)
  @Transform(trim)
  @IsString()
  @Length(1, 100)
  name?: string;

  @Field(() => String, { nullable: true, description: 'At most 10000 characters. Null clears it.' })
  @IsOptional()
  @IsString()
  @MaxLength(10000)
  description?: string | null;

  @Field(() => DeckVisibility, { nullable: true })
  @ValidateIf((input: UpdateDeckInput) => input.visibility !== undefined)
  @IsIn(Object.values(DeckVisibility))
  visibility?: DeckVisibility;
}

@ArgsType()
export class SetDeckCardArgs {
  @Field(() => UUIDResolver)
  @Allow()
  deck_id: string;

  @Field(() => UUIDResolver)
  @Allow()
  card_id: string;

  @Field(() => DeckBoard, { defaultValue: DeckBoard.main })
  @Allow()
  board: DeckBoard;

  @Field(() => Int, { description: 'How many copies the board has. 0 takes the card out.' })
  @Min(0)
  @Max(999)
  quantity: number;
}
