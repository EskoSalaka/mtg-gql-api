import { createParamDecorator, type ExecutionContext, type Type } from '@nestjs/common';
import {
  Directive,
  GqlExecutionContext,
  RESOLVER_PROPERTY_METADATA,
  RESOLVER_TYPE_METADATA,
} from '@nestjs/graphql';
import type { Role } from 'src/modules/user/types/user.enums';
import { authDirectiveSdl } from './auth.directive';
import type { GraphQLContext } from './auth.plugin';

// The resolver methods with an @Auth of their own, which a class-level @Auth leaves as they are
const methodsWithAuth = new WeakSet<object>();

/**
 * Marks a Resolver, plain @Field or a whole Resolver Class as requiring authentication. if Roles
 * are defined in the function, additionally only authenticated users with one of them can access it.
 * Everything without is is considered Public.
 *
 * It also marks the field with the @auth directive in the schema, for example `users: UserList! @auth(roles: [admin])`
 * The AuthPlugin handles the checks before the Resolvers are called.
 */
export function Auth(...roles: Role[]): ClassDecorator & MethodDecorator & PropertyDecorator {
  const addDirective = Directive(authDirectiveSdl(roles));

  return (target: object, key?: string | symbol, descriptor?: PropertyDescriptor) => {
    if (key) {
      addDirective(target, key);
      if (descriptor) {
        methodsWithAuth.add(descriptor.value as object);
      }
      return;
    }

    // A class directive would go on an object type, so mark the class's queries, mutations and
    // field resolvers, except those with an @Auth of their own
    const prototype = (target as Type).prototype as Record<string, unknown>;
    for (const name of Object.getOwnPropertyNames(prototype)) {
      const method = prototype[name];
      if (
        typeof method === 'function' &&
        (Reflect.getMetadata(RESOLVER_TYPE_METADATA, method) ||
          Reflect.getMetadata(RESOLVER_PROPERTY_METADATA, method)) &&
        !methodsWithAuth.has(method)
      ) {
        addDirective(prototype, name);
      }
    }
  };
}

/** The logged-in user, or undefined on a public field when no one is logged in. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    GqlExecutionContext.create(context).getContext<GraphQLContext>().req.user,
);
