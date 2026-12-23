import { Op } from "sequelize";

export function createNotificationsRepository(database, models) {
  const { PushSubscription, User } = models;

  return {
    async upsertSubscription(values) {
      return database.transaction(async (transaction) => {
        const existing = await PushSubscription.findOne({
          where: { endpoint: values.endpoint },
          transaction,
          lock: transaction.LOCK?.UPDATE,
        });
        if (existing) {
          return existing.update(
            {
              userId: values.userId,
              p256dh: values.p256dh,
              auth: values.auth,
              locale: values.locale,
              userAgent: values.userAgent,
              lastSeenAt: values.lastSeenAt,
            },
            { transaction },
          );
        }
        return PushSubscription.create(values, { transaction });
      });
    },

    deleteByUserAndEndpoint(userId, endpoint) {
      return PushSubscription.destroy({ where: { userId, endpoint } });
    },

    deleteByIds(ids) {
      if (!ids.length) return Promise.resolve(0);
      return PushSubscription.destroy({ where: { id: { [Op.in]: ids } } });
    },

    deleteByUserId(userId) {
      return PushSubscription.destroy({ where: { userId } });
    },

    countForUser(userId) {
      return PushSubscription.count({ where: { userId } });
    },

    findActiveByRoles(roles) {
      return PushSubscription.findAll({
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "role", "isActive"],
            required: true,
            where: {
              isActive: true,
              role: { [Op.in]: roles },
            },
          },
        ],
      });
    },

    findActiveByUserId(userId, allowedRoles) {
      return PushSubscription.findAll({
        where: { userId },
        include: [
          {
            model: User,
            as: "user",
            attributes: ["id", "role", "isActive"],
            required: true,
            where: {
              isActive: true,
              role: { [Op.in]: allowedRoles },
            },
          },
        ],
      });
    },
  };
}
