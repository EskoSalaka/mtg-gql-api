import { Field, ObjectType } from '@nestjs/graphql';
import { UUIDResolver } from 'graphql-scalars';
import type { Optional } from 'sequelize';
import {
  Column,
  CreatedAt,
  DataType,
  DefaultScope,
  Model,
  Table,
  UpdatedAt,
} from 'sequelize-typescript';
import { Auth } from 'src/modules/auth/auth.decorators';
import { Role } from '../types/user.enums';

export interface UserAttributes {
  id: string;
  username: string;
  password_hash: string;
  role: Role;
  created_at: Date;
  updated_at: Date;
}

export interface UserCreationAttributes extends Optional<
  UserAttributes,
  'id' | 'role' | 'created_at' | 'updated_at'
> {}

// The password hash is left out unless asked for with unscoped()
@DefaultScope(() => ({
  attributes: { exclude: ['password_hash'] },
}))
@Table({ tableName: 'Users', underscored: true, timestamps: true })
@ObjectType({ description: 'A user account.' })
export class User extends Model<UserAttributes, UserCreationAttributes> {
  @Column({
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  @Field(() => UUIDResolver)
  override id: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
    unique: true,
  })
  @Field({ description: 'The name the user logs in with. Always in lowercase.' })
  username: string;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  password_hash: string; // Never exposed in the schema

  @Column({
    type: DataType.STRING,
    allowNull: false,
    defaultValue: Role.user,
    validate: { isIn: [Object.values(Role)] },
  })
  @Auth(Role.admin)
  @Field(() => Role, { description: "The user's role. Admins only." })
  role: Role;

  @CreatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  created_at: Date;

  @UpdatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  updated_at: Date;
}
