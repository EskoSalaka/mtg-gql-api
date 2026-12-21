import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import { randomBytes, randomUUID } from 'node:crypto';
import { Op, UniqueConstraintError } from 'sequelize';
import type { EnvironmentVariables } from 'src/environment.config';
import type { User } from 'src/modules/user/models/user.model';
import type { Role } from 'src/modules/user/types/user.enums';
import { UserService } from 'src/modules/user/user.service';
import { hashPassword, hashRefreshToken, verifyPassword } from './auth.util';
import { RefreshToken } from './models/refresh-token.model';

/** The user an access token was issued to. */
export interface AuthenticatedUser {
  id: string;
  role: Role;
}

/** What a user gets when logging in: a short-lived access token and a refresh token for new ones. */
export interface AuthSession {
  access_token: string;
  refresh_token: string;
  user: User;
}

interface AccessTokenPayload {
  sub: string; // The user's id
  role: Role;
}

@Injectable()
export class AuthService {
  // Checked when a login's username doesn't exist, so that the login takes as long as a wrong password
  private readonly dummyPasswordHash = hashPassword(randomUUID());

  constructor(
    private userService: UserService,
    private jwtService: JwtService,
    private config: ConfigService<EnvironmentVariables, true>,
    @InjectModel(RefreshToken)
    private refreshTokenModel: typeof RefreshToken,
  ) {}

  /** Creates a user with the user role and logs it in, or returns null if the username is taken. */
  async register(username: string, password: string): Promise<AuthSession | null> {
    const passwordHash = await hashPassword(password);

    try {
      const user = await this.userService.create(username, passwordHash);
      return await this.createSession(user);
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        return null;
      }
      throw error;
    }
  }

  /** Logs the user in, or returns null if the username or password is wrong. */
  async login(username: string, password: string): Promise<AuthSession | null> {
    const user = await this.userService.findByUsername(username, { withPassword: true });
    const passwordHash = user?.password_hash ?? (await this.dummyPasswordHash);
    const isPasswordCorrect = await verifyPassword(password, passwordHash);

    return user && isPasswordCorrect ? this.createSession(user) : null;
  }

  /**
   * Trades a refresh token for new tokens, or returns null if the token is unknown, used or
   * expired. Each refresh token works once.
   */
  async refresh(refreshToken: string): Promise<AuthSession | null> {
    const stored = await this.refreshTokenModel.findOne({
      where: { token_hash: hashRefreshToken(refreshToken) },
    });
    if (!stored) {
      return null;
    }

    // Only the request that deletes the token gets new ones, when two requests use it at once
    const deletedCount = await this.refreshTokenModel.destroy({ where: { id: stored.id } });
    if (deletedCount === 0 || stored.expires_at <= new Date()) {
      return null;
    }

    const user = await this.userService.findById(stored.user_id);

    return user ? this.createSession(user) : null;
  }

  /** Revokes the refresh token. Does nothing if it is unknown. */
  async logout(refreshToken: string) {
    await this.refreshTokenModel.destroy({
      where: { token_hash: hashRefreshToken(refreshToken) },
    });
  }

  /** The user the access token was issued to. Throws if the token is invalid or has expired. */
  async verifyAccessToken(accessToken: string): Promise<AuthenticatedUser> {
    try {
      const payload = await this.jwtService.verifyAsync<AccessTokenPayload>(accessToken);
      return { id: payload.sub, role: payload.role };
    } catch {
      throw new UnauthorizedException('The access token is invalid or has expired.');
    }
  }

  private async createSession(user: User): Promise<AuthSession> {
    const refreshToken = randomBytes(32).toString('base64url');
    const refreshTokenTtl = this.config.get('REFRESH_TOKEN_TTL', { infer: true });

    // Clean up the user's expired tokens, so they don't pile up
    await this.refreshTokenModel.destroy({
      where: { user_id: user.id, expires_at: { [Op.lte]: new Date() } },
    });
    await this.refreshTokenModel.create({
      user_id: user.id,
      token_hash: hashRefreshToken(refreshToken),
      expires_at: new Date(Date.now() + refreshTokenTtl * 1000),
    });

    const payload: AccessTokenPayload = { sub: user.id, role: user.role };

    return {
      access_token: await this.jwtService.signAsync(payload),
      refresh_token: refreshToken,
      user,
    };
  }
}
