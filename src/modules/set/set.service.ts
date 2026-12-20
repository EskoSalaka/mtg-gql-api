import { Injectable } from '@nestjs/common';
import { Set } from './models/set.model';
import { InjectModel } from '@nestjs/sequelize';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';

@Injectable()
export class SetService {
  constructor(@InjectModel(Set) private setModel: typeof Set) {}

  async findOne(id: string, fields?: { setFields: ModelField<Set>[] }) {
    let result = await this.setModel.findByPk(id, {
      attributes: fields?.setFields,
    });

    if (!result) {
      throw new Error(`Set with id ${id} not found.`);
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
