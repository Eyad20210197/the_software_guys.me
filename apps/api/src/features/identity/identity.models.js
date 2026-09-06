import { DataTypes } from 'sequelize';

export function initializeIdentityModels(database) {
  const User = database.define('User', {
    id: { type: DataTypes.UUID, primaryKey: true },
    email: { type: DataTypes.STRING(320), allowNull: false },
    displayName: { type: DataTypes.STRING(120), allowNull: false, field: 'display_name' },
    passwordHash: { type: DataTypes.TEXT, allowNull: false, field: 'password_hash' },
    role: { type: DataTypes.STRING(32), allowNull: false },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, field: 'is_active' },
    lastSignedInAt: { type: DataTypes.DATE, allowNull: true, field: 'last_signed_in_at' },
  }, { tableName: 'users', underscored: true });

  const Invitation = database.define('Invitation', {
    id: { type: DataTypes.UUID, primaryKey: true },
    email: { type: DataTypes.STRING(320), allowNull: false },
    displayName: { type: DataTypes.STRING(120), allowNull: false, field: 'display_name' },
    role: { type: DataTypes.STRING(32), allowNull: false },
    tokenHash: { type: DataTypes.STRING(64), allowNull: false, field: 'token_hash' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    acceptedAt: { type: DataTypes.DATE, allowNull: true, field: 'accepted_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' },
    invitedByUserId: { type: DataTypes.UUID, allowNull: true, field: 'invited_by_user_id' },
  }, { tableName: 'invitations', underscored: true });

  const Session = database.define('Session', {
    id: { type: DataTypes.UUID, primaryKey: true },
    userId: { type: DataTypes.UUID, allowNull: false, field: 'user_id' },
    tokenHash: { type: DataTypes.STRING(64), allowNull: false, field: 'token_hash' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' },
    lastSeenAt: { type: DataTypes.DATE, allowNull: false, field: 'last_seen_at' },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.STRING(500), allowNull: true, field: 'user_agent' },
  }, { tableName: 'sessions', underscored: true });

  const AuditEvent = database.define('AuditEvent', {
    id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
    actorUserId: { type: DataTypes.UUID, allowNull: true, field: 'actor_user_id' },
    action: { type: DataTypes.STRING(100), allowNull: false },
    entityType: { type: DataTypes.STRING(80), allowNull: false, field: 'entity_type' },
    entityId: { type: DataTypes.STRING(100), allowNull: false, field: 'entity_id' },
    metadata: { type: DataTypes.JSONB, allowNull: false },
    ipAddress: { type: DataTypes.STRING(64), allowNull: true, field: 'ip_address' },
    userAgent: { type: DataTypes.STRING(500), allowNull: true, field: 'user_agent' },
    createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW, field: 'created_at' },
  }, { tableName: 'audit_events', timestamps: false });

  User.hasMany(Session, { foreignKey: 'userId', as: 'sessions' });
  Session.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasMany(Invitation, { foreignKey: 'invitedByUserId', as: 'sentInvitations' });
  Invitation.belongsTo(User, { foreignKey: 'invitedByUserId', as: 'invitedBy' });

  return { User, Invitation, Session, AuditEvent };
}
