import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { User } from './models/user.model';
import type { Role } from './types/user.enums';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User)
    private userModel: typeof User,
  ) {}

  findById(id: string) {
    return this.userModel.findByPk(id);
  }

  /** With `withPassword`, the user also has its password_hash, for checking a login. */
  findByUsername(username: string, { withPassword = false } = {}) {
    const model = withPassword ? this.userModel.unscoped() : this.userModel;

    return model.findOne({ where: { username } });
  }

  findAll() {
    return this.userModel.findAll({ order: [['username', 'ASC']] });
  }

  findByIds(ids: string[]) {
    return this.userModel.findAll({ where: { id: ids } });
  }

  /** Throws a UniqueConstraintError if the username is taken. */
  create(username: string, passwordHash: string) {
    return this.userModel.create({ username, password_hash: passwordHash });
  }

  /** The updated user, or null if no user has the id. */
  async setRole(id: string, role: Role) {
    const user = await this.userModel.findByPk(id);

    return user ? user.update({ role }) : null;
  }
}
