import { DataTypes } from 'sequelize';

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async transaction => {
    await queryInterface.createTable('users', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      email: { type: DataTypes.STRING(320), allowNull: false, unique: true },
      display_name: { type: DataTypes.STRING(120), allowNull: false },
      password_hash: { type: DataTypes.TEXT, allowNull: false },
      role: { type: DataTypes.STRING(32), allowNull: false },
      is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      last_signed_in_at: { type: DataTypes.DATE, allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addConstraint('users', {
      fields: ['role'],
      type: 'check',
      name: 'users_role_check',
      where: { role: ['platform-admin', 'marketing-manager', 'sales-manager', 'sales-employee'] },
      transaction,
    });
    await queryInterface.sequelize.query(
      'CREATE UNIQUE INDEX users_email_lower_unique ON users (lower(email));',
      { transaction },
    );

    await queryInterface.createTable('invitations', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      email: { type: DataTypes.STRING(320), allowNull: false },
      display_name: { type: DataTypes.STRING(120), allowNull: false },
      role: { type: DataTypes.STRING(32), allowNull: false },
      token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      accepted_at: { type: DataTypes.DATE, allowNull: true },
      revoked_at: { type: DataTypes.DATE, allowNull: true },
      invited_by_user_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addConstraint('invitations', {
      fields: ['role'],
      type: 'check',
      name: 'invitations_role_check',
      where: { role: ['platform-admin', 'marketing-manager', 'sales-manager', 'sales-employee'] },
      transaction,
    });
    await queryInterface.addIndex('invitations', ['email', 'created_at'], {
      name: 'invitations_email_created_at', transaction,
    });

    await queryInterface.createTable('sessions', {
      id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      token_hash: { type: DataTypes.STRING(64), allowNull: false, unique: true },
      expires_at: { type: DataTypes.DATE, allowNull: false },
      revoked_at: { type: DataTypes.DATE, allowNull: true },
      last_seen_at: { type: DataTypes.DATE, allowNull: false },
      ip_address: { type: DataTypes.STRING(64), allowNull: true },
      user_agent: { type: DataTypes.STRING(500), allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addIndex('sessions', ['user_id', 'expires_at'], {
      name: 'sessions_user_id_expires_at', transaction,
    });

    await queryInterface.createTable('audit_events', {
      id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true, allowNull: false },
      actor_user_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      action: { type: DataTypes.STRING(100), allowNull: false },
      entity_type: { type: DataTypes.STRING(80), allowNull: false },
      entity_id: { type: DataTypes.STRING(100), allowNull: false },
      metadata: { type: DataTypes.JSONB, allowNull: false, defaultValue: {} },
      ip_address: { type: DataTypes.STRING(64), allowNull: true },
      user_agent: { type: DataTypes.STRING(500), allowNull: true },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    }, { transaction });
    await queryInterface.addIndex('audit_events', ['entity_type', 'entity_id', 'created_at'], {
      name: 'audit_events_entity_created_at', transaction,
    });
    await queryInterface.addIndex('audit_events', ['actor_user_id', 'created_at'], {
      name: 'audit_events_actor_created_at', transaction,
    });

    await queryInterface.sequelize.query(`
      CREATE FUNCTION prevent_audit_event_mutation() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'audit events are append-only';
      END;
      $$ LANGUAGE plpgsql;
      CREATE TRIGGER audit_events_append_only
      BEFORE UPDATE OR DELETE ON audit_events
      FOR EACH ROW EXECUTE FUNCTION prevent_audit_event_mutation();
    `, { transaction });
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async transaction => {
    await queryInterface.sequelize.query('DROP TRIGGER IF EXISTS audit_events_append_only ON audit_events;', { transaction });
    await queryInterface.sequelize.query('DROP FUNCTION IF EXISTS prevent_audit_event_mutation();', { transaction });
    await queryInterface.dropTable('audit_events', { transaction });
    await queryInterface.dropTable('sessions', { transaction });
    await queryInterface.dropTable('invitations', { transaction });
    await queryInterface.dropTable('users', { transaction });
  });
}
