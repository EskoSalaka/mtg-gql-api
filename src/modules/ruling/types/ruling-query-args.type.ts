import { ArgsType } from '@nestjs/graphql';
import { ModelOrderInput } from 'src/common/filters/model-order-input.type';
import { ModelWhereInput } from 'src/common/filters/model-where-input.type';
import { DefaultQueryArgs } from 'src/common/types/default-query-args.type';
import { Ruling } from '../models/ruling.model';

export const RulingWhereInput = ModelWhereInput(Ruling, { exclude: ['id'] });
export const RulingOrderInput = ModelOrderInput(Ruling, { exclude: ['id', 'oracle_id'] });

@ArgsType()
export class RulingQueryArgs extends DefaultQueryArgs(RulingWhereInput, RulingOrderInput) {}
