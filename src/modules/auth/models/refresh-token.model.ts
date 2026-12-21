import type { Optional } from 'sequelize';
import {
  BelongsTo,
  Column,
  CreatedAt,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { User } from 'src/modules/user/models/user.model';

export interface RefreshTokenAttributes {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
}

export interface RefreshTokenCreationAttributes extends Optional<
  RefreshTokenAttributes,
  'id' | 'created_at'
> {}

/**
 * A refresh token given to a user. Only the token's SHA-256 hash is stored, so the tokens can't be
 * read from the database.
 */
@Table({ tableName: 'RefreshTokens', underscored: true, timestamps: true, updatedAt: false })
export class RefreshToken extends Model<RefreshTokenAttributes, RefreshTokenCreationAttributes> {
  @Column({
    primaryKey: true,
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
  })
  override id: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  user_id: string;

  @BelongsTo(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column({
    type: DataType.STRING(64),
    allowNull: false,
    unique: true,
  })
  token_hash: string; // Hex SHA-256 of the token

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  expires_at: Date;

  @CreatedAt
  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  created_at: Date;
}
