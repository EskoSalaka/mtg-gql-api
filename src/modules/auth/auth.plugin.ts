import type { ApolloServerPlugin, GraphQLRequestListener } from '@apollo/server';
import { Plugin } from '@nestjs/apollo';
import type { Request } from 'express';
import {
  BREAK,
  type DocumentNode,
  GraphQLError,
  type GraphQLSchema,
  type OperationDefinitionNode,
  separateOperations,
  TypeInfo,
  visit,
  visitWithTypeInfo,
} from 'graphql';
import type { Role } from 'src/modules/user/types/user.enums';
import { getAuthRoles } from './auth.directive';
import { AuthService, type AuthenticatedUser } from './auth.service';

/** The GraphQL context, with the request's user once AuthPlugin has authenticated it. */
export interface GraphQLContext {
  req: Request & { user?: AuthenticatedUser };
}

// Apollo answers errors thrown before execution with HTTP 500 unless they give a status
function unauthenticated(message: string) {
  return new GraphQLError(message, {
    extensions: { code: 'UNAUTHENTICATED', http: { status: 401 } },
  });
}

/** The error for a user who can't use the field with the @auth roles, or undefined if they can. */
function accessError(fieldName: string, roles: Role[], user: AuthenticatedUser | undefined) {
  if (!user) {
    return unauthenticated(`You must be logged in to use ${fieldName}.`);
  }
  if (roles.length > 0 && !roles.includes(user.role)) {
    return new GraphQLError(`You are not allowed to use ${fieldName}.`, {
      extensions: { code: 'FORBIDDEN', http: { status: 403 } },
    });
  }

  return undefined;
}

/**
 * The error to reject the request with for the first field of the operation whose @auth directive
 * the user doesn't pass, or undefined if the user can use every field.
 */
function findAccessError(
  schema: GraphQLSchema,
  document: DocumentNode,
  operation: OperationDefinitionNode,
  user: AuthenticatedUser | undefined,
) {
  // Only the operation being run and the fragments it uses
  const operationDocument = separateOperations(document)[operation.name?.value ?? ''];
  const typeInfo = new TypeInfo(schema);
  let error: GraphQLError | undefined;

  visit(
    operationDocument,
    visitWithTypeInfo(typeInfo, {
      Field() {
        const field = typeInfo.getFieldDef();
        const roles = field && getAuthRoles(schema, field);
        if (field && roles) {
          error = accessError(`${typeInfo.getParentType()?.name}.${field.name}`, roles, user);
        }

        return error ? BREAK : undefined;
      },
    }),
  );

  return error;
}

/**
 * Authenticates each GraphQL request from its `Authorization: Bearer <access token>` header, and
 * rejects it before anything runs if it uses a field whose @auth directive (from @Auth) the user
 * doesn't pass. A request without the header is anonymous, but one with an invalid or expired token
 * is rejected, so that clients know to refresh their tokens.
 */
@Plugin()
export class AuthPlugin implements ApolloServerPlugin<GraphQLContext> {
  constructor(private authService: AuthService) {}

  async requestDidStart(): Promise<GraphQLRequestListener<GraphQLContext>> {
    return {
      didResolveOperation: async ({ contextValue, document, operation, schema }) => {
        const user = await this.authenticate(contextValue.req.headers.authorization);
        contextValue.req.user = user;

        // The operation is always known here, as Apollo rejects requests without one before this
        const error = operation && findAccessError(schema, document, operation, user);
        if (error) {
          throw error;
        }
      },
    };
  }

  private async authenticate(header: string | undefined) {
    if (!header) {
      return undefined;
    }

    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw unauthenticated('The Authorization header must be "Bearer <access token>".');
    }

    const user = await this.authService.verifyAccessToken(token);
    if (!user) {
      throw unauthenticated('The access token is invalid or has expired.');
    }

    return user;
  }
}
