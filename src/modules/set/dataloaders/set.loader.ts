import { Injectable } from '@nestjs/common';
import { NestDataLoader } from 'src/common/interceptors/dataloader.interceptor';
import { Set } from '../models/set.model';
import DataLoader from 'dataloader';
import * as _ from 'lodash';
import { SetService } from '../set.service';

export interface SetLoaderKey {
  id: string;
  attributes: string[]; // The Set columns the query selected
}

/**
 * Loads sets by id, selecting only the requested columns. A batch runs one query that selects
 * every column requested in it. The cache key includes the columns, so a set loaded with fewer
 * columns is never reused for a selection that needs more.
 */
@Injectable()
export class SetLoader implements NestDataLoader<SetLoaderKey, Set> {
  constructor(private setService: SetService) {}

  generateDataLoader(): DataLoader<SetLoaderKey, Set, string> {
    return new DataLoader<SetLoaderKey, Set, string>(
      async (keys) => {
        const ids = _.uniq(keys.map((key) => key.id));
        const attributes = _.union(['id'], ...keys.map((key) => key.attributes));

        const sets = await this.setService.findAll(
          { where: { id: ids } },
          { setAttributes: attributes },
        );
        const setsById = _.keyBy(sets, 'id');

        return keys.map((key) => setsById[key.id]);
      },
      { cacheKeyFn: (key) => `${key.id}|${_.sortBy(key.attributes).join(',')}` },
    );
  }
}
