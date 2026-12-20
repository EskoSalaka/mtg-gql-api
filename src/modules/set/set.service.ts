import { Injectable } from '@nestjs/common';
import { Set } from './models/set.model';
import { InjectModel } from '@nestjs/sequelize';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';

@Injectable()
export class SetService {
  constructor(@InjectModel(Set) private setModel: typeof Set) {}

  async findOne(
    id: string,
    fields?: { setFields: ModelField<Set>[] },
  ): Promise<Set | EntityNotFoundError> {
    let result = await this.setModel.findByPk(id, {
      attributes: fields?.setFields,
    });

    if (!result) {
      return new EntityNotFoundError('Set', id);
    }

    return result;
  }

  async findAll(
    query: { where: any },
    fields?: {
      setFields: ModelField<Set>[];
    },
  ) {
    let result = await this.setModel.unscoped().findAll({
      attributes: fields?.setFields,
      where: query.where,
    });

    return result;
  }
}
