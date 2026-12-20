import { registerEnumType } from '@nestjs/graphql';

/** A value's description, or its stored value and description when that differs from its key. */
type EnumValueConfig = string | { value: string; description: string };

type EnumObject<V extends Record<string, EnumValueConfig>> = {
  readonly [K in keyof V]: V[K] extends { value: infer T } ? T : K;
};

/** The union of an enum object's stored values, e.g. `'common' | 'uncommon' | ...` for Rarity. */
export type EnumValue<E> = E[keyof E];

/**
 * Builds a string enum object from `values` and registers it as the GraphQL enum `name`. Each key
 * is the GraphQL name and, unless the entry gives a `value`, also the value stored in the database.
 * Pair it with a type of the same name to use it like a TS enum.
 *
 * @example
 * export const Finish = defineEnum('Finish', 'A finish a card print can come in.', {
 *   nonfoil: 'Nonfoil',
 *   foil: 'Foil',
 * });
 * export type Finish = EnumValue<typeof Finish>;
 */
export function defineEnum<const V extends Record<string, EnumValueConfig>>(
  name: string,
  description: string,
  values: V,
): EnumObject<V> {
  const entries = Object.entries(values).map(([key, config]) =>
    typeof config === 'string'
      ? { key, value: key, description: config }
      : { key, value: config.value, description: config.description },
  );
  const enumObject = Object.fromEntries(entries.map(({ key, value }) => [key, value]));

  registerEnumType(enumObject, {
    name,
    description,
    valuesMap: Object.fromEntries(entries.map(({ key, description }) => [key, { description }])),
  });

  return enumObject as EnumObject<V>;
}
