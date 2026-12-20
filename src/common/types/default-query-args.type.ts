import type { Type } from '@nestjs/common';
import { ArgsType, Field, Int } from '@nestjs/graphql';
import { Allow, Max, Min } from 'class-validator';
import type { OrderInput } from '../filters/model-order-input.type';
import type { WhereInput } from '../filters/model-where-input.type';

export interface PaginationArgs {
  limit: number;
  page: number;
}

/**
 * The args of a paginated list query: `limit`, `page`, a `where` filter typed by `whereType` and an
 * `order` typed by `orderType`, e.g.
 * `@ArgsType() class CardQueryArgs extends DefaultQueryArgs(CardWhereInput, CardOrderInput) {}`.
 *
 * The filter and sort inputs are checked by GraphQL, so they only need `@Allow()` to get past the
 * whitelisting ValidationPipe.
 */
export function DefaultQueryArgs<W extends WhereInput, O extends OrderInput>(
  whereType: Type<W>,
  orderType: Type<O>,
) {
  @ArgsType()
  abstract class QueryArgs implements PaginationArgs {
    @Field(() => Int, { nullable: true, defaultValue: 100 })
    @Allow()
    @Min(1)
    @Max(100)
    limit: number;

    @Field(() => Int, { nullable: true, defaultValue: 1 })
    @Allow()
    @Min(1)
    page: number = 1;

    @Field(() => whereType, { nullable: true })
    @Allow()
    where?: W | null;

    @Field(() => [orderType], {
      nullable: true,
      description: 'Sorts by the first entry, rows that tie by the next one, and so on.',
    })
    @Allow()
    order?: O[] | null;
  }

  return QueryArgs;
}

/** The args of a query that takes only a `where` filter typed by `whereType`. */
export function WhereQueryArgs<W extends WhereInput>(whereType: Type<W>) {
  @ArgsType()
  abstract class QueryArgs {
    @Field(() => whereType, { nullable: true })
    @Allow()
    where?: W | null;
  }

  return QueryArgs;
}
