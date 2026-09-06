import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../app.js';
import { createIdentityRouter } from './identity.routes.js';

function createService() {
  return {
    async signIn(input) {
      assert.equal(input.email, 'admin@example.com');
      return {
        token: 'session-token',
        expiresAt: new Date(Date.now() + 60000),
        user: { id: 'user-id', email: input.email, displayName: 'Admin', role: 'platform-admin', isActive: true },
      };
    },
    async authenticate(token) {
      assert.equal(token, 'session-token');
      return { user: { id: 'user-id', email: 'admin@example.com', displayName: 'Admin', role: 'platform-admin', isActive: true } };
    },
    async signOut(token) { assert.equal(token, 'session-token'); },
    async createInvitation() { throw new Error('not used'); },
    async listUsers() { return []; },
    async listAuditEvents() { return []; },
    async setUserActive() { throw new Error('not used'); },
    async acceptInvitation() { throw new Error('not used'); },
  };
}

async function withIdentityServer(run) {
  const identityRouter = createIdentityRouter(createService(), { cookieName: 'tsg_session', isProduction: false });
  const app = createApp({ webOrigin: 'http://localhost:3000', checkDatabase: async () => {}, identityRouter });
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try { await run(`http://127.0.0.1:${server.address().port}`); }
  finally { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}

test('identity routes set an HttpOnly cookie and read it for session authentication', async () => {
  await withIdentityServer(async url => {
    const signIn = await fetch(`${url}/api/v1/auth/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:3000' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'a password' }),
    });
    assert.equal(signIn.status, 200);
    const cookie = signIn.headers.get('set-cookie');
    assert.match(cookie, /tsg_session=session-token/);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);

    const session = await fetch(`${url}/api/v1/auth/session`, { headers: { Cookie: 'tsg_session=session-token' } });
    assert.equal(session.status, 200);
    assert.equal((await session.json()).data.user.role, 'platform-admin');
  });
});

test('identity mutations reject a foreign browser origin', async () => {
  await withIdentityServer(async url => {
    const response = await fetch(`${url}/api/v1/auth/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://attacker.example' },
      body: JSON.stringify({ email: 'admin@example.com', password: 'a password' }),
    });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, 'INVALID_ORIGIN');
  });
});

test('identity routes return field-safe validation errors', async () => {
  await withIdentityServer(async url => {
    const response = await fetch(`${url}/api/v1/auth/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '' }),
    });
    const body = await response.json();
    assert.equal(response.status, 422);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(body.error.issues.map(issue => issue.path), ['email', 'password']);
  });
});
