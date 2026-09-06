import { randomUUID } from 'node:crypto';
import { ADMIN_ROLE, ROLES, toPublicUser } from './identity.constants.js';
import { ApiError, invalidCredentials } from './identity.errors.js';
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from './password.js';
import { createOpaqueToken, hashToken } from './tokens.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function validatePassword(password) {
  if (password.length < 12 || password.length > 200) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Password must be between 12 and 200 characters.');
  }
}

function assertAdmin(actor) {
  if (!actor || actor.role !== ADMIN_ROLE) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action.');
  }
}

function auditContext(context = {}) {
  return {
    ipAddress: context.ipAddress?.slice(0, 64) || null,
    userAgent: context.userAgent?.slice(0, 500) || null,
  };
}

export function createIdentityService(repository, { sessionTtlHours = 168, invitationTtlHours = 48 } = {}) {
  async function issueSession(user, context, options = {}) {
    const now = new Date();
    const token = createOpaqueToken();
    const expiresAt = new Date(now.getTime() + sessionTtlHours * 60 * 60 * 1000);
    const session = await repository.createSession({
      id: randomUUID(),
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt,
      lastSeenAt: now,
      ...auditContext(context),
    }, options);
    return { token, expiresAt, sessionId: session.id };
  }

  return {
    async recordAudit(actor, event, context = {}, options = {}) {
      return repository.appendAuditEvent({
        actorUserId: actor?.id || null,
        action: event.action,
        entityType: event.entityType,
        entityId: String(event.entityId),
        metadata: event.metadata || {},
        ...auditContext(context),
      }, options);
    },

    async signIn({ email, password }, context = {}) {
      const normalizedEmail = normalizeEmail(email);
      const user = await repository.findUserByEmail(normalizedEmail);
      const isValid = await verifyPassword(password, user?.passwordHash || DUMMY_PASSWORD_HASH);
      if (!user || !isValid || !user.isActive) throw invalidCredentials();

      const session = await repository.transaction(async transaction => {
        const issued = await issueSession(user, context, { transaction });
        const now = new Date();
        await repository.updateUser(user, { lastSignedInAt: now }, { transaction });
        await repository.appendAuditEvent({
          actorUserId: user.id,
          action: 'session.signed-in',
          entityType: 'session',
          entityId: issued.sessionId,
          metadata: {},
          ...auditContext(context),
        }, { transaction });
        return issued;
      });
      return { user: toPublicUser(user), ...session };
    },

    async authenticate(token) {
      if (!token) throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in is required.');
      const session = await repository.findSessionWithUser(hashToken(token));
      if (!session) throw new ApiError(401, 'UNAUTHENTICATED', 'Your session is invalid or expired.');
      return { user: toPublicUser(session.user), sessionId: session.id };
    },

    async signOut(token, actor, context = {}) {
      if (!token) return;
      await repository.transaction(async transaction => {
        const session = await repository.findSessionByTokenHash(hashToken(token), { transaction });
        if (!session || session.revokedAt) return;
        await session.update({ revokedAt: new Date() }, { transaction });
        await repository.appendAuditEvent({
          actorUserId: actor?.id || null,
          action: 'session.signed-out',
          entityType: 'session',
          entityId: session.id,
          metadata: {},
          ...auditContext(context),
        }, { transaction });
      });
    },

    async createInvitation(actor, input, context = {}) {
      assertAdmin(actor);
      const email = normalizeEmail(input.email);
      if (!EMAIL_PATTERN.test(email)) throw new ApiError(422, 'VALIDATION_ERROR', 'Enter a valid email address.');
      if (!ROLES.includes(input.role)) throw new ApiError(422, 'VALIDATION_ERROR', 'Select a valid role.');
      if (!input.displayName?.trim()) throw new ApiError(422, 'VALIDATION_ERROR', 'Display name is required.');
      if (await repository.findUserByEmail(email)) {
        throw new ApiError(409, 'USER_EXISTS', 'A user with this email already exists.');
      }

      const token = createOpaqueToken();
      const invitation = await repository.transaction(async transaction => {
        const created = await repository.createInvitation({
          id: randomUUID(),
          email,
          displayName: input.displayName.trim(),
          role: input.role,
          tokenHash: hashToken(token),
          expiresAt: new Date(Date.now() + invitationTtlHours * 60 * 60 * 1000),
          invitedByUserId: actor.id,
        }, { transaction });
        await repository.appendAuditEvent({
          actorUserId: actor.id,
          action: 'invitation.created',
          entityType: 'invitation',
          entityId: created.id,
          metadata: { email, role: input.role },
          ...auditContext(context),
        }, { transaction });
        return created;
      });
      return {
        invitation: {
          id: invitation.id,
          email: invitation.email,
          displayName: invitation.displayName,
          role: invitation.role,
          expiresAt: invitation.expiresAt,
        },
        token,
      };
    },

    async acceptInvitation(token, password, context = {}) {
      validatePassword(password);
      const tokenHash = hashToken(token);
      try {
        return await repository.transaction(async transaction => {
          const invitation = await repository.findInvitationByTokenHash(tokenHash, {
            transaction,
            lock: transaction.LOCK?.UPDATE,
          });
          if (!invitation || invitation.acceptedAt || invitation.revokedAt || invitation.expiresAt <= new Date()) {
            throw new ApiError(410, 'INVITATION_INVALID', 'This invitation is invalid or has expired.');
          }
          if (await repository.findUserByEmail(invitation.email, { transaction })) {
            throw new ApiError(409, 'USER_EXISTS', 'A user with this email already exists.');
          }

          const user = await repository.createUser({
            id: randomUUID(),
            email: invitation.email,
            displayName: invitation.displayName,
            role: invitation.role,
            passwordHash: await hashPassword(password),
            isActive: true,
          }, { transaction });
          await invitation.update({ acceptedAt: new Date() }, { transaction });
          const session = await issueSession(user, context, { transaction });
          await repository.appendAuditEvent({
            actorUserId: user.id,
            action: 'invitation.accepted',
            entityType: 'invitation',
            entityId: invitation.id,
            metadata: { userId: user.id },
            ...auditContext(context),
          }, { transaction });
          return { user: toPublicUser(user), ...session };
        });
      } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
          throw new ApiError(409, 'USER_EXISTS', 'A user with this email already exists.');
        }
        throw error;
      }
    },

    async listUsers(actor) {
      assertAdmin(actor);
      return (await repository.listUsers()).map(toPublicUser);
    },

    async listAuditEvents(actor) {
      assertAdmin(actor);
      return (await repository.listAuditEvents()).map(event => ({
        id: String(event.id),
        actorUserId: event.actorUserId,
        action: event.action,
        entityType: event.entityType,
        entityId: event.entityId,
        metadata: event.metadata,
        createdAt: event.createdAt,
      }));
    },

    async setUserActive(actor, userId, isActive, context = {}) {
      assertAdmin(actor);
      return repository.transaction(async transaction => {
        const user = await repository.findUserById(userId, { transaction, lock: transaction.LOCK?.UPDATE });
        if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'User was not found.');
        if (!isActive && user.role === ADMIN_ROLE && user.isActive) {
          await repository.lockActiveAdmins({ transaction, lock: transaction.LOCK?.UPDATE });
          const activeAdmins = await repository.countActiveAdmins({ transaction });
          if (activeAdmins <= 1) {
            throw new ApiError(409, 'LAST_ADMIN', 'The final active administrator cannot be deactivated.');
          }
        }
        if (user.isActive === isActive) return toPublicUser(user);

        await repository.updateUser(user, { isActive }, { transaction });
        if (!isActive) await repository.revokeSessionsForUser(user.id, new Date(), { transaction });
        await repository.appendAuditEvent({
          actorUserId: actor.id,
          action: isActive ? 'user.activated' : 'user.deactivated',
          entityType: 'user',
          entityId: user.id,
          metadata: {},
          ...auditContext(context),
        }, { transaction });
        return toPublicUser(user);
      });
    },
  };
}
