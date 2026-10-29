import { Sequelize } from 'sequelize';

export function createDatabase(config) {
  const needsSsl =
    config.DATABASE_URL.includes('supabase.co') ||
    process.env.DB_SSL === 'true' ||
    (config.NODE_ENV === 'production' &&
      !config.DATABASE_URL.includes('localhost') &&
      !config.DATABASE_URL.includes('127.0.0.1') &&
      !config.DATABASE_URL.includes('postgres:5432'));

  return new Sequelize(config.DATABASE_URL, {
    dialect: 'postgres',
    logging: false,
    pool: { max: config.DB_POOL_MAX, min: 0, acquire: 10000, idle: 10000 },
    define: { underscored: true },
    dialectOptions: needsSsl
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        }
      : {},
  });
}
