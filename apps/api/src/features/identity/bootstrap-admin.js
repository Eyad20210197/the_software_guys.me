import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { readEnv } from '../../config/env.js';
import { createDatabase } from '../../infrastructure/database/connection.js';
import { initializeIdentityModels } from './identity.models.js';
import { hashPassword } from './password.js';

const inputSchema = z.object({
  FIRST_ADMIN_EMAIL: z.email().max(320).transform(value => value.trim().toLowerCase()),
  FIRST_ADMIN_DISPLAY_NAME: z.string().trim().min(1).max(120),
  FIRST_ADMIN_PASSWORD: z.string().min(12).max(200),
});

const config = readEnv();
const input = inputSchema.safeParse(process.env);
if (!input.success) {
  console.error('Invalid or missing first-administrator environment fields: ' +
    input.error.issues.map(issue => issue.path.join('.')).join(', '));
  process.exitCode = 1;
} else {
  const database = createDatabase(config);
  try {
    await database.authenticate();
    const { User, AuditEvent } = initializeIdentityModels(database);
    await database.transaction(async transaction => {
      if (await User.count({ where: { role: 'platform-admin' }, transaction }) > 0) {
        throw new Error('An administrator already exists; use the invitation workflow.');
      }
      const user = await User.create({
        id: randomUUID(),
        email: input.data.FIRST_ADMIN_EMAIL,
        displayName: input.data.FIRST_ADMIN_DISPLAY_NAME,
        passwordHash: await hashPassword(input.data.FIRST_ADMIN_PASSWORD),
        role: 'platform-admin',
        isActive: true,
      }, { transaction });
      await AuditEvent.create({
        actorUserId: user.id,
        action: 'user.bootstrapped',
        entityType: 'user',
        entityId: user.id,
        metadata: {},
        createdAt: new Date(),
      }, { transaction });
    });
    console.info('First administrator created. Remove FIRST_ADMIN_PASSWORD from the environment.');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await database.close();
  }
}
