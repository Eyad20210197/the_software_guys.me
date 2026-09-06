import test from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword } from './password.js';
import { createIdentityService } from './identity.service.js';

function record(values) {
  return {
    ...values,
    async update(changes) {
      Object.assign(this, changes);
      return this;
    },
  };
}

function createMemoryRepository(seedUsers = []) {
  const state = {
    users: seedUsers.map(record),
    invitations: [],
    sessions: [],
    auditEvents: [],
  };
  const transaction = { LOCK: { UPDATE: 'UPDATE' } };
  return {
    state,
    async transaction(callback) { return callback(transaction); },
    async findUserByEmail(email) { return state.users.find(user => user.email === email) || null; },
    async findUserById(id) { return state.users.find(user => user.id === id) || null; },
    async listUsers() { return state.users; },
    async createUser(values) { const user = record(values); state.users.push(user); return user; },
    async countActiveAdmins() {
      return state.users.filter(user => user.role === 'platform-admin' && user.isActive).length;
    },
    async lockActiveAdmins() { return state.users.filter(user => user.role === 'platform-admin' && user.isActive); },
    async updateUser(user, values) { return user.update(values); },
    async createInvitation(values) {
      const invitation = record(values);
      state.invitations.push(invitation);
      return invitation;
    },
    async findInvitationByTokenHash(tokenHash) {
      return state.invitations.find(invitation => invitation.tokenHash === tokenHash) || null;
    },
    async createSession(values) {
      const session = record(values);
      state.sessions.push(session);
      return session;
    },
    async findSessionWithUser(tokenHash) {
      const session = state.sessions.find(item =>
        item.tokenHash === tokenHash && !item.revokedAt && item.expiresAt > new Date());
      if (!session) return null;
      const user = state.users.find(item => item.id === session.userId && item.isActive);
      if (!user) return null;
      return { ...session, user };
    },
    async findSessionByTokenHash(tokenHash) {
      return state.sessions.find(session => session.tokenHash === tokenHash) || null;
    },
    async revokeSessionsForUser(userId, now) {
      for (const session of state.sessions) if (session.userId === userId && !session.revokedAt) session.revokedAt = now;
    },
    async appendAuditEvent(values) { state.auditEvents.push(values); },
    async listAuditEvents() { return state.auditEvents.toReversed(); },
  };
}

async function user(overrides = {}) {
  return record({
    id: '10000000-0000-4000-8000-000000000001',
    email: 'admin@example.com',
    displayName: 'Admin',
    passwordHash: await hashPassword('correct horse battery staple'),
    role: 'platform-admin',
    isActive: true,
    ...overrides,
  });
}

test('sign-in issues an authenticatable session and sign-out revokes it', async () => {
  const repository = createMemoryRepository([await user()]);
  const service = createIdentityService(repository);
  const signedIn = await service.signIn({
    email: 'ADMIN@example.com',
    password: 'correct horse battery staple',
  });
  assert.equal((await service.authenticate(signedIn.token)).user.email, 'admin@example.com');
  assert.equal(repository.state.auditEvents[0].action, 'session.signed-in');

  await service.signOut(signedIn.token, signedIn.user);
  await assert.rejects(() => service.authenticate(signedIn.token), error => error.code === 'UNAUTHENTICATED');
});

test('sign-in returns the same safe error for unknown, incorrect, and inactive accounts', async () => {
  const inactive = await user({ isActive: false });
  const service = createIdentityService(createMemoryRepository([inactive]));
  for (const credentials of [
    { email: 'missing@example.com', password: 'anything' },
    { email: inactive.email, password: 'incorrect' },
    { email: inactive.email, password: 'correct horse battery staple' },
  ]) {
    await assert.rejects(() => service.signIn(credentials), error => error.code === 'INVALID_CREDENTIALS');
  }
});

test('only an administrator can invite and an invitation can be accepted once', async () => {
  const admin = await user();
  const repository = createMemoryRepository([admin]);
  const service = createIdentityService(repository);
  await assert.rejects(() => service.createInvitation({ ...admin, role: 'sales-manager' }, {
    email: 'person@example.com', displayName: 'Person', role: 'sales-employee',
  }), error => error.code === 'FORBIDDEN');

  const created = await service.createInvitation(admin, {
    email: 'PERSON@example.com', displayName: 'Person', role: 'sales-employee',
  });
  const accepted = await service.acceptInvitation(created.token, 'a secure password phrase');
  assert.equal(accepted.user.email, 'person@example.com');
  assert.equal(accepted.user.role, 'sales-employee');
  await assert.rejects(
    () => service.acceptInvitation(created.token, 'a secure password phrase'),
    error => error.code === 'INVITATION_INVALID',
  );
});

test('deactivation revokes sessions and protects the final administrator', async () => {
  const admin = await user();
  const employee = await user({
    id: '10000000-0000-4000-8000-000000000002',
    email: 'employee@example.com',
    role: 'sales-employee',
  });
  const repository = createMemoryRepository([admin, employee]);
  const service = createIdentityService(repository);
  const employeeSession = await service.signIn({ email: employee.email, password: 'correct horse battery staple' });
  await service.setUserActive(admin, employee.id, false);
  await assert.rejects(() => service.authenticate(employeeSession.token), error => error.code === 'UNAUTHENTICATED');
  await assert.rejects(() => service.setUserActive(admin, admin.id, false), error => error.code === 'LAST_ADMIN');
});

test('identity administration permissions deny every non-admin role', async () => {
  const admin = await user();
  const repository = createMemoryRepository([admin]);
  const service = createIdentityService(repository);
  assert.equal((await service.listUsers(admin)).length, 1);
  assert.deepEqual(await service.listAuditEvents(admin), []);

  for (const role of ['marketing-manager', 'sales-manager', 'sales-employee']) {
    const actor = { ...admin, id: `${role}-id`, role };
    await assert.rejects(() => service.listUsers(actor), error => error.code === 'FORBIDDEN');
    await assert.rejects(() => service.listAuditEvents(actor), error => error.code === 'FORBIDDEN');
    await assert.rejects(
      () => service.setUserActive(actor, admin.id, false),
      error => error.code === 'FORBIDDEN',
    );
  }
});
