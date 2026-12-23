import { DataTypes } from "sequelize";

export function initializeNotificationModels(database, { User }) {
  const PushSubscription = database.define(
    "PushSubscription",
    {
      id: { type: DataTypes.UUID, primaryKey: true },
      userId: { type: DataTypes.UUID, allowNull: false, field: "user_id" },
      endpoint: { type: DataTypes.STRING(2048), allowNull: false },
      p256dh: { type: DataTypes.STRING(256), allowNull: false },
      auth: { type: DataTypes.STRING(128), allowNull: false },
      locale: {
        type: DataTypes.STRING(2),
        allowNull: false,
        defaultValue: "en",
      },
      userAgent: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: "user_agent",
      },
      lastSeenAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
        field: "last_seen_at",
      },
    },
    { tableName: "push_subscriptions", underscored: true },
  );

  User.hasMany(PushSubscription, {
    foreignKey: "userId",
    as: "pushSubscriptions",
  });
  PushSubscription.belongsTo(User, { foreignKey: "userId", as: "user" });

  return { PushSubscription };
}
