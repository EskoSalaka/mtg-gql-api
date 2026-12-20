import { Field, InterfaceType, ObjectType } from '@nestjs/graphql';

@InterfaceType('Error', {
  description:
    "An expected error that a query returns in place of its result, as a member of the query's result union. Unexpected errors are not returned this way, they are in the response's errors instead.",
})
export abstract class BaseError {
  @Field({ description: 'A human-readable description of the error.' })
  message: string;

  constructor(message: string) {
    this.message = message;
  }
}

@ObjectType({
  implements: () => [BaseError],
  description: 'No entity exists with the requested id.',
})
export class EntityNotFoundError extends BaseError {
  constructor(entity: string, id: string) {
    super(`${entity} with id ${id} not found.`);
  }
}
