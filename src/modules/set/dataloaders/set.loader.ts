import { Injectable } from '@nestjs/common';
import { NestDataLoader } from 'src/common/interceptors/dataloader.interceptor';
import { Set } from '../models/set.model';
import DataLoader from 'dataloader';
import * as _ from 'lodash';
import { SetService } from '../set.service';
import type { ModelField } from 'src/common/decorators/selected-fields.decorator';

export interface SetLoaderKey {
  id: string;
  fields: ModelField<Set>[]; // The Set fields the query selected
}

/**
 * Loads sets by id, selecting only the requested fields. A batch runs one query that selects
 * every field requested in it. The cache key includes the fields, so a set loaded with fewer
 * fields is never reused for a selection that needs more.
 */
@Injectable()
export class SetLoader implements NestDataLoader<SetLoaderKey, Set> {
  constructor(private setService: SetService) {}

  generateDataLoader(): DataLoader<SetLoaderKey, Set, string> {
    return new DataLoader<SetLoaderKey, Set, string>(
      async (keys) => {
        const ids = _.uniq(keys.map((key) => key.id));
        const setFields = _.union<ModelField<Set>>(['id'], ...keys.map((key) => key.fields));

        const sets = await this.setService.findAll({ where: { id: { in: ids } } }, { setFields });
        const setsById = _.keyBy(sets, 'id');

        return keys.map((key) => setsById[key.id]);
      },
      { cacheKeyFn: (key) => `${key.id}|${_.sortBy(key.fields).join(',')}` },
    );
  }
}
