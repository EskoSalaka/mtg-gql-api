import type { Type } from '@nestjs/common';
import { Field, InputType, type GqlTypeReference, type ReturnTypeFunc } from '@nestjs/graphql';
import type { Model, ModelStatic } from 'sequelize';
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
  type TypeField,
} from './model-fields';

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
};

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
 *   relations: { card_faces: () => CardFaceWhereInput },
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

    addField(column.name, () => filter, column.description);
  }

  const relations = Object.entries(options.relations ?? {}) as [
    string,
    (() => Type<WhereInput>) | undefined,
  ][];

  for (const [relation, whereType] of relations) {
    if (whereType) {
      addField(relation, whereType, `Matches when one of the ${relation} matches.`);
    }
  }

  return ModelWhere;
}
