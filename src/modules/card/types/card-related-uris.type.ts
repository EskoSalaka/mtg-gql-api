import { Field, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsUrl } from 'class-validator';

@ObjectType()
export class CardRelatedUris {
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true })
  gatherer: string | null;

  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true })
  tcgplayer_infinite_articles: string | null;

  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true })
  tcgplayer_infinite_decks: string | null;

  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true })
  edhrec: string | null;
}
