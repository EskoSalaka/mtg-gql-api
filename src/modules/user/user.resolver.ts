import { UnauthorizedException } from '@nestjs/common';
import { Args, createUnionType, Mutation, ObjectType, Query, Resolver } from '@nestjs/graphql';
import { UUIDResolver } from 'graphql-scalars';
import { EntityNotFoundError } from 'src/common/types/errors.type';
import { ListResult } from 'src/common/types/list-result.type';
import { Auth, CurrentUser } from '../auth/auth.decorators';
import type { AuthenticatedUser } from '../auth/auth.service';
import { User } from './models/user.model';
import { Role } from './types/user.enums';
import { UserService } from './user.service';

@ObjectType()
class UserList extends ListResult(User) {}

const UserResult = createUnionType({
  name: 'UserResult',
  description: 'The user, or EntityNotFoundError if no user has the id.',
  types: () => [User, EntityNotFoundError] as const,
});

@Resolver(() => User)
export class UserResolver {
  constructor(private userService: UserService) {}

  @Auth()
  @Query(() => User, { description: 'The logged-in user.' })
  async me(@CurrentUser() authenticatedUser: AuthenticatedUser) {
    const user = await this.userService.findById(authenticatedUser.id);
    if (!user) {
      throw new UnauthorizedException('The user has been deleted.');
    }

    return user;
  }

  @Auth(Role.admin)
  @Query(() => UserList, { description: 'Every user. Admins only.' })
  async users() {
    const rows = await this.userService.findAll();

    return { rows, total_rows: rows.length };
  }

  @Auth(Role.admin)
  @Mutation(() => UserResult, {
    description:
      "Changes a user's role. Admins only. The user's current access token keeps the old role until it expires.",
  })
  async set_user_role(
    @Args('id', { type: () => UUIDResolver }) id: string,
    @Args('role', { type: () => Role }) role: Role,
  ): Promise<typeof UserResult> {
    return (await this.userService.setRole(id, role)) ?? new EntityNotFoundError('User', id);
  }
}
