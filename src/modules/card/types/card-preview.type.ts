import { Field, ObjectType } from '@nestjs/graphql';
import { IsDateString, IsOptional, IsString } from 'class-validator';

@ObjectType()
export class CardPreview {
  @IsOptional()
  @IsDateString()
  @Field(() => String, { nullable: true })
  previewed_at: string | null;

  @IsOptional()
  @IsString() // free text in Scryfall's data, often empty, not always a URL
  @Field(() => String, { nullable: true })
  source_uri: string | null;

  @IsOptional()
  @IsString()
  @Field(() => String, { nullable: true })
  source: string | null;
}
