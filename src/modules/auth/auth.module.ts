import { Logger, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { SequelizeModule } from '@nestjs/sequelize';
import { randomBytes } from 'node:crypto';
import type { EnvironmentVariables } from 'src/environment.config';
import { UserModule } from '../user/user.module';
import { AuthGuard } from './auth.guard';
import { AuthResolver } from './auth.resolver';
import { AuthService } from './auth.service';
import { RefreshToken } from './models/refresh-token.model';

function getJwtSecret(config: ConfigService<EnvironmentVariables, true>) {
  const secret = config.get('JWT_SECRET', { infer: true });
  if (secret) {
    return secret;
  }

  // The environment validation requires JWT_SECRET in production
  new Logger('AuthModule').warn(
    'JWT_SECRET is not set, so a random one is used: access tokens stop working when the server restarts.',
  );
  return randomBytes(32).toString('base64url');
}

@Module({
  imports: [
    UserModule,
    SequelizeModule.forFeature([RefreshToken]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables, true>) => ({
        secret: getJwtSecret(config),
        signOptions: {
          algorithm: 'HS256',
          expiresIn: config.get('ACCESS_TOKEN_TTL', { infer: true }),
        },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  providers: [AuthService, AuthResolver, { provide: APP_GUARD, useClass: AuthGuard }],
})
export class AuthModule {}
