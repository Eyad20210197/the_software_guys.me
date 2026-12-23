import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from './app.js';
import { readEnv } from './config/env.js';
async function withServer(checkDatabase, run, options = {}) {
  const server = createApp({ webOrigin: 'http://localhost:3000', checkDatabase, ...options }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try { await run('http://127.0.0.1:' + server.address().port); }
  finally { await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}
test('health, readiness and unknown endpoints', async () => {
  await withServer(async () => {}, async url => {
    assert.equal((await fetch(url + '/api/v1/health')).status, 200);
    assert.equal((await fetch(url + '/api/v1/ready')).status, 200);
    assert.equal((await fetch(url + '/missing')).status, 404);
  });
});
test('database outage keeps liveness and hides database details', async () => {
  await withServer(async () => { throw new Error('private connection'); }, async url => {
    const response = await fetch(url + '/api/v1/ready');
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { status: 'unavailable' });
    assert.equal((await fetch(url + '/api/v1/health')).status, 200);
  });
});
test('malformed JSON is a safe client error', async () => {
  await withServer(async () => {}, async url => {
    const response = await fetch(url + '/missing', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'INVALID_REQUEST');
  });
});
test('invalid configuration does not leak secrets', () => {
  assert.throws(() => readEnv({ DATABASE_URL: 'secret' }), error => {
    assert.match(error.message, /DATABASE_URL/);
    assert.ok(!error.message.includes('secret'));
    return true;
  });
  assert.throws(() => readEnv({
    WEB_ORIGIN: 'https://thesoftwareguys.tech',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    INQUIRY_HASH_SECRET: 'a'.repeat(32),
    VAPID_PUBLIC_KEY: 'invalid-key',
    VAPID_PRIVATE_KEY: 'top-secret-vapid-value',
    VAPID_SUBJECT: 'http://localhost:3000',
  }), error => {
    assert.match(error.message, /VAPID_PUBLIC_KEY/);
    assert.match(error.message, /VAPID_PRIVATE_KEY/);
    assert.match(error.message, /VAPID_SUBJECT/);
    assert.ok(!error.message.includes('top-secret-vapid-value'));
    return true;
  });
});
test('public project media permits cross-origin embedding by the web app', async () => {
  await withServer(async () => {}, async url => {
    const response = await fetch(url + '/media/projects/missing.png');
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'cross-origin');
  }, { uploadsDirectory: 'apps/api/nonexistent-media-test' });
});
test('production request logs are structured and omit queries and request data', async () => {
  const entries = [];
  const logger = { info: value => entries.push(JSON.parse(value)), error() {} };
  await withServer(async () => {}, async url => {
    const response = await fetch(url + '/api/v1/health?token=private');
    assert.ok(response.headers.get('x-request-id'));
  }, { requestLogging: true, logger });
  assert.equal(entries[0].path, '/api/v1/health');
  assert.equal(JSON.stringify(entries).includes('private'), false);
});
