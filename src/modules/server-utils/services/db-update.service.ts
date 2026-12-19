import { Injectable, Logger } from '@nestjs/common';
import { log } from 'console';
import { firstValueFrom } from 'rxjs';
import { HttpService } from '@nestjs/axios';
import { plainToInstance } from 'class-transformer';
import { CardFace, cardFaceUpdateFields } from 'src/modules/card/models/card-face.model';
import { Card, cardUpdateFields } from 'src/modules/card/models/card.model';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { validate, ValidationError } from 'class-validator';
import { ScryfallDataDTO } from '../DTO/scryfall-data.dto';
import { Set, setUpdateFields } from 'src/modules/set/models/set.model';
import { LatestPrice, Price, priceUpdateFields } from 'src/modules/card/models/price.model';
import { Ruling } from 'src/modules/ruling/models/ruling.model';
import { Symbology } from 'src/modules/symbology/models/symbology.model';
import type { Transaction } from 'sequelize';
import type { Readable } from 'stream';
import {
  inBatches,
  readScryfallFile,
  readScryfallFileItems,
  readScryfallStream,
} from '../utils/scryfall-data-reader';

/**
 * Cards are validated and inserted this many at a time. Each card is a large row with prices and
 * faces, so the batch is kept small enough that memory use stays low.
 */
const CARD_BATCH_SIZE = 1000;
/** Rulings are small rows, so they go in larger batches. */
const RULING_BATCH_SIZE = 5000;
/** Card progress is logged each time this many more cards are in. */
const PROGRESS_LOG_INTERVAL = 10000;
/** At most this many invalid items are described in a ScryfallDataError message. */
const MAX_DESCRIBED_INVALID_ITEMS = 5;

/**
 * Scryfall data that failed validation. The message lists the first few invalid items, with
 * their position, id, name and what is wrong; `errors` holds class-validator's full result.
 */
export class ScryfallDataError extends Error {
  constructor(
    readonly kind: keyof ScryfallDataDTO,
    items: any[],
    readonly errors: ValidationError[],
    offset = 0,
  ) {
    // There is one error, for `kind`, with a child for each invalid item, keyed by its index.
    const invalidItems = errors.flatMap((error) => error.children ?? []);
    const described = invalidItems.slice(0, MAX_DESCRIBED_INVALID_ITEMS).map((itemError) => {
      const index = Number(itemError.property);
      const item = items[index];
      const label = [item?.id, item?.name].filter(Boolean).join(' ');
      const problems = describeValidationErrors(itemError.children ?? []);
      return `  ${kind} #${offset + index + 1}${label ? ` (${label})` : ''}:\n${problems
        .map((problem) => `    ${problem}`)
        .join('\n')}`;
    });
    const more = invalidItems.length - described.length;

    super(
      `${invalidItems.length} invalid ${invalidItems.length === 1 ? 'entry' : 'entries'} in ${kind}:\n` +
        described.join('\n') +
        (more > 0 ? `\n  ...and ${more} more` : ''),
    );
    this.name = 'ScryfallDataError';
  }
}

/** Flattens class-validator errors into lines like `card_faces[0].cmc: cmc must be a number`. */
function describeValidationErrors(errors: ValidationError[], path = ''): string[] {
  return errors.flatMap((error) => {
    const property = /^\d+$/.test(error.property)
      ? `${path}[${error.property}]`
      : path
        ? `${path}.${error.property}`
        : error.property;
    const own = Object.values(error.constraints ?? {}).map((message) => `${property}: ${message}`);
    return [...own, ...describeValidationErrors(error.children ?? [], property)];
  });
}

/**
 * Local Scryfall data files to use instead of downloading. Each is optional: data without a
 * file is downloaded from Scryfall. See readScryfallFile for the supported formats.
 */
export interface DbUpdateFiles {
  /** Bulk card data, e.g. Scryfall's default-cards-*.jsonl.gz */
  cards?: string;
  /** The /sets API response */
  sets?: string;
  /** Bulk rulings data, e.g. Scryfall's rulings-*.jsonl.gz */
  rulings?: string;
  /** The /symbology API response */
  symbology?: string;
}

export interface DbUpdateOptions {
  /** Which bulk card data to download when no cards file is given. */
  bulkDataType?: ScryfallCardBulkDataType;
  files?: DbUpdateFiles;
}

@Injectable()
export class DBUpdateService {
  private readonly logger = new Logger(DBUpdateService.name);

  constructor(
    private http: HttpService,
    @InjectModel(Card) private cardModel: typeof Card,
    @InjectModel(Set) private setModel: typeof Set,
    @InjectModel(CardFace) private cardFaceModel: typeof CardFace,
    @InjectModel(Ruling) private rulingModel: typeof Ruling,
    @InjectModel(Price) private priceModel: typeof Price,
    @InjectModel(LatestPrice) private latestPriceModel: typeof LatestPrice,
    @InjectModel(Symbology) private symbologyModel: typeof Symbology,
    private db: Sequelize,
  ) {}

  /**
   * Creates the database tables from the models.
   *
   * By default only missing tables are created; existing tables are left as they are, even if
   * the models have changed since. With `force`, every table is dropped and recreated, which
   * deletes all data.
   */
  async initDb({ force = false }: { force?: boolean } = {}) {
    this.logger.log('--------------------------------------------------------------');
    this.logger.log(
      force
        ? 'Initializing database: dropping and recreating all tables...'
        : 'Initializing database: creating missing tables...',
    );

    await this.db.sync({ force, logging: false });

    const tables = Object.values(this.db.models).map((model) => model.tableName);
    this.logger.log(`Done. Tables: ${tables.sort().join(', ')}`);
    this.logger.log('--------------------------------------------------------------');
  }

  async updateDb({ bulkDataType = 'default_cards', files = {} }: DbUpdateOptions = {}) {
    this.logger.log('--------------------------------------------------------------');
    this.logger.log('Updating database');

    // The bulk data index is only needed when cards or rulings are downloaded, so fetch it lazily.
    let bulkDataOptions: IScryfallBulkData[] | undefined;
    const getDownloadUri = async (type: IScryfallBulkData['type']) => {
      bulkDataOptions ??= (
        await firstValueFrom(this.http.get('https://api.scryfall.com/bulk-data', {}))
      ).data.data as IScryfallBulkData[];

      const bulkData = bulkDataOptions.find((bdo) => bdo.type === type);
      if (!bulkData?.jsonl_download_uri) {
        throw new Error(
          `Scryfall has no ${type} bulk data to download. It has: ${bulkDataOptions
            .map((bdo) => bdo.type)
            .join(', ')}`,
        );
      }
      return bulkData.jsonl_download_uri;
    };

    // Everything happens in one transaction, so invalid data anywhere rolls back the whole update.
    // Cards and rulings are too many to hold in memory at once, so they are read, validated and
    // inserted in batches.
    try {
      await this.db.transaction(async (tx) => {
        const setsJSONData = await this.loadData('set', files.sets, async () => {
          return (await firstValueFrom(this.http.get('https://api.scryfall.com/sets'))).data.data;
        });

        this.logger.log('Validating set data...');
        const sets = await this.toValidDTOs('sets', setsJSONData);

        this.logger.log('Inserting set data into database...');
        await this.setModel.bulkCreate(sets as any, {
          logging: false,
          transaction: tx,
          updateOnDuplicate: setUpdateFields,
        });

        this.logger.log(`Done inserting ${sets.length} sets...`);

        const cardItems = this.loadItems('bulk card', files.cards, () =>
          getDownloadUri(bulkDataType),
        );

        this.logger.log('Validating and inserting card data into database...');

        let cardCount = 0;
        let cardFaceCount = 0;
        for await (const batch of inBatches(cardItems, CARD_BATCH_SIZE)) {
          const cards = await this.toValidDTOs('cards', batch, cardCount);

          await this.cardModel.bulkCreate(cards as any, {
            logging: false,
            updateOnDuplicate: cardUpdateFields,
            transaction: tx,
          });

          const prices = cards.map((c) => c.prices);
          await this.priceModel.bulkCreate(prices, {
            logging: false,
            transaction: tx,
          });
          await this.latestPriceModel.bulkCreate(prices, {
            logging: false,
            updateOnDuplicate: priceUpdateFields,
            transaction: tx,
          });

          const cardFaces = cards.flatMap((c) => c.card_faces);
          await this.cardFaceModel.bulkCreate(cardFaces, {
            logging: false,
            updateOnDuplicate: cardFaceUpdateFields,
            transaction: tx,
          });

          cardCount += cards.length;
          cardFaceCount += cardFaces.length;
          if (cardCount % PROGRESS_LOG_INTERVAL < cards.length) {
            this.logger.log(`Inserted ${cardCount} cards...`);
          }
        }
        this.logger.log(
          `Done inserting ${cardCount} cards with their prices and ${cardFaceCount} card faces...`,
        );

        const rulingItems = this.loadItems('rulings', files.rulings, () =>
          getDownloadUri('rulings'),
        );
        this.logger.log('Validating and inserting ruling data into database...');
        await this.rulingModel.truncate({ logging: false, transaction: tx });
        let rulingCount = 0;
        for await (const batch of inBatches(rulingItems, RULING_BATCH_SIZE)) {
          const rulings = await this.toValidDTOs('rulings', batch, rulingCount);
          await this.rulingModel.bulkCreate(rulings as any, {
            logging: false,
            transaction: tx,
          });
          rulingCount += rulings.length;
        }
        this.logger.log(`Done inserting ${rulingCount} rulings...`);

        await this.updateSymbology(tx, files.symbology);
      });
    } catch (error) {
      log(error);
      this.logger.error('Update Failed. Rolling back update...');
      this.logger.error(error);
    } finally {
      this.logger.log('Update complete');
      this.logger.log('--------------------------------------------------------------');
    }
  }

  /**
   * Loads one kind of Scryfall data: from `file` when one is given, otherwise with `download`.
   */
  private async loadData(
    label: string,
    file: string | undefined,
    download: () => Promise<any[]>,
  ): Promise<any[]> {
    if (file) {
      this.logger.log(`Reading ${label} data from ${file}...`);
      const data = await readScryfallFile(file);
      this.logger.log(`Done reading ${data.length} ${label} entries...`);
      return data;
    }

    this.logger.log(`Downloading ${label} data from scryfall...`);
    const data = await download();
    this.logger.log(`Done downloading ${label} data...`);
    return data;
  }

  /**
   * Loads one kind of Scryfall bulk data, yielding the items one at a time: from `file` when one
   * is given, otherwise downloaded from the URI `getDownloadUri` gives. Either way the data is
   * unzipped and parsed as it is consumed, so it never has to fit in memory at once.
   */
  private async *loadItems(
    label: string,
    file: string | undefined,
    getDownloadUri: () => Promise<string>,
  ): AsyncGenerator<any, void, undefined> {
    if (file) {
      this.logger.log(`Reading ${label} data from ${file}...`);
      yield* readScryfallFileItems(file);
      return;
    }

    const uri = await getDownloadUri();
    this.logger.log(`Downloading ${label} data from ${uri}...`);
    const response = await firstValueFrom(this.http.get<Readable>(uri, { responseType: 'stream' }));
    yield* readScryfallStream(response.data, uri);
  }

  /**
   * Turns raw Scryfall items into validated DTOs of the given kind. Throws a ScryfallDataError
   * describing the invalid items if any fail validation.
   *
   * @param offset How many items of this kind came before these, so errors give each item's
   * position in the whole data and not just in this batch.
   */
  private async toValidDTOs<K extends keyof ScryfallDataDTO>(
    kind: K,
    items: any[],
    offset = 0,
  ): Promise<ScryfallDataDTO[K]> {
    const data = plainToInstance(
      ScryfallDataDTO,
      { [kind]: items },
      {
        excludeExtraneousValues: true,
        exposeUnsetFields: true,
        exposeDefaultValues: true,
      },
    );

    const errors = await validate(data, {
      skipMissingProperties: false,
      whitelist: true,
    });

    if (errors.length > 0) {
      throw new ScryfallDataError(kind, items, errors, offset);
    }

    return data[kind];
  }

  async updateSymbology(transaction?: Transaction, file?: string) {
    this.logger.log('Updating symbology data...');

    try {
      await this.db.transaction({ transaction }, async (tx) => {
        const symbologyJSONData = await this.loadData('symbology', file, async () => {
          return (await firstValueFrom(this.http.get('https://api.scryfall.com/symbology', {})))
            .data.data;
        });

        const symbology = await this.toValidDTOs('symbology', symbologyJSONData);

        this.logger.log('Inserting symbology data into database...');
        await this.symbologyModel.truncate({ logging: false, transaction: tx });
        await this.symbologyModel.bulkCreate(symbology, {
          logging: false,
          transaction: tx,
        });
        this.logger.log(`Done inserting ${symbology.length} symbols...`);
      });
    } catch (error) {
      log(error);
      this.logger.error('Update Failed. Rolling back update...');
      this.logger.error(error);
      throw error;
    }
  }
}

/** The kinds of Scryfall bulk data that hold cards. */
export type ScryfallCardBulkDataType =
  | 'oracle_cards'
  | 'unique_artwork'
  | 'default_cards'
  | 'all_cards';

/** An entry in Scryfall's bulk data index, https://api.scryfall.com/bulk-data */
export interface IScryfallBulkData {
  object: 'bulk_data';
  id: string;
  uri: string;
  /** A card type, or 'rulings', 'art_tags' or 'oracle_tags' */
  type: ScryfallCardBulkDataType | 'rulings' | 'art_tags' | 'oracle_tags';
  name: string;
  description: string;
  /** The data as a gzipped JSON Lines file, one item per line */
  jsonl_download_uri: string;
  /** Size of the gzipped file in bytes */
  compressed_size: number;
  updated_at: string;
}
