import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  type Type,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import {
  Directive,
  GqlExecutionContext,
  RESOLVER_PROPERTY_METADATA,
  RESOLVER_TYPE_METADATA,
  type GqlContextType,
} from '@nestjs/graphql';
import type { Request } from 'express';
import type { Role } from 'src/modules/user/types/user.enums';
import { authDirectiveSdl } from './auth.directive';
import { AuthService, type AuthenticatedUser } from './auth.service';

type AuthRequest = Request & { user?: AuthenticatedUser };

const AUTH_ROLES_KEY = 'auth_roles';

/**
 * Lets only logged-in users use a resolver, or with roles, only users with one of them, e.g.
 * `@Auth(Role.admin)`. Goes on a query, a mutation, a field resolver (@ResolveField) or a whole
 * resolver class. Everything without it is public. Also marks the fields with the @auth directive
 * in the schema, e.g. `users: UserList! @auth(roles: [admin])`.
 *
 * A plain @Field has no resolver for the guard to run on: to restrict one, resolve it with a
 * @ResolveField instead.
 */
export function Auth(...roles: Role[]): ClassDecorator & MethodDecorator {
  const setRoles = SetMetadata(AUTH_ROLES_KEY, roles);
  const addDirective = Directive(authDirectiveSdl(roles));

  return (target: object, key?: string | symbol, descriptor?: PropertyDescriptor) => {
    if (key && descriptor) {
      setRoles(target, key, descriptor);
      addDirective(target, key);
      return;
    }

    const resolverClass = target as Type;
    setRoles(resolverClass);
    // A class directive would go on an object type, so mark the class's queries, mutations and
    // field resolvers, except those with an @Auth of their own
    const prototype = resolverClass.prototype as Record<string, unknown>;
    for (const name of Object.getOwnPropertyNames(prototype)) {
      const method = prototype[name];
      if (
        typeof method === 'function' &&
        (Reflect.getMetadata(RESOLVER_TYPE_METADATA, method) ||
          Reflect.getMetadata(RESOLVER_PROPERTY_METADATA, method)) &&
        !Reflect.hasMetadata(AUTH_ROLES_KEY, method)
      ) {
        addDirective(prototype, name);
      }
    }
  };
}

/** The logged-in user, or undefined on a public resolver when no one is logged in. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => getRequest(context).user,
);

function getRequest(context: ExecutionContext): AuthRequest {
  return context.getType<GqlContextType>() === 'graphql'
    ? GqlExecutionContext.create(context).getContext().req
    : context.switchToHttp().getRequest();
}

/**
 * Reads the access token from the `Authorization: Bearer <token>` header and checks the resolver's
 * @Auth roles. A request without the header is anonymous, but one with an invalid or expired token
 * is rejected, so that clients know to refresh their tokens.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = getRequest(context);
    request.user ??= await this.authenticate(request);

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(AUTH_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles) {
      return true;
    }
    if (!request.user) {
      throw new UnauthorizedException('You must be logged in to do this.');
    }
    if (roles.length > 0 && !roles.includes(request.user.role)) {
      throw new ForbiddenException('You are not allowed to do this.');
    }

    return true;
  }

  private async authenticate(request: AuthRequest): Promise<AuthenticatedUser | undefined> {
    const header = request.headers.authorization;
    if (!header) {
      return undefined;
    }

    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('The Authorization header must be "Bearer <access token>".');
    }

    return this.authService.verifyAccessToken(token);
  }
}
