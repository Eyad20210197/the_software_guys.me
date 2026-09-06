import { Op } from 'sequelize';

export function createIdentityRepository(database, models) {
  const { User, Invitation, Session, AuditEvent } = models;

  return {
    transaction: callback => database.transaction(callback),

    findUserByEmail(email, options = {}) {
      return User.findOne({ where: { email }, ...options });
    },

    findUserById(id, options = {}) {
      return User.findByPk(id, options);
    },

    listUsers() {
      return User.findAll({
        attributes: ['id', 'email', 'displayName', 'role', 'isActive'],
        order: [['createdAt', 'ASC']],
      });
    },

    createUser(values, options = {}) {
      return User.create(values, options);
    },

    countActiveAdmins(options = {}) {
      return User.count({ where: { role: 'platform-admin', isActive: true }, ...options });
    },

    lockActiveAdmins(options = {}) {
      return User.findAll({
        attributes: ['id'],
        where: { role: 'platform-admin', isActive: true },
        ...options,
      });
    },

    updateUser(user, values, options = {}) {
      return user.update(values, options);
    },

    createInvitation(values, options = {}) {
      return Invitation.create(values, options);
    },

    findInvitationByTokenHash(tokenHash, options = {}) {
      return Invitation.findOne({ where: { tokenHash }, ...options });
    },

    createSession(values, options = {}) {
      return Session.create(values, options);
    },

    findSessionWithUser(tokenHash) {
      return Session.findOne({
        where: {
          tokenHash,
          revokedAt: null,
          expiresAt: { [Op.gt]: new Date() },
        },
        include: [{ model: User, as: 'user', required: true, where: { isActive: true } }],
      });
    },

    findSessionByTokenHash(tokenHash, options = {}) {
      return Session.findOne({ where: { tokenHash }, ...options });
    },

    revokeSessionsForUser(userId, now, options = {}) {
      return Session.update({ revokedAt: now }, {
        where: { userId, revokedAt: null },
        ...options,
      });
    },

    appendAuditEvent(values, options = {}) {
      return AuditEvent.create(values, options);
    },

    listAuditEvents(limit = 50) {
      return AuditEvent.findAll({
        attributes: ['id', 'actorUserId', 'action', 'entityType', 'entityId', 'metadata', 'createdAt'],
        order: [['createdAt', 'DESC'], ['id', 'DESC']],
        limit,
      });
    },
  };
}
