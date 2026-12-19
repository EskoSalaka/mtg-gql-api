import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CardPurchaseUris {
  @Field({ nullable: true })
  tcgplayer: string;

  @Field({ nullable: true })
  cardmarket: string;

  @Field({ nullable: true })
  cardhoarder: string;
}
