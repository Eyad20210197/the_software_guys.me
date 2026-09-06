import { Sequelize } from 'sequelize';
export function createDatabase(config) {
  return new Sequelize(config.DATABASE_URL, {
    dialect: 'postgres', logging: false,
    pool: { max: config.DB_POOL_MAX, min: 0, acquire: 10000, idle: 10000 },
    define: { underscored: true },
  });
}
