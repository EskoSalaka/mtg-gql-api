import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import {
  DBUpdateService,
  DbUpdateFiles,
} from 'src/modules/server-utils/services/db-update.service';

/**
 * Updates the database from Scryfall.
 *
 *   npm run update-db -- [--cards <file>] [--sets <file>] [--rulings <file>] [--symbology <file>]
 *
 * Each option reads that data from a local file instead of downloading it. Files can be
 * .json or .jsonl, optionally gzipped (.gz). Both `--cards <file>` and `--cards=<file>` work.
 */
function parseFileArgs(args: string[]): DbUpdateFiles {
  const files: DbUpdateFiles = {};

  for (let i = 0; i < args.length; i++) {
    const match = args[i].match(/^--(cards|sets|rulings|symbology)(?:=(.*))?$/);
    if (!match) {
      throw new Error(
        `Unknown argument: ${args[i]}. Expected --cards, --sets, --rulings or --symbology.`,
      );
    }

    const [, kind, inlineValue] = match;
    const value = inlineValue ?? args[++i];
    if (!value) {
      throw new Error(`Missing file path for --${kind}.`);
    }
    files[kind as keyof DbUpdateFiles] = value;
  }

  return files;
}

async function bootstrap() {
  const files = parseFileArgs(process.argv.slice(2));

  const app = await NestFactory.createApplicationContext(AppModule);
  await app.init();

  try {
    await app.get(DBUpdateService).updateDb({ files });
  } catch {
    process.exitCode = 1; // updateDb has logged the error
  } finally {
    await app.close();
  }
}

bootstrap();
