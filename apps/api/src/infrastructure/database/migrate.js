import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Umzug, SequelizeStorage } from 'umzug';
import { readEnv } from '../../config/env.js';
import { createDatabase } from './connection.js';
const database = createDatabase(readEnv());
const migrationsPath = fileURLToPath(new URL('../../../migrations/*.js', import.meta.url)).split(path.sep).join('/');
const runner = new Umzug({
  migrations: { glob: migrationsPath }, context: database.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize: database }), logger: console,
});
try {
  await database.authenticate();
  if (process.argv[2] === 'down') await runner.down();
  else await runner.up();
}
finally { await database.close(); }
