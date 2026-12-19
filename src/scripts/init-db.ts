import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from 'src/app.module';
import { DBUpdateService } from 'src/modules/server-utils/services/db-update.service';

/**
 * Creates the database tables from the models.
 *
 *   npm run init-db             creates missing tables, leaving existing ones untouched
 *   npm run init-db -- --force  drops and recreates every table (deletes all data)
 */
function parseArgs(args: string[]): { force: boolean } {
  const unknown = args.filter((arg) => arg !== '--force');
  if (unknown.length > 0) {
    throw new Error(`Unknown argument: ${unknown[0]}. The only option is --force.`);
  }
  return { force: args.includes('--force') };
}

async function bootstrap() {
  const { force } = parseArgs(process.argv.slice(2));

  const app = await NestFactory.createApplicationContext(AppModule);
  await app.init();

  try {
    await app.get(DBUpdateService).initDb({ force });
  } catch (error) {
    new Logger('InitDb').error('Initializing the database failed', error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}

bootstrap();
