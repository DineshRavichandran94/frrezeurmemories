import { Sequelize } from 'sequelize';
import { env } from './env.js';

export const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
  host: env.DB_HOST,
  port: env.DB_PORT,
  dialect: 'mysql',
  logging: env.NODE_ENV === 'development' ? (sql) => console.debug(sql) : false,
  pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
  define: { underscored: true, freezeTableName: true, timestamps: true },
  retry: { max: 2 }
});
