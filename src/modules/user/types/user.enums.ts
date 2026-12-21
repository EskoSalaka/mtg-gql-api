import { defineEnum, type EnumValue } from 'src/common/types/graphql-enum';

export const Role = defineEnum('Role', 'What a user is allowed to do.', {
  user: 'Can use the API and manage their own data',
  admin: 'Can also manage other users',
});
export type Role = EnumValue<typeof Role>;
