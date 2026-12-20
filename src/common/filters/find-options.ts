import {
  literal,
  Op,
  where as sqlWhere,
  type Association,
  type IncludeOptions,
  type Model,
  type ModelStatic,
  type OrderItem,
  type Sequelize,
  type WhereOperators,
  type WhereOptions,
} from 'sequelize';
import type { FieldFilter, FilterOperator, ObjectFilter } from './filter-inputs.type';
import {
  dataTypeKey,
  getModelColumnField,
  getObjectType,
  JSON_DATA_TYPES,
  scalarName,
  type ModelColumnField,
} from './model-fields';
import type { OrderInput } from './model-order-input.type';
import type { WhereInput } from './model-where-input.type';

const COMPARISONS: Partial<Record<FilterOperator, symbol>> = {
  eq: Op.eq,
  ne: Op.ne,
  in: Op.in,
  notIn: Op.notIn,
  gt: Op.gt,
  gte: Op.gte,
  lt: Op.lt,
  lte: Op.lte,
  like: Op.like,
  notLike: Op.notLike,
  iLike: Op.iLike,
  notILike: Op.notILike,
};

// SQLite has no ILIKE, but its LIKE already ignores case
const SQLITE_COMPARISONS: Partial<Record<FilterOperator, symbol>> = {
  ...COMPARISONS,
  iLike: Op.like,
  notILike: Op.notLike,
};

const MATCH_NONE = literal('1 = 0');

type ListItem = string | number;

/** SQL for the operators of a list filter on a JSON column, as each dialect stores JSON. */
interface ListSql {
  contains(column: string, items: ListItem[], escape: (value: ListItem) => string): string;
  overlaps(column: string, items: ListItem[], escape: (value: ListItem) => string): string;
  isEmpty(column: string, empty: boolean): string;
}

const LIST_SQL: Partial<Record<string, ListSql>> = {
  // JSON is stored as text, json_each() reads its items
  sqlite: {
    contains: (column, items, escape) =>
      `(SELECT COUNT(DISTINCT item.value) FROM json_each(${column}) AS item WHERE item.value IN (${items.map(escape).join(', ')})) = ${items.length}`,
    overlaps: (column, items, escape) =>
      `EXISTS (SELECT 1 FROM json_each(${column}) AS item WHERE item.value IN (${items.map(escape).join(', ')}))`,
    isEmpty: (column, empty) => `json_array_length(${column}) ${empty ? '=' : '>'} 0`,
  },
  // a @> b: the JSONB array a has every item of b
  postgres: {
    contains: (column, items, escape) => `${column} @> ${escape(JSON.stringify(items))}::jsonb`,
    overlaps: (column, items, escape) =>
      `(${items.map((item) => `${column} @> ${escape(JSON.stringify([item]))}::jsonb`).join(' OR ')})`,
    isEmpty: (column, empty) => `${column} ${empty ? '=' : '<>'} '[]'::jsonb`,
  },
};

/**
 * SQL for the value of `key` in the JSON object in `column`, comparable with values of the
 * field's GraphQL `scalar` type (undefined for enums, which are strings).
 */
type ObjectFieldSql = (
  column: string,
  key: string,
  scalar: string | undefined,
  escape: (value: string) => string,
) => string;

const OBJECT_FIELD_SQL: Partial<Record<string, ObjectFieldSql>> = {
  // json_extract() gives strings as text and numbers as numbers
  sqlite: (column, key, _scalar, escape) => `json_extract(${column}, ${escape(`$.${key}`)})`,
  // ->> gives text, which numbers and booleans are cast from
  postgres: (column, key, scalar, escape) => {
    const text = `(${column} ->> ${escape(key)})`;

    if (scalar === 'Int' || scalar === 'Float') {
      return `${text}::double precision`;
    }

    return scalar === 'Boolean' ? `${text}::boolean` : text;
  },
};

/** The part of a query that a filter applies to: a model, and the include path to it. */
interface Scope {
  model: ModelStatic<Model>;
  path: string[]; // include aliases from the queried model, [] for the queried model itself
}

function sequelizeOf(scope: Scope): Sequelize {
  const { sequelize } = scope.model;

  if (!sequelize) {
    throw new Error(`${scope.model.name} is not initialized`);
  }

  return sequelize;
}

function isDefined<T>(value: T | undefined): value is T {
  return value !== undefined;
}

/**
 * Converts a filter built with `ModelWhereInput(model)` into a Sequelize `where` for a query on
 * `model`. Relation filters refer to the included models by their aliases (e.g. `card_faces`), so
 * the query must include every relation the filter uses, without a subquery: `filterIncludes`
 * gives those includes.
 */
export function toWhereOptions(
  model: ModelStatic<Model>,
  where: WhereInput | null | undefined,
): WhereOptions | undefined {
  return where ? convertWhere(where, { model, path: [] }) : undefined;
}

/** The relations that a filter uses, by alias, each with the relations it uses in turn. */
type UsedRelations = Map<string, { association: Association; relations: UsedRelations }>;

/**
 * Includes that join the relations `where` filters on, at any depth of and/or/not, and select none
 * of their columns, for a query on `model` that filters with `toWhereOptions(model, where)`. Each
 * relation is joined once, however many times the filter uses it.
 *
 * A row of `model` comes once for every joined row of a relation it has, so a query with these
 * includes and a `limit` should group by the primary key of `model`.
 */
export function filterIncludes(
  model: ModelStatic<Model>,
  where: WhereInput | null | undefined,
): IncludeOptions[] {
  const relations: UsedRelations = new Map();

  if (where) {
    collectRelations(where, model, relations);
  }

  return toIncludes(relations);
}

function collectRelations(where: WhereInput, model: ModelStatic<Model>, relations: UsedRelations) {
  for (const [key, value] of Object.entries(where)) {
    if (value == null) {
      continue;
    }

    if (key === 'and' || key === 'or') {
      for (const item of value as WhereInput[]) {
        collectRelations(item, model, relations);
      }
    } else if (key === 'not') {
      collectRelations(value as WhereInput, model, relations);
    } else if (model.associations[key]) {
      const association = model.associations[key];
      let used = relations.get(key);

      if (!used) {
        used = { association, relations: new Map() };
        relations.set(key, used);
      }

      collectRelations(value as WhereInput, association.target, used.relations);
    }
  }
}

function toIncludes(relations: UsedRelations): IncludeOptions[] {
  return [...relations.values()].map(({ association, relations: nested }) => ({
    association,
    as: association.as, // sequelize-typescript can't infer it when the models are related twice
    // Unscoped, as Sequelize would add the default-scope columns of the model to the query
    model: association.target.unscoped(),
    attributes: [],
    duplicating: false,
    include: toIncludes(nested),
  }));
}

/** Converts the sort keys of a `ModelOrderInput` into a Sequelize `order`, or undefined if none. */
export function toOrder(order: OrderInput[] | null | undefined): OrderItem[] | undefined {
  return order?.length ? order.map(({ field, direction }) => [field, direction]) : undefined;
}

/** The conditions of `where`, or undefined if it has none and so matches every row. */
function convertWhere(where: WhereInput, scope: Scope): WhereOptions | undefined {
  const conditions: WhereOptions[] = [];

  for (const [key, value] of Object.entries(where)) {
    if (value == null) {
      continue;
    }

    if (key === 'and') {
      conditions.push(
        ...(value as WhereInput[]).map((item) => convertWhere(item, scope)).filter(isDefined),
      );
    } else if (key === 'or') {
      const branches = (value as WhereInput[]).map((item) => convertWhere(item, scope));

      // A branch without conditions matches every row, and so does the whole `or`
      if (branches.every(isDefined)) {
        conditions.push(branches.length > 0 ? { [Op.or]: branches } : MATCH_NONE);
      }
    } else if (key === 'not') {
      const negated = convertWhere(value as WhereInput, scope);

      // Wrapped in Op.and: Sequelize ignores Op.not when its value is a literal, as list filters are
      conditions.push(negated ? { [Op.not]: { [Op.and]: [negated] } } : MATCH_NONE);
    } else if (scope.model.associations[key]) {
      const association = scope.model.associations[key];
      const related = convertWhere(value as WhereInput, {
        model: association.target,
        path: [...scope.path, association.as],
      });

      if (related) {
        conditions.push(related);
      }
    } else {
      conditions.push(...convertFieldFilter(key, value as FieldFilter | ObjectFilter, scope));
    }
  }

  if (conditions.length <= 1) {
    return conditions[0];
  }

  return { [Op.and]: conditions };
}

/** The Sequelize operators of a filter on one value, e.g. `{ [Op.gte]: 3 }`; `label` names it in errors. */
function toOperators(filter: FieldFilter, dialect: string, label: string): Record<symbol, unknown> {
  const comparisons = dialect === 'sqlite' ? SQLITE_COMPARISONS : COMPARISONS;
  const operators: Record<symbol, unknown> = {};

  for (const [operator, operand] of Object.entries(filter) as [FilterOperator, unknown][]) {
    if (operand == null) {
      continue;
    }

    if (operator === 'isNull') {
      operators[operand ? Op.is : Op.not] = null;
      continue;
    }

    const op = comparisons[operator];

    if (!op) {
      throw new Error(`${operator} can't filter ${label}`);
    }

    operators[op] = operand;
  }

  return operators;
}

function hasOperators(operators: Record<symbol, unknown>): boolean {
  return Object.getOwnPropertySymbols(operators).length > 0;
}

/** The quoted, table-qualified name of `column` in the query, for literal SQL. */
function columnSql(column: string, scope: Scope): string {
  const queryInterface = sequelizeOf(scope).getQueryInterface();
  const table = scope.path.length > 0 ? scope.path.join('->') : scope.model.name;

  return `${queryInterface.quoteIdentifier(table)}.${queryInterface.quoteIdentifier(column)}`;
}

function convertFieldFilter(
  attribute: string,
  filter: FieldFilter | ObjectFilter,
  scope: Scope,
): WhereOptions[] {
  const options = scope.model.getAttributes()[attribute];

  if (!options) {
    throw new Error(`${scope.model.name} has no column ${attribute} to filter by`);
  }

  const column = options.field ?? attribute;

  if (JSON_DATA_TYPES.has(dataTypeKey(options.type))) {
    const field = getModelColumnField(scope.model, attribute);

    return field && !field.isArray
      ? convertObjectFilter(filter as ObjectFilter, column, field, scope)
      : convertListFilter(filter as FieldFilter, column, scope);
  }

  const operators = toOperators(
    filter as FieldFilter,
    sequelizeOf(scope).getDialect(),
    `${scope.model.name}.${attribute}`,
  );

  if (!hasOperators(operators)) {
    return [];
  }

  // Sequelize qualifies the columns of the queried model; included ones go by $alias.column$
  const key = scope.path.length > 0 ? `$${[...scope.path, column].join('.')}$` : attribute;

  return [{ [key]: operators }];
}

function convertListFilter(filter: FieldFilter, column: string, scope: Scope): WhereOptions[] {
  const sequelize = sequelizeOf(scope);
  const dialect = sequelize.getDialect();
  const sql = LIST_SQL[dialect];

  if (!sql) {
    throw new Error(`List filters are not supported on ${dialect}`);
  }

  const target = columnSql(column, scope);
  const escape = (value: ListItem) => sequelize.escape(value);
  const conditions: WhereOptions[] = [];

  for (const [operator, operand] of Object.entries(filter) as [FilterOperator, unknown][]) {
    if (operand == null) {
      continue;
    }

    switch (operator) {
      case 'contains': {
        const items = [...new Set(operand as ListItem[])];

        // Every list has all of no items
        if (items.length > 0) {
          conditions.push(literal(sql.contains(target, items, escape)));
        }
        break;
      }
      case 'overlaps': {
        const items = [...new Set(operand as ListItem[])];

        conditions.push(
          items.length > 0 ? literal(sql.overlaps(target, items, escape)) : MATCH_NONE,
        );
        break;
      }
      case 'isEmpty':
        conditions.push(literal(sql.isEmpty(target, operand === true)));
        break;
      case 'isNull':
        conditions.push(literal(`${target} IS ${operand === true ? '' : 'NOT '}NULL`));
        break;
      default:
        throw new Error(`${operator} can't filter the list ${scope.model.name}.${column}`);
    }
  }

  return conditions;
}

/**
 * Filters by the fields of the objects in a JSON column, e.g. `{ commander: { eq: 'legal' } }`
 * for `legalities`. A missing key reads as null.
 */
function convertObjectFilter(
  filter: ObjectFilter,
  column: string,
  field: ModelColumnField,
  scope: Scope,
): WhereOptions[] {
  const sequelize = sequelizeOf(scope);
  const dialect = sequelize.getDialect();
  const fieldSql = OBJECT_FIELD_SQL[dialect];

  if (!fieldSql) {
    throw new Error(`JSON object filters are not supported on ${dialect}`);
  }

  const keyTypes = new Map(getObjectType(field.type)?.fields.map((key) => [key.name, key.type]));
  const target = columnSql(column, scope);
  const escape = (value: string) => sequelize.escape(value);
  const conditions: WhereOptions[] = [];

  for (const [key, keyFilter] of Object.entries(filter)) {
    if (keyFilter == null) {
      continue;
    }

    const keyType = keyTypes.get(key);

    if (keyType === undefined) {
      throw new Error(`${scope.model.name}.${column} has no field ${key} to filter by`);
    }

    const operators = toOperators(keyFilter, dialect, `${scope.model.name}.${column}.${key}`);

    if (hasOperators(operators)) {
      const value = literal(fieldSql(target, key, scalarName(keyType), escape));

      conditions.push(sqlWhere(value, operators as WhereOperators));
    }
  }

  return conditions;
}
