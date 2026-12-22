import type { Type } from '@nestjs/common';
import { Field, InputType, type GqlTypeReference, type ReturnTypeFunc } from '@nestjs/graphql';
import type { Model, ModelStatic } from 'sequelize';
import { Association, getAssociations } from 'sequelize-typescript';
import {
  BooleanFilter,
  DateFilter,
  enumFilter,
  FloatFilter,
  IntFilter,
  listFilter,
  objectFilter,
  StringFilter,
  UUIDFilter,
  type FieldFilter,
  type ObjectFilter,
} from './filter-inputs.type';
import {
  enumName,
  getObjectType,
  JSON_DATA_TYPES,
  scalarName,
  selectModelFields,
  type FieldSelection,
  type ModelColumnField,
  type ModelColumnName,
  type TypeField,
} from './model-fields';

/** Whether `relation` of `model` holds one model (belongs-to or has-one) rather than a list. */
function isSingleRelation(model: ModelStatic<Model>, relation: string): boolean {
  const association = getAssociations(model.prototype)?.find((a) => a.getAs() === relation);
  const type = association?.getAssociation();

  return type === Association.BelongsTo || type === Association.HasOne;
}

/** A filter on a model, as the client sent it: column filters, relation filters and and/or/not. */
export interface WhereInput {
  and?: WhereInput[] | null;
  or?: WhereInput[] | null;
  not?: WhereInput | null;
  [field: string]: FieldFilter | ObjectFilter | WhereInput | WhereInput[] | null | undefined;
}

/** The properties of `M` that hold associated models, e.g. `card_faces` and `rulings` of `Card`. */
export type RelationKey<M extends Model> = Exclude<
  { [K in keyof M]-?: NonNullable<M[K]> extends Model | Model[] ? K : never }[keyof M],
  keyof Model
> &
  string;

export type ModelWhereInputOptions<M extends Model> = FieldSelection<M> & {
  name?: string; // prefix of the type name, `${name}WhereInput`; defaults to the model name
  description?: string;
  relations?: { [K in RelationKey<M>]?: () => Type<WhereInput> }; // filters on included models
  /**
   * Columns that the rows of a relation have too, e.g. the faces of a card. A filter on one of
   * them matches when the row or one of its related rows matches; see `toWhereOptions`.
   */
  sharedFields?: { [K in RelationKey<M>]?: readonly ModelColumnName<M>[] };
};

// The shared fields of each model, by column, with the relation that shares each one
const SHARED_FIELDS = new WeakMap<ModelStatic<Model>, ReadonlyMap<string, string>>();

/** The columns of `model` that a relation shares, by column, with the relation's name. */
export function getSharedFields(
  model: ModelStatic<Model>,
): ReadonlyMap<string, string> | undefined {
  return SHARED_FIELDS.get(model);
}

/** Registers the shared fields of `model`, which have to be filterable columns of the input. */
function registerSharedFields<M extends Model>(
  model: ModelStatic<M>,
  sharedFields: NonNullable<ModelWhereInputOptions<M>['sharedFields']>,
  columns: ModelColumnField[],
): ReadonlyMap<string, string> {
  const fields = new Map<string, string>();

  for (const [relation, names] of Object.entries(sharedFields) as [string, string[]][]) {
    for (const name of names) {
      const column = columns.find((candidate) => candidate.name === name);

      if (!column || (JSON_DATA_TYPES.has(column.dataType) && !column.isArray)) {
        throw new Error(`${model.name}.${name} is not a column that ${relation} can share`);
      }

      fields.set(name, relation);
    }
  }

  // The converter finds them by model, so every filter on the model has to share the same ones
  const registered = SHARED_FIELDS.get(model);

  if (registered && !isSameMap(registered, fields)) {
    throw new Error(`${model.name} already has a WhereInput with other shared fields`);
  }

  SHARED_FIELDS.set(model, fields);

  return fields;
}

function isSameMap(a: ReadonlyMap<string, string>, b: ReadonlyMap<string, string>): boolean {
  return a.size === b.size && [...a].every(([key, value]) => b.get(key) === value);
}

const SCALAR_FILTERS: Partial<Record<string, Type<FieldFilter>>> = {
  STRING: StringFilter,
  TEXT: StringFilter,
  CHAR: StringFilter,
  CITEXT: StringFilter,
  UUID: UUIDFilter,
  INTEGER: IntFilter,
  SMALLINT: IntFilter,
  MEDIUMINT: IntFilter,
  TINYINT: IntFilter,
  DECIMAL: FloatFilter,
  FLOAT: FloatFilter,
  DOUBLE: FloatFilter,
  REAL: FloatFilter,
  BOOLEAN: BooleanFilter,
  DATE: DateFilter,
};

// The fields of objects in JSON columns have no data type, so they go by their GraphQL scalar
const VALUE_FILTERS: Partial<Record<string, Type<FieldFilter>>> = {
  String: StringFilter,
  ID: StringFilter,
  URL: StringFilter,
  UUID: StringFilter,
  Int: IntFilter,
  Float: FloatFilter,
  Boolean: BooleanFilter,
};

/** The filter for one field of an object in a JSON column, or undefined if it can't be filtered. */
function valueFilterFor(field: TypeField): Type<FieldFilter> | undefined {
  const fieldEnumName = enumName(field.type);

  if (field.isArray) {
    return undefined;
  }

  return fieldEnumName
    ? enumFilter(field.type, fieldEnumName)
    : VALUE_FILTERS[scalarName(field.type) ?? ''];
}

/** The filter for a JSON column holding an object of `type`, by the fields that can be filtered. */
function objectFilterFor(type: GqlTypeReference): Type<ObjectFilter> | undefined {
  const objectType = getObjectType(type);
  const fields = (objectType?.fields ?? []).flatMap((field) => {
    const filter = valueFilterFor(field);

    return filter ? [{ name: field.name, filter, description: field.description }] : [];
  });

  return objectType && fields.length > 0 ? objectFilter(objectType.name, fields) : undefined;
}

/** The filter input type for a column, or undefined if the column can't be filtered. */
function filterFor(field: ModelColumnField): Type<FieldFilter | ObjectFilter> | undefined {
  const fieldEnumName = enumName(field.type);

  if (JSON_DATA_TYPES.has(field.dataType)) {
    if (!field.isArray) {
      return objectFilterFor(field.type);
    }

    // A list of enums or scalars. Lists of objects can't be filtered.
    const itemName = fieldEnumName ?? scalarName(field.type);

    return itemName ? listFilter(field.type, itemName) : undefined;
  }

  if (field.isArray) {
    return undefined;
  }

  return fieldEnumName ? enumFilter(field.type, fieldEnumName) : SCALAR_FILTERS[field.dataType];
}

/**
 * Builds the GraphQL input type `${name}WhereInput` that filters `model`. It has a field for each
 * selected column, typed by the column (e.g. `StringFilter`, `RarityFilter`, `ColorListFilter`,
 * or `LegalitiesFilter` for a JSON object), `and`, `or` and `not` to combine filters, and a field
 * for each entry of `relations`. Columns that can't be filtered, such as lists of objects, are
 * left out. Convert what the client sends into a Sequelize `where` with `toWhereOptions`.
 *
 * @example
 * export const CardWhereInput = ModelWhereInput(Card, {
 *   exclude: ['uri', 'scryfall_uri'],
 *   relations: { rulings: () => RulingWhereInput },
 *   sharedFields: { card_faces: ['name', 'oracle_text', 'power', 'toughness'] },
 * });
 */
export function ModelWhereInput<M extends Model>(
  model: ModelStatic<M>,
  options: ModelWhereInputOptions<M> = {},
): Type<WhereInput> {
  const columns = selectModelFields(
    model,
    options,
    (field) => filterFor(field) !== undefined,
    'filtered',
  );
  const sharedFields = registerSharedFields(model, options.sharedFields ?? {}, columns);

  @InputType(`${options.name ?? model.name}WhereInput`, {
    description:
      options.description ??
      `Filters ${model.name} rows. A row matches when every given field matches.`,
  })
  class ModelWhere implements WhereInput {
    [field: string]: FieldFilter | ObjectFilter | WhereInput | WhereInput[] | null | undefined;
  }

  const addField = (name: string, typeFn: ReturnTypeFunc, description?: string) =>
    Field(typeFn, { nullable: true, description })(ModelWhere.prototype, name);

  addField('and', () => [ModelWhere], 'Matches when every one of these filters matches.');
  addField('or', () => [ModelWhere], 'Matches when at least one of these filters matches.');
  addField('not', () => ModelWhere, 'Matches when this filter does not match.');

  for (const column of columns) {
    const filter = filterFor(column);
    const sharedWith = sharedFields.get(column.name);
    const description = sharedWith
      ? [column.description, `Matches when the ${model.name} or one of its ${sharedWith} matches.`]
          .filter(Boolean)
          .join(' ')
      : column.description;

    addField(column.name, () => filter, description);
  }

  const relations = Object.entries(options.relations ?? {}) as [
    string,
    (() => Type<WhereInput>) | undefined,
  ][];

  for (const [relation, whereType] of relations) {
    if (whereType) {
      const description = isSingleRelation(model, relation)
        ? `Filters by the ${relation}.` // not "Matches when the X matches": X can be plural, e.g. prices
        : `Matches when one of the ${relation} matches.`;

      addField(relation, whereType, description);
    }
  }

  return ModelWhere;
}
