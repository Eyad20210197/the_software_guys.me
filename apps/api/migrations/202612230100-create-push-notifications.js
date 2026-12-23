import { DataTypes } from "sequelize";

export async function up({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "push_subscriptions",
      {
        id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
        user_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "CASCADE",
        },
        endpoint: {
          type: DataTypes.STRING(2048),
          allowNull: false,
          unique: true,
        },
        p256dh: { type: DataTypes.STRING(256), allowNull: false },
        auth: { type: DataTypes.STRING(128), allowNull: false },
        locale: {
          type: DataTypes.STRING(2),
          allowNull: false,
          defaultValue: "en",
        },
        user_agent: { type: DataTypes.STRING(500), allowNull: true },
        last_seen_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW,
        },
      },
      { transaction },
    );
    await queryInterface.addConstraint("push_subscriptions", {
      fields: ["locale"],
      type: "check",
      name: "push_subscriptions_locale_check",
      where: { locale: ["ar", "en"] },
      transaction,
    });
    await queryInterface.addIndex("push_subscriptions", ["user_id"], {
      name: "push_subscriptions_user_id",
      transaction,
    });

    await queryInterface.addColumn(
      "follow_ups",
      "reminder_sent_at",
      { type: DataTypes.DATE, allowNull: true },
      { transaction },
    );
    await queryInterface.sequelize.query(
      "CREATE INDEX follow_ups_pending_due_reminder ON follow_ups (due_at) WHERE status = 'pending' AND reminder_sent_at IS NULL;",
      { transaction },
    );
  });
}

export async function down({ context: queryInterface }) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.sequelize.query(
      "DROP INDEX IF EXISTS follow_ups_pending_due_reminder;",
      { transaction },
    );
    await queryInterface.removeColumn("follow_ups", "reminder_sent_at", {
      transaction,
    });
    await queryInterface.dropTable("push_subscriptions", { transaction });
  });
}
