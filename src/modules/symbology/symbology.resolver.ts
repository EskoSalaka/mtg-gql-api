import { Args, ArgsType, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { InjectModel } from '@nestjs/sequelize';
import { SelectedFields, type ModelField } from 'src/common/decorators/selected-fields.decorator';
import { toWhereOptions } from 'src/common/filters/find-options';
import { ModelWhereInput } from 'src/common/filters/model-where-input.type';
import { WhereQueryArgs } from 'src/common/types/default-query-args.type';
import { ListResult } from 'src/common/types/list-result.type';
import { Symbology } from './models/symbology.model';

const SymbologyWhereInput = ModelWhereInput(Symbology, { exclude: ['object', 'svg_uri'] });

@ArgsType()
class SymbologyWhereArgs extends WhereQueryArgs(SymbologyWhereInput) {}

@ObjectType()
class SymbologyList extends ListResult(Symbology) {}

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
