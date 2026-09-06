import test from 'node:test';
import assert from 'node:assert/strict';
import { Sequelize } from 'sequelize';
import { initializeIdentityModels } from './identity.models.js';

test('audit events receive a model-level creation timestamp before validation', async () => {
  const database = new Sequelize('postgres://test:test@localhost:5432/test', { logging: false });
  try {
    const { AuditEvent } = initializeIdentityModels(database);
    const event = AuditEvent.build({
      action: 'test.action',
      entityType: 'test',
      entityId: 'test-id',
      metadata: {},
    });
    await event.validate();
    assert.ok(event.createdAt instanceof Date);
  } finally {
    await database.close();
  }
});
