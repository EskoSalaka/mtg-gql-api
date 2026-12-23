import { Global, Logger, Module, ValidationPipe } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import * as path from 'path';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { GraphQLModule } from '@nestjs/graphql';
import { SetModule } from './modules/set/set.module';
import { ServerUtilsModule } from './modules/server-utils/server-utils.module';
import { CardFace } from './modules/card/models/card-face.model';
import { Card } from './modules/card/models/card.model';
import { Set } from './modules/set/models/set.model';
import { utilities as nestWinstonModuleUtilities, WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import { APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import type { Dialect } from 'sequelize';
import { EnvironmentVariables, logLevels, validateEnvironment } from './environment.config';
import { Ruling } from './modules/ruling/models/ruling.model';
import { CardModule } from './modules/card/card.module';
import { LatestPrice, Price } from './modules/card/models/price.model';
import { RulingModule } from './modules/ruling/ruling.module';
import { SymbologyModule } from './modules/symbology/symbology.module';
import { Symbology } from './modules/symbology/models/symbology.model';
import { DataLoaderInterceptor } from './common/interceptors/dataloader.interceptor';
import { UserModule } from './modules/user/user.module';
import { User } from './modules/user/models/user.model';
import { AuthModule } from './modules/auth/auth.module';
import { RefreshToken } from './modules/auth/models/refresh-token.model';
import { BoosterModule } from './modules/booster/booster.module';
import { DeckModule } from './modules/deck/deck.module';
import { Deck } from './modules/deck/models/deck.model';
import { DeckCard } from './modules/deck/models/deck-card.model';
import { addAuthDirective } from './modules/auth/auth.directive';
import { writeSchemaFile } from './common/schema-file';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const depthLimit = require('graphql-depth-limit');

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    WinstonModule.forRootAsync({
      useFactory: (config: ConfigService<EnvironmentVariables>) => {
        const transports = [];

        if (config.get('LOG_TRANSPORTS').includes('file')) {
          transports.push(
            new winston.transports.File({
              level: config.get('LOG_LEVEL'),
              dirname: config.get('LOG_PATH'),
              filename: 'mtg-gql.log',
              maxsize: config.get('LOG_MAX_SIZE'),
              maxFiles: config.get('LOG_MAX_FILES'),
              handleExceptions: true,
              format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.ms(),
                nestWinstonModuleUtilities.format.nestLike('MtgGql', {
                  colors: false,
                  prettyPrint: true,
                  processId: true,
                }),
              ),
            }),
          );
        }

        if (config.get('LOG_TRANSPORTS').includes('console')) {
          transports.push(
            new winston.transports.Console({
              level: config.get('LOG_LEVEL'),
              format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.ms(),
                nestWinstonModuleUtilities.format.nestLike('MtgGql', {
                  colors: true,
                  prettyPrint: true,
                  processId: true,
                }),
              ),
            }),
          );
        }

        return {
          levels: logLevels,
          transports,
        };
      },
      inject: [ConfigService],
    }),
    SequelizeModule.forRootAsync({
      imports: [],
      useFactory: (config: ConfigService<EnvironmentVariables>) => {
        const logger = new Logger('Sequelize');
        // Sequelize loads the matching driver itself: sqlite3 or pg.
        const dialect: Dialect = config.get('DB_URI').includes('sqlite') ? 'sqlite' : 'postgres';

        return {
          dialect,
          uri: config.get('DB_URI'),
          synchronize: config.get('DB_SYNCHRONIZE'),
          benchmark: true,
          logging: (sql, timimgs) => {
            logger.verbose(sql);
            logger.verbose('Benchmark: ' + timimgs + 'ms');
          },
          autoLoadModels: true,
          models: [
            Card,
            CardFace,
            Set,
            Ruling,
            Price,
            LatestPrice,
            Symbology,
            User,
            RefreshToken,
            Deck,
            DeckCard,
          ],
          repositoryMode: false,
          ssl: true,
        };
      },
      inject: [ConfigService],
    }),
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [],
      useFactory: async (config: ConfigService<EnvironmentVariables>) => ({
        // Built in memory, and written by transformSchema with the applied directives
        autoSchemaFile: true,
        transformSchema: async (schema) => {
          const schemaWithAuth = addAuthDirective(schema);
          await writeSchemaFile(schemaWithAuth, path.join(process.cwd(), 'src/schema.gql'));

          return schemaWithAuth;
        },
        graphiql: config.get('APOLLO_PLAYGROUND'),
        validationRules: [depthLimit(config.get('APOLLO_DEPTH_LIMIT'))],
      }),
      inject: [ConfigService],
    }),
    CardModule,
    SetModule,
    RulingModule,
    SymbologyModule,
    UserModule,
    AuthModule,
    BoosterModule,
    DeckModule,
    ServerUtilsModule,
  ],
  controllers: [],
  providers: [
    Logger,
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidUnknownValues: true,
      }),
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: DataLoaderInterceptor,
    },
  ],
  exports: [SequelizeModule],
})
export class AppModule {}
