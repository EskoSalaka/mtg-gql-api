import { Args, Query, Resolver } from '@nestjs/graphql';
import { InjectModel } from '@nestjs/sequelize';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { toWhereOptions } from 'src/common/filters/find-options';
import { Symbology } from './models/symbology.model';
import { SymbologyList } from './types/symbology-list.type';
import { SymbologyWhereArgs } from './types/symbology-query-args.type';

@Resolver(() => Symbology)
export class SymbologyResolver {
  constructor(
    @InjectModel(Symbology)
    private symbologyModel: typeof Symbology,
  ) {}

  @Query(() => SymbologyList)
  async symbology(
    @Args() query: SymbologyWhereArgs,
    @SelectedFields(Symbology, 'rows') symbologyFields: ModelField<Symbology>[],
  ) {
    const rows = await this.symbologyModel.findAll({
      where: toWhereOptions(this.symbologyModel, query.where),
      attributes: symbologyFields,
    });

    return { rows, total_rows: rows.length };
  }
}
