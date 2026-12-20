import type { Type } from '@nestjs/common';
import { Field, Float, InputType, Int, type GqlTypeReference } from '@nestjs/graphql';
import { UUIDResolver } from 'graphql-scalars';

export type FilterValue = string | number | boolean | Date;

/**
 * A filter on one column, as the client sent it: operator name → operand. A row matches when every
 * given operator matches; operators that are omitted or null are ignored.
 */
export interface FieldFilter {
  eq?: FilterValue | null;
  ne?: FilterValue | null;
  in?: FilterValue[] | null;
  notIn?: FilterValue[] | null;
  gt?: FilterValue | null;
  gte?: FilterValue | null;
  lt?: FilterValue | null;
  lte?: FilterValue | null;
  like?: string | null;
  notLike?: string | null;
  iLike?: string | null;
  notILike?: string | null;
  isNull?: boolean | null;
  contains?: FilterValue[] | null; // list columns only
  overlaps?: FilterValue[] | null; // list columns only
  isEmpty?: boolean | null; // list columns only
}

export type FilterOperator = keyof FieldFilter;

/** What an operator takes: one value of the column's type, a list of them, or a boolean. */
type Operand = 'value' | 'list' | 'boolean';

const OPERATORS: Record<FilterOperator, { operand: Operand; description: string }> = {
  eq: { operand: 'value', description: 'Equal to the value.' },
  ne: {
    operand: 'value',
    description: 'Not equal to the value. Rows where the column is null do not match.',
  },
  in: { operand: 'list', description: 'Equal to one of the values.' },
  notIn: {
    operand: 'list',
    description: 'Equal to none of the values. Rows where the column is null do not match.',
  },
  gt: { operand: 'value', description: 'Greater than the value.' },
  gte: { operand: 'value', description: 'Greater than or equal to the value.' },
  lt: { operand: 'value', description: 'Less than the value.' },
  lte: { operand: 'value', description: 'Less than or equal to the value.' },
  like: {
    operand: 'value',
    description:
      'Matches the SQL LIKE pattern, where % matches any run of characters and _ any one character. Case-insensitive on SQLite, case-sensitive on Postgres.',
  },
  notLike: { operand: 'value', description: 'Does not match the SQL LIKE pattern.' },
  iLike: { operand: 'value', description: 'Matches the SQL LIKE pattern, ignoring case.' },
  notILike: {
    operand: 'value',
    description: 'Does not match the SQL LIKE pattern, ignoring case.',
  },
  isNull: { operand: 'boolean', description: 'true: the column is null. false: it is not.' },
  contains: { operand: 'list', description: 'The list has every one of the values, in any order.' },
  overlaps: { operand: 'list', description: 'The list has at least one of the values.' },
  isEmpty: { operand: 'boolean', description: 'true: the list is empty. false: it has items.' },
};

const filterInputs = new Map<string, Type<FieldFilter>>();

/**
 * The input type `name` with one nullable field per operator, typed by `valueType`. Created once
 * per name, so every column of the same kind shares one GraphQL type.
 */
function filterInput(
  name: string,
  valueType: GqlTypeReference,
  operators: FilterOperator[],
  description: string,
): Type<FieldFilter> {
  const existing = filterInputs.get(name);

  if (existing) {
    return existing;
  }

  @InputType(name, { description })
  class Filter {}

  for (const operator of operators) {
    const { operand, description } = OPERATORS[operator];
    const typeFn =
      operand === 'boolean'
        ? () => Boolean
        : operand === 'list'
          ? () => [valueType]
          : () => valueType;

    Field(typeFn, { nullable: true, description })(Filter.prototype, operator);
  }

  filterInputs.set(name, Filter);

  return Filter;
}

const MATCH_ALL = 'A row matches when every given operator matches.';

export const StringFilter = filterInput(
  'StringFilter',
  String,
  ['eq', 'ne', 'in', 'notIn', 'like', 'notLike', 'iLike', 'notILike', 'isNull'],
  `Filters a text column. ${MATCH_ALL}`,
);

export const UUIDFilter = filterInput(
  'UUIDFilter',
  UUIDResolver,
  ['eq', 'ne', 'in', 'notIn', 'isNull'],
  `Filters a UUID column. ${MATCH_ALL}`,
);

export const IntFilter = filterInput(
  'IntFilter',
  Int,
  ['eq', 'ne', 'in', 'notIn', 'gt', 'gte', 'lt', 'lte', 'isNull'],
  `Filters a whole-number column. ${MATCH_ALL}`,
);

export const FloatFilter = filterInput(
  'FloatFilter',
  Float,
  ['eq', 'ne', 'in', 'notIn', 'gt', 'gte', 'lt', 'lte', 'isNull'],
  `Filters a decimal-number column. ${MATCH_ALL}`,
);

export const BooleanFilter = filterInput(
  'BooleanFilter',
  Boolean,
  ['eq', 'isNull'],
  `Filters a true/false column. ${MATCH_ALL}`,
);

export const DateFilter = filterInput(
  'DateFilter',
  Date,
  ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'isNull'],
  `Filters a date column. ${MATCH_ALL}`,
);

/** The filter for a column holding one value of the GraphQL enum `enumName`, e.g. `RarityFilter`. */
export function enumFilter(enumRef: GqlTypeReference, enumName: string): Type<FieldFilter> {
  return filterInput(
    `${enumName}Filter`,
    enumRef,
    ['eq', 'ne', 'in', 'notIn', 'isNull'],
    `Filters a ${enumName} column. ${MATCH_ALL}`,
  );
}

/**
 * The filter for a column holding a list of `elementName` values, e.g. `ColorListFilter`.
 * `elementType` is the GraphQL type of one item: an enum or a scalar.
 */
export function listFilter(elementType: GqlTypeReference, elementName: string): Type<FieldFilter> {
  return filterInput(
    `${elementName}ListFilter`,
    elementType,
    ['contains', 'overlaps', 'isEmpty', 'isNull'],
    `Filters a list of ${elementName} values. ${MATCH_ALL}`,
  );
}

/** A filter on the fields of an object in a JSON column, as the client sent it: field → filter. */
export interface ObjectFilter {
  [field: string]: FieldFilter | null | undefined;
}

export interface ObjectFilterField {
  name: string;
  filter: Type<FieldFilter>;
  description?: string;
}

const objectFilters = new Map<string, Type<ObjectFilter>>();

/**
 * The filter for a JSON column holding a `typeName` object, e.g. `LegalitiesFilter`, with a field
 * for each of `fields`. Created once per name.
 */
export function objectFilter(typeName: string, fields: ObjectFilterField[]): Type<ObjectFilter> {
  const name = `${typeName}Filter`;
  const existing = objectFilters.get(name);

  if (existing) {
    return existing;
  }

  @InputType(name, {
    description: `Filters by the fields of a ${typeName} object. A row matches when every given field matches.`,
  })
  class Filter implements ObjectFilter {
    [field: string]: FieldFilter | null | undefined;
  }

  for (const { name: field, filter, description } of fields) {
    Field(() => filter, { nullable: true, description })(Filter.prototype, field);
  }

  objectFilters.set(name, Filter);

  return Filter;
}
