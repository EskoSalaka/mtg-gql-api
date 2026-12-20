import type { Type } from '@nestjs/common';
import { Field, InputType, registerEnumType } from '@nestjs/graphql';
import type { Model, ModelStatic } from 'sequelize';
import { JSON_DATA_TYPES, selectModelFields, type FieldSelection } from './model-fields';

export enum SortDirection {
  ASC = 'ASC',
  DESC = 'DESC',
}

registerEnumType(SortDirection, {
  name: 'SortDirection',
  valuesMap: {
    ASC: { description: 'Ascending: smallest, earliest or A first' },
    DESC: { description: 'Descending: largest, latest or Z first' },
  },
});

/** One sort key, as the client sent it. */
export interface OrderInput {
  field: string;
  direction: SortDirection;
}

export type ModelOrderInputOptions<M extends Model> = FieldSelection<M> & {
  name?: string; // prefix of the type names, `${name}OrderInput` and `${name}OrderField`; defaults to the model name
};

/**
 * Builds the GraphQL input type `${name}OrderInput` that sorts `model` by one column: `field`, one
 * of the enum `${name}OrderField` of the selected columns, and `direction`, ASC unless given.
 * Lists and JSON columns can't be sorted by and are left out. Convert what the client sends into
 * a Sequelize `order` with `toOrder`.
 *
 * @example
 * export const CardOrderInput = ModelOrderInput(Card, { include: ['name', 'cmc', 'released_at'] });
 */
export function ModelOrderInput<M extends Model>(
  model: ModelStatic<M>,
  options: ModelOrderInputOptions<M> = {},
): Type<OrderInput> {
  const prefix = options.name ?? model.name;
  const columns = selectModelFields(
    model,
    options,
    (field) => !field.isArray && !JSON_DATA_TYPES.has(field.dataType),
    'sorted by',
  );

  if (columns.length === 0) {
    throw new Error(`${prefix}OrderInput has no columns to sort by`);
  }

  const orderField = Object.fromEntries(columns.map((column) => [column.name, column.name]));

  registerEnumType(orderField, {
    name: `${prefix}OrderField`,
    description: `The columns ${model.name} rows can be sorted by.`,
    valuesMap: Object.fromEntries(
      columns.map((column) => [column.name, { description: column.description }]),
    ),
  });

  @InputType(`${prefix}OrderInput`, { description: `Sorts ${model.name} rows by one column.` })
  class ModelOrder implements OrderInput {
    field: string;
    direction: SortDirection;
  }

  Field(() => orderField, { description: 'The column to sort by.' })(ModelOrder.prototype, 'field');
  Field(() => SortDirection, { defaultValue: SortDirection.ASC })(
    ModelOrder.prototype,
    'direction',
  );

  return ModelOrder;
}
