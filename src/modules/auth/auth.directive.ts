import {
  DirectiveLocation,
  GraphQLDirective,
  GraphQLList,
  GraphQLNonNull,
  GraphQLSchema,
  isEnumType,
} from 'graphql';
import type { Role } from 'src/modules/user/types/user.enums';

/** The @auth directive for @Auth's roles: `@auth` for any logged-in user, else e.g. `@auth(roles: [admin])`. */
export function authDirectiveSdl(roles: Role[]) {
  return roles.length > 0 ? `@auth(roles: [${roles.join(', ')}])` : '@auth';
}

/**
 * Adds the definition of the @auth directive that @Auth puts on queries and mutations. It is added
 * to the built schema, because its argument's type is the schema's own Role enum.
 */
export function addAuthDirective(schema: GraphQLSchema) {
  const role = schema.getType('Role');
  if (!isEnumType(role)) {
    throw new Error('The @auth directive needs the Role enum, but the schema has no Role enum.');
  }

  const authDirective = new GraphQLDirective({
    name: 'auth',
    description:
      'Only logged-in users can use the field, or with roles, only users with one of them.',
    locations: [DirectiveLocation.FIELD_DEFINITION],
    args: {
      roles: {
        type: new GraphQLList(new GraphQLNonNull(role)),
        description: 'The roles allowed to use the field. Any logged-in user can when left out.',
      },
    },
  });
  const config = schema.toConfig();

  return new GraphQLSchema({ ...config, directives: [...config.directives, authDirective] });
}
