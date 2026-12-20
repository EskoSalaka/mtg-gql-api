import {
  literal,
  Op,
  where as sqlWhere,
  type Association,
  type HasMany,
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
import { getSharedFields, type WhereInput } from './model-where-input.type';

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

// The same comparisons as SQL, for conditions written as literal SQL
const SQL_COMPARISONS: Partial<Record<FilterOperator, string>> = {
  eq: '=',
  ne: '<>',
  gt: '>',
  gte: '>=',
  lt: '<',
  lte: '<=',
  like: 'LIKE',
  notLike: 'NOT LIKE',
  iLike: 'ILIKE',
  notILike: 'NOT ILIKE',
};

const SQLITE_SQL_COMPARISONS: Partial<Record<FilterOperator, string>> = {
  ...SQL_COMPARISONS,
  iLike: 'LIKE',
  notILike: 'NOT LIKE',
};

const MATCH_NONE_SQL = '1 = 0';
const MATCH_NONE = literal(MATCH_NONE_SQL);

/** SQL that is true when `key` is one of the values that `subquery` selects. */
const IN_SUBQUERY_SQL: Partial<Record<string, (key: string, subquery: string) => string>> = {
  sqlite: (key, subquery) => `${key} IN (${subquery})`,
  // ARRAY() runs the subquery once, and = ANY() can then use an index even next to an OR
  postgres: (key, subquery) => `${key} = ANY(ARRAY(${subquery}))`,
};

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
 * `model`. Relation filters refer to the included models by their aliases (e.g. `rulings`), so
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
  const sharedFields = getSharedFields(scope.model);
  const sharedFilters = new Map<string, [string, FieldFilter][]>(); // by the relation sharing them

  for (const [key, value] of Object.entries(where)) {
    if (value == null) {
      continue;
    }

    const sharedWith = sharedFields?.get(key);

    if (sharedWith) {
      sharedFilters.set(sharedWith, [
        ...(sharedFilters.get(sharedWith) ?? []),
        [key, value as FieldFilter],
      ]);
    } else if (key === 'and') {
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

  for (const [relation, filters] of sharedFilters) {
    conditions.push(...convertSharedFilters(filters, relation, scope));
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

/** The quoted name of the table of `model`, with its schema if it has one. */
function tableSql(model: ModelStatic<Model>, sequelize: Sequelize): string {
  const queryInterface = sequelize.getQueryInterface();
  const table = model.getTableName();

  // QueryInterface has no quoteTable(), although its types say so
  return typeof table === 'string'
    ? queryInterface.quoteIdentifier(table)
    : queryInterface.quoteIdentifiers(`${table.schema}.${table.tableName}`);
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
  return listFilterSql(filter, column, scope).map((sql) => literal(sql));
}

/** The conditions of a list filter on the JSON column `column`, as SQL. */
function listFilterSql(filter: FieldFilter, column: string, scope: Scope): string[] {
  const sequelize = sequelizeOf(scope);
  const dialect = sequelize.getDialect();
  const sql = LIST_SQL[dialect];

  if (!sql) {
    throw new Error(`List filters are not supported on ${dialect}`);
  }

  const target = columnSql(column, scope);
  const escape = (value: ListItem) => sequelize.escape(value);
  const conditions: string[] = [];

  for (const [operator, operand] of Object.entries(filter) as [FilterOperator, unknown][]) {
    if (operand == null) {
      continue;
    }

    switch (operator) {
      case 'contains': {
        const items = [...new Set(operand as ListItem[])];

        // Every list has all of no items
        if (items.length > 0) {
          conditions.push(sql.contains(target, items, escape));
        }
        break;
      }
      case 'overlaps': {
        const items = [...new Set(operand as ListItem[])];

        conditions.push(items.length > 0 ? sql.overlaps(target, items, escape) : MATCH_NONE_SQL);
        break;
      }
      case 'isEmpty':
        conditions.push(sql.isEmpty(target, operand === true));
        break;
      case 'isNull':
        conditions.push(`${target} IS ${operand === true ? '' : 'NOT '}NULL`);
        break;
      default:
        throw new Error(`${operator} can't filter the list ${scope.model.name}.${column}`);
    }
  }

  return conditions;
}

/** The conditions of a filter on the column `column`, which holds single values, as SQL. */
function scalarFilterSql(filter: FieldFilter, column: string, scope: Scope): string[] {
  const sequelize = sequelizeOf(scope);
  const comparisons =
    sequelize.getDialect() === 'sqlite' ? SQLITE_SQL_COMPARISONS : SQL_COMPARISONS;
  const target = columnSql(column, scope);
  // Booleans too: Sequelize writes them as each dialect stores them
  const escape = (value: unknown) => sequelize.escape(value as string | number | Date);
  const conditions: string[] = [];

  for (const [operator, operand] of Object.entries(filter) as [FilterOperator, unknown][]) {
    if (operand == null) {
      continue;
    }

    if (operator === 'isNull') {
      conditions.push(`${target} IS ${operand === true ? '' : 'NOT '}NULL`);
    } else if (operator === 'in' || operator === 'notIn') {
      const items = operand as unknown[];

      // Nothing is in an empty list, and everything is not in it
      if (items.length > 0) {
        const values = items.map(escape).join(', ');

        conditions.push(`${target} ${operator === 'in' ? 'IN' : 'NOT IN'} (${values})`);
      } else if (operator === 'in') {
        conditions.push(MATCH_NONE_SQL);
      }
    } else if (comparisons[operator]) {
      conditions.push(`${target} ${comparisons[operator]} ${escape(operand)}`);
    } else {
      throw new Error(`${operator} can't filter ${scope.model.name}.${column}`);
    }
  }

  return conditions;
}

/** The conditions of a filter on the column of `attribute` in `scope`, as SQL. */
function fieldFilterSql(filter: FieldFilter, attribute: string, scope: Scope): string[] {
  const options = scope.model.getAttributes()[attribute];

  if (!options) {
    throw new Error(`${scope.model.name} has no column ${attribute} to filter by`);
  }

  const column = options.field ?? attribute;

  if (!JSON_DATA_TYPES.has(dataTypeKey(options.type))) {
    return scalarFilterSql(filter, column, scope);
  }

  if (!getModelColumnField(scope.model, attribute)?.isArray) {
    throw new Error(`${scope.model.name}.${attribute} holds objects and can't be shared`);
  }

  return listFilterSql(filter, column, scope);
}

/**
 * Converts the filters on the columns of `scope` that `relation` shares, all from one level of a
 * filter. They match a row when the row itself or one of its related rows matches all of them, so
 * `{ power: { eq: '2' }, toughness: { eq: '2' } }` needs a card or one of its faces to be a 2/2.
 *
 * `isNull: true` instead needs the column to be null on the row and all of its related rows, as
 * cards with faces leave the columns that their faces have null.
 *
 * The related rows are looked up in a subquery and not joined, so a row with none of them doesn't
 * get a joined row of nulls, and `not` matches when neither the row nor a related row matches.
 */
function convertSharedFilters(
  filters: [string, FieldFilter][],
  relation: string,
  scope: Scope,
): WhereOptions[] {
  const association = scope.model.associations[relation];

  if (association?.associationType !== 'HasMany') {
    throw new Error(`${scope.model.name} has no relation ${relation} with many rows to share with`);
  }

  const sequelize = sequelizeOf(scope);
  const queryInterface = sequelize.getQueryInterface();
  const inSubquery = IN_SUBQUERY_SQL[sequelize.getDialect()];

  if (!inSubquery) {
    throw new Error(`Shared fields are not supported on ${sequelize.getDialect()}`);
  }

  // Sequelize sets sourceKey on every HasMany (the source's primary key by default), its types omit it
  const { target, sourceKey, foreignKey } = association as HasMany & { sourceKey: string };
  const related: Scope = { model: target, path: [] }; // the subquery's own table, by model name
  const fieldOf = (model: ModelStatic<Model>, attribute: string) =>
    model.getAttributes()[attribute]?.field ?? attribute;
  const relatedKey = columnSql(fieldOf(target, foreignKey), related);
  // Without null keys: a key that isn't among the selected ones and a null would make IN null
  const inRelated = (conditions: string[]) =>
    inSubquery(
      columnSql(fieldOf(scope.model, sourceKey), scope),
      `SELECT ${relatedKey} FROM ${tableSql(target, sequelize)} AS ${queryInterface.quoteIdentifier(target.name)} WHERE ${[`${relatedKey} IS NOT NULL`, ...conditions].join(' AND ')}`,
    );

  const own: string[] = [];
  const shared: string[] = [];
  const results: WhereOptions[] = [];

  for (const [attribute, filter] of filters) {
    const { isNull, ...operators } = filter;
    const ownColumn = columnSql(fieldOf(scope.model, attribute), scope);

    if (isNull === true) {
      const relatedColumn = columnSql(fieldOf(target, attribute), related);

      results.push(
        literal(`(${ownColumn} IS NULL AND NOT (${inRelated([`${relatedColumn} IS NOT NULL`])}))`),
      );
    }

    const positive: FieldFilter = isNull === false ? { ...operators, isNull } : operators;
    const ownConditions = fieldFilterSql(positive, attribute, scope);

    if (ownConditions.length > 0) {
      // A null column makes the row's conditions false, not null, which `not` would leave null.
      // Unlike COALESCE(), this keeps the conditions usable by an index.
      own.push(...ownConditions, `${ownColumn} IS NOT NULL`);
      shared.push(...fieldFilterSql(positive, attribute, related));
    }
  }

  if (own.length > 0) {
    results.push(literal(`((${own.join(' AND ')}) OR ${inRelated(shared)})`));
  }

  return results;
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
