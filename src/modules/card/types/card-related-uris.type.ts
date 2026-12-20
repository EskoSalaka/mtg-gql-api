import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CardRelatedUris {
  @Field({ nullable: true })
  gatherer: string;

  @Field({ nullable: true })
  tcgplayer_infinite_articles: string;

  @Field({ nullable: true })
  tcgplayer_infinite_decks: string;

  @Field({ nullable: true })
  edhrec: string;
}
