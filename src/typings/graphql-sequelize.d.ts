// graphql-sequelize has no type declarations, these cover the part of it the app uses
declare module 'graphql-sequelize' {
  import type { FindOptions } from 'sequelize';

  export const argsToFindOptions: {
    default(args: Record<string, unknown>, targetAttributes?: string[]): FindOptions;
  };
}
