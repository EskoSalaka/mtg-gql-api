import {
  Args,
  ArgsType,
  createUnionType,
  Field,
  Mutation,
  ObjectType,
  Resolver,
} from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';
import { BaseError } from 'src/common/types/errors.type';
import { User } from 'src/modules/user/models/user.model';
import { AuthService, type AuthSession } from './auth.service';

// Usernames aren't case-sensitive, so they are stored and looked up in lowercase
const toLowerCase = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

@ArgsType()
class RegisterArgs {
  @Field({
    description:
      'Letters, numbers, _ and -, 3 to 32 characters. Not case-sensitive: it is stored in lowercase.',
  })
  @Transform(toLowerCase)
  @Matches(/^[a-z0-9_-]{3,32}$/, {
    message: 'username must be 3 to 32 letters, numbers, _ or -',
  })
  username: string;

  @Field({ description: '8 to 128 characters.' })
  @IsString()
  @Length(8, 128)
  password: string;
}

@ArgsType()
class LoginArgs {
  @Field()
  @Transform(toLowerCase)
  @IsString()
  username: string;

  @Field()
  @IsString()
  password: string;
}

@ObjectType({ description: 'The tokens of a logged-in user.' })
class AuthPayload implements AuthSession {
  @Field({
    description:
      'Send it in the header `Authorization: Bearer <access_token>`. It expires after ACCESS_TOKEN_TTL seconds, 15 minutes by default.',
  })
  access_token: string;

  @Field({
    description:
      'Trade it for new tokens with refresh_tokens before it expires after REFRESH_TOKEN_TTL seconds, 30 days by default. It works once.',
  })
  refresh_token: string;

  @Field(() => User)
  user: User;

  constructor(session: AuthSession) {
    Object.assign(this, session);
  }
}

@ObjectType({ implements: () => [BaseError], description: 'Another user has the username.' })
class UsernameTakenError extends BaseError {
  constructor(username: string) {
    super(`The username ${username} is taken.`);
  }
}

@ObjectType({ implements: () => [BaseError], description: 'The username or password is wrong.' })
class InvalidCredentialsError extends BaseError {
  constructor() {
    super('Wrong username or password.');
  }
}

@ObjectType({
  implements: () => [BaseError],
  description: 'The refresh token is unknown, has been used or has expired.',
})
class InvalidRefreshTokenError extends BaseError {
  constructor() {
    super('The refresh token is invalid or has expired. Log in again.');
  }
}

const RegisterResult = createUnionType({
  name: 'RegisterResult',
  description: 'The new user and its tokens, or UsernameTakenError.',
  types: () => [AuthPayload, UsernameTakenError] as const,
});

const LoginResult = createUnionType({
  name: 'LoginResult',
  description: 'The user and its tokens, or InvalidCredentialsError.',
  types: () => [AuthPayload, InvalidCredentialsError] as const,
});

const RefreshTokensResult = createUnionType({
  name: 'RefreshTokensResult',
  description: 'New tokens, or InvalidRefreshTokenError.',
  types: () => [AuthPayload, InvalidRefreshTokenError] as const,
});

@Resolver()
export class AuthResolver {
  constructor(private authService: AuthService) {}

  @Mutation(() => RegisterResult, {
    description: 'Creates a user account with the user role and logs it in.',
  })
  async register(@Args() { username, password }: RegisterArgs): Promise<typeof RegisterResult> {
    const session = await this.authService.register(username, password);

    return session ? new AuthPayload(session) : new UsernameTakenError(username);
  }

  @Mutation(() => LoginResult)
  async login(@Args() { username, password }: LoginArgs): Promise<typeof LoginResult> {
    const session = await this.authService.login(username, password);

    return session ? new AuthPayload(session) : new InvalidCredentialsError();
  }

  @Mutation(() => RefreshTokensResult, {
    description:
      'Trades a refresh token for a new access token and refresh token. The old refresh token stops working.',
  })
  async refresh_tokens(
    @Args('refresh_token') refreshToken: string,
  ): Promise<typeof RefreshTokensResult> {
    const session = await this.authService.refresh(refreshToken);

    return session ? new AuthPayload(session) : new InvalidRefreshTokenError();
  }

  @Mutation(() => Boolean, {
    description:
      'Revokes the refresh token. The access token works until it expires, so clients should also forget it.',
  })
  async logout(@Args('refresh_token') refreshToken: string) {
    await this.authService.logout(refreshToken);

    return true;
  }
}
