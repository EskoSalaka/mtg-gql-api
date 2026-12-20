import { Args, Query, Resolver } from '@nestjs/graphql';
import { InjectModel } from '@nestjs/sequelize';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { Symbology } from './models/symbology.model';
import { SymbologyList } from './types/symbology-list.type';
import { replaceKeysDeep } from '../card/utils';

@Resolver(() => Symbology)
export class SymbologyResolver {
  constructor(
    @InjectModel(Symbology)
    private symbologyModel: typeof Symbology,
  ) {}

  @Query(() => SymbologyList)
  async symbology(
    @Args() query: WhereQueryArgs,
    @SelectedFields(Symbology, 'rows') symbologyFields: ModelField<Symbology>[],
  ) {
    let topLevelSymbologyAttrMap = Object.keys(Symbology.getAttributes()).reduce<
      Record<string, string>
    >((acc, key) => {
      acc[key] = `$Symbology.${key}$`;
      return acc;
    }, {});

    let mappedWhere = replaceKeysDeep(query.where, topLevelSymbologyAttrMap);

    let rows = await this.symbologyModel.findAll({
      where: mappedWhere as any,
      attributes: symbologyFields,
    });

    return { rows, total_rows: rows.length };
  }
}
