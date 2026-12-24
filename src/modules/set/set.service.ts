import { Injectable } from '@nestjs/common';
import { Set } from './models/set.model';
import { InjectModel } from '@nestjs/sequelize';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';
import { toWhereOptions } from 'src/common/filters/find-options';
import type { SetWhereArgs } from './types/set-query-args.type';

@Injectable()
export class SetService {
  constructor(@InjectModel(Set) private setModel: typeof Set) {}

  async findOne(
    id: string,
    fields?: { setFields: ModelField<Set>[] },
  ): Promise<Set | EntityNotFoundError> {
    const result = await this.setModel.findByPk(id, {
      attributes: fields?.setFields,
    });

    if (!result) {
      return new EntityNotFoundError('Set', id);
    }

    return result;
  }

  /** The sets with the ids, the newest first. */
  findByIds(ids: string[], fields: { setFields: ModelField<Set>[] }) {
    return this.setModel.findAll({
      attributes: fields.setFields,
      where: { id: ids },
      order: [
        ['released_at', 'DESC'],
        ['name', 'ASC'],
      ],
    });
  }

  async findAll(
    query: SetWhereArgs,
    fields?: {
      setFields: ModelField<Set>[];
    },
  ) {
    const result = await this.setModel.unscoped().findAll({
      attributes: fields?.setFields,
      where: toWhereOptions(this.setModel, query.where),
    });

    return result;
  }
}
