import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import type { GraphQLResolveInfo } from 'graphql';
import { fieldsList } from 'graphql-fields-list';
import * as _ from 'lodash';
import type { Attributes, Model, ModelStatic } from 'sequelize';

/** A column name of a model, e.g. `'name' | 'set_id' | ...` for `Card`. */
export type ModelField<M extends Model> = Extract<keyof Attributes<M>, string>;

/**
 * The fields that the query selected at `path` of the field being resolved, for use as Sequelize
 * `attributes`. Only fields that are columns of `model` are included, so relations, __typename
 * and other non-column fields are left out.
 */
export function selectedFields<M extends Model>(
  info: GraphQLResolveInfo,
  model: ModelStatic<M>,
  path?: string,
): ModelField<M>[] {
  return _.intersection(
    fieldsList(info, { path }),
    Object.keys(model.getAttributes()),
  ) as ModelField<M>[];
}

const SelectedFieldsParam = createParamDecorator(
  (data: { model: ModelStatic<Model>; path?: string }, context: ExecutionContext) =>
    selectedFields(GqlExecutionContext.create(context).getInfo(), data.model, data.path),
);

/**
 * Resolver parameter decorator that gives the fields the query selected at `path` that are
 * columns of `model`, e.g.
 * `@SelectedFields(CardFace, 'rows.card_faces') cardFaceFields: ModelField<CardFace>[]`.
 */
export const SelectedFields = <M extends Model>(model: ModelStatic<M>, path?: string) =>
  SelectedFieldsParam({ model, path });
