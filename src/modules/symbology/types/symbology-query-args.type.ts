import { ArgsType } from '@nestjs/graphql';
import { ModelWhereInput } from 'src/common/filters/model-where-input.type';
import { WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { Symbology } from '../models/symbology.model';

export const SymbologyWhereInput = ModelWhereInput(Symbology, { exclude: ['object', 'svg_uri'] });

@ArgsType()
export class SymbologyWhereArgs extends WhereQueryArgs(SymbologyWhereInput) {}
