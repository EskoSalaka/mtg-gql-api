import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import type { NestDataLoader } from 'src/common/interceptors/dataloader.interceptor';
import type { User } from '../models/user.model';
import { UserService } from '../user.service';

/** Loads users by id, a batch in one query. Gives undefined for an id that no user has. */
@Injectable()
export class UserLoader implements NestDataLoader<string, User | undefined> {
  constructor(private userService: UserService) {}

  generateDataLoader(): DataLoader<string, User | undefined> {
    return new DataLoader<string, User | undefined>(async (ids) => {
      const users = await this.userService.findByIds([...ids]);
      const usersById = new Map(users.map((user) => [user.id, user]));

      return ids.map((id) => usersById.get(id));
    });
  }
}
