import type { Type } from '@nestjs/common';
import {
  getFieldsAndDecoratorForType,
  TypeMetadataStorage,
  type GqlTypeReference,
} from '@nestjs/graphql';
import { isScalarType } from 'graphql';
import type { Model, ModelStatic } from 'sequelize';
import { getAttributes as getColumnOptions } from 'sequelize-typescript';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';

/** A field of a GraphQL type. */
export interface TypeField {
  name: string;
  type: GqlTypeReference; // the GraphQL type of the field, or of one item when isArray
  isArray: boolean;
  description?: string;
}

/** A column of a model that is also one of its GraphQL fields. */
export interface ModelColumnField extends TypeField {
  dataType: string; // the Sequelize data type key, e.g. 'STRING' or 'JSONB'
}

type FieldMetadata = ReturnType<typeof getFieldsAndDecoratorForType>['fields'][number];

function toTypeField(field: FieldMetadata): TypeField {
  return {
    name: field.name,
    type: field.typeFn(),
    isArray: field.options.isArray ?? false,
    description: field.description,
  };
}

/**
 * A column name of `M`: a key of its attributes, or a property its class declares, since the
 * attributes interface of a model can leave out a column (e.g. `CardFace.card_id`).
 */
export type ModelColumnName<M extends Model> =
  ModelField<M> | Exclude<Extract<keyof M, string>, keyof Model>;

/**
 * Which of a model's columns a builder uses: only the `include`d ones, or every supported one but
 * the `exclude`d ones. Without either, every supported column.
 */
export type FieldSelection<M extends Model> =
  | { include: readonly ModelColumnName<M>[]; exclude?: never }
  | { include?: never; exclude?: readonly ModelColumnName<M>[] };

export const JSON_DATA_TYPES: ReadonlySet<string> = new Set(['JSON', 'JSONB']);

/** The key of a Sequelize data type, e.g. 'STRING', given as a class or an instance. */
export function dataTypeKey(type: unknown): string {
  const key = (type as { key?: unknown } | undefined)?.key;

  return typeof key === 'string' ? key : 'UNKNOWN';
}

/**
 * The columns of `model` that have a GraphQL field, in field order. Read from the decorators, so
 * it works while modules load, before Sequelize or the GraphQL schema is set up.
 */
export function getModelColumnFields(model: ModelStatic<Model>): ModelColumnField[] {
  const columns: Record<string, { type?: unknown }> = getColumnOptions(model.prototype) ?? {};
  const { fields } = getFieldsAndDecoratorForType(model);

  return fields
    .filter((field) => field.name in columns)
    .map((field) => ({ ...toTypeField(field), dataType: dataTypeKey(columns[field.name]?.type) }));
}

const columnFieldsByModel = new WeakMap<ModelStatic<Model>, Map<string, ModelColumnField>>();

/** The column field `name` of `model`, read once per model. */
export function getModelColumnField(
  model: ModelStatic<Model>,
  name: string,
): ModelColumnField | undefined {
  let fields = columnFieldsByModel.get(model);

  if (!fields) {
    fields = new Map(getModelColumnFields(model).map((field) => [field.name, field]));
    columnFieldsByModel.set(model, fields);
  }

  return fields.get(name);
}

/**
 * The GraphQL name and fields of `type` if it is an object type class, such as `Legalities`, which
 * is stored in a JSON column. Undefined for enums, scalars and other types.
 */
export function getObjectType(
  type: GqlTypeReference,
): { name: string; fields: TypeField[] } | undefined {
  const metadata =
    typeof type === 'function'
      ? TypeMetadataStorage.getObjectTypeMetadataByTarget(type as Type<unknown>)
      : undefined;

  if (!metadata) {
    return undefined;
  }

  const { fields } = getFieldsAndDecoratorForType(type as Type<unknown>);

  return { name: metadata.name, fields: fields.map(toTypeField) };
}

/** The GraphQL name of `type` if it is a registered enum, e.g. 'Rarity'. */
export function enumName(type: GqlTypeReference): string | undefined {
  return TypeMetadataStorage.getEnumsMetadata().find((metadata) => metadata.ref === type)?.name;
}

/** The GraphQL name of `type` if it is a scalar, e.g. 'String' or 'Int'. */
export function scalarName(type: GqlTypeReference): string | undefined {
  if (type === String) {
    return 'String';
  }

  if (type === Boolean) {
    return 'Boolean';
  }

  // Like Nest, which makes a `number` field a Float
  if (type === Number) {
    return 'Float';
  }

  return isScalarType(type) ? type.name : undefined;
}

/**
 * Applies `selection` to the column fields of `model`. `isSupported` says which columns the builder
 * can use: unsupported ones are skipped, but naming one in `include` is an error, as is naming a
 * column that has no GraphQL field. `purpose` completes the error message, e.g. 'filtered'.
 */
export function selectModelFields<M extends Model>(
  model: ModelStatic<M>,
  selection: FieldSelection<M>,
  isSupported: (field: ModelColumnField) => boolean,
  purpose: string,
): ModelColumnField[] {
  const fields = getModelColumnFields(model);
  const byName = new Map(fields.map((field) => [field.name, field]));
  const { include, exclude } = selection;

  if (include && exclude) {
    throw new Error(`${model.name}: pass either include or exclude, not both`);
  }

  for (const name of include ?? exclude ?? []) {
    if (!byName.has(name)) {
      throw new Error(`${model.name}.${name} is not a column with a GraphQL field`);
    }
  }

  if (!include) {
    const excluded = new Set<string>(exclude);

    return fields.filter((field) => isSupported(field) && !excluded.has(field.name));
  }

  return include.map((name) => {
    const field = byName.get(name)!;

    if (!isSupported(field)) {
      throw new Error(`${model.name}.${name} can't be ${purpose}`);
    }

    return field;
  });
}
