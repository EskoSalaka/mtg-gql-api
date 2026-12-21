import { Field, ObjectType } from '@nestjs/graphql';
import { IsOptional, IsUrl } from 'class-validator';

@ObjectType()
export class CardPurchaseUris {
  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true })
  tcgplayer: string | null;

  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true })
  cardmarket: string | null;

  @IsOptional()
  @IsUrl()
  @Field(() => String, { nullable: true })
  cardhoarder: string | null;
}
