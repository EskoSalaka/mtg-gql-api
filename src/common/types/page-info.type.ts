import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class PageInfo {
  @Field(() => Int)
  limit: number;

  @Field(() => Int)
  page: number;

  @Field()
  has_more: boolean;

  @Field(() => Int)
  total_rows: number;

  @Field(() => Int)
  total_pages: number;
}
