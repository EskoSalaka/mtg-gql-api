import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { GraphQLResolveInfo } from 'graphql';
import { fieldsList } from 'graphql-fields-list';
import * as _ from 'lodash';
import type { Attributes, Model, ModelStatic } from 'sequelize';

/** A column name of a model, e.g. `'name' | 'set_id' | ...` for `Card`. */
export type ModelField<M extends Model> = Extract<keyof Attributes<M>, string>;

/**
 * The columns of `model` that are always selected: its primary key and its default-scope attributes,
 * the keys that resolvers rely on. Sequelize adds the default scope to top-level queries but not to
 * included models, and it does not return an included model at all when no columns are selected.
 */
function requiredFields(model: ModelStatic<Model>): string[] {
  const scopeAttributes = model.options.defaultScope?.attributes;
  const scopeFields = Array.isArray(scopeAttributes)
    ? scopeAttributes.filter((attribute): attribute is string => typeof attribute === 'string')
    : [];

  return _.union(model.primaryKeyAttributes, scopeFields);
}

/**
 * The fields that the query selected at `path` of the field being resolved, for use as Sequelize
 * `attributes`. Only fields that are columns of `model` are included, so relations, __typename
 * and other non-column fields are left out, and the model's required fields are always included.
 */
export function selectedFields<M extends Model>(
  info: GraphQLResolveInfo,
  model: ModelStatic<M>,
  path?: string,
): ModelField<M>[] {
  const selected = _.intersection(fieldsList(info, { path }), Object.keys(model.getAttributes()));

  return _.union(requiredFields(model), selected) as ModelField<M>[];
}

const SelectedFieldsParam = createParamDecorator(
  (data: { model: ModelStatic<Model>; path?: string }, context: ExecutionContext) =>
    selectedFields(GqlExecutionContext.create(context).getInfo(), data.model, data.path),
);

/**
 * Resolver parameter decorator that gives the fields the query selected at `path` that are
 * columns of `model`, together with the model's required fields, e.g.
 * `@SelectedFields(CardFace, 'rows.card_faces') cardFaceFields: ModelField<CardFace>[]`.
 */
export const SelectedFields = <M extends Model>(model: ModelStatic<M>, path?: string) =>
  SelectedFieldsParam({ model, path });
