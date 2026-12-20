import { ArgsType } from '@nestjs/graphql';
import { ModelWhereInput } from 'src/common/filters/model-where-input.type';
import { WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { Set } from '../models/set.model';

export const SetWhereInput = ModelWhereInput(Set, {
  exclude: ['object', 'scryfall_uri', 'uri', 'icon_svg_uri', 'search_uri'],
});

@ArgsType()
export class SetWhereArgs extends WhereQueryArgs(SetWhereInput) {}
