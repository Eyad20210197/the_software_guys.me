import { readEnv } from './config/env.js';
import { createDatabase } from './infrastructure/database/connection.js';
import { createApp } from './app.js';
import { initializeIdentityModels } from './features/identity/identity.models.js';
import { createIdentityRepository } from './features/identity/identity.repository.js';
import { createIdentityService } from './features/identity/identity.service.js';
import { createIdentityRouter } from './features/identity/identity.routes.js';
const config = readEnv();
const database = createDatabase(config);
try { await database.authenticate(); }
catch { console.error('Database connection failed. Check availability and configuration.'); await database.close(); process.exit(1); }
const models = initializeIdentityModels(database);
const identityRepository = createIdentityRepository(database, models);
const identityService = createIdentityService(identityRepository, {
  sessionTtlHours: config.SESSION_TTL_HOURS,
  invitationTtlHours: config.INVITATION_TTL_HOURS,
});
const identityRouter = createIdentityRouter(identityService, {
  cookieName: config.SESSION_COOKIE_NAME,
  isProduction: config.NODE_ENV === 'production',
});
const app = createApp({
  webOrigin: config.WEB_ORIGIN,
  checkDatabase: () => database.authenticate(),
  identityRouter,
});
const server = app.listen(config.PORT, '0.0.0.0', () => console.info('API listening on port ' + config.PORT));
let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  server.close(async () => { await database.close(); clearTimeout(timeout); process.exit(0); });
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
