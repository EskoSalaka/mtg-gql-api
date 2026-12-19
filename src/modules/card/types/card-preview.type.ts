import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class CardPreview {
  @Field(() => String, { nullable: true })
  previewed_at: string | null;

  @Field(() => String, { nullable: true })
  source_uri: string | null;

  @Field(() => String, { nullable: true })
  source: string | null;
}
