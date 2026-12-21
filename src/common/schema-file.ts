import { getDocumentNodeFromSchema } from '@graphql-tools/utils';
import { GRAPHQL_SDL_FILE_HEADER } from '@nestjs/graphql';
import { type GraphQLSchema, Kind, print } from 'graphql';
import { writeFile } from 'node:fs/promises';

/**
 * Writes the schema like Nest's `autoSchemaFile`, but with the directives applied to fields and
 * types, e.g. `users: UserList! @auth(roles: [admin])`, which graphql's printSchema leaves out.
 */
export async function writeSchemaFile(schema: GraphQLSchema, filePath: string) {
  const document = getDocumentNodeFromSchema(schema);
  // Like printSchema, leave out the schema definition, as the root types have their default names
  const definitions = document.definitions.filter(({ kind }) => kind !== Kind.SCHEMA_DEFINITION);

  await writeFile(filePath, GRAPHQL_SDL_FILE_HEADER + print({ ...document, definitions }) + '\n');
}
