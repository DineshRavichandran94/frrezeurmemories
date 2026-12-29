import app from './app.js';
import { env } from './config/env.js';
import { sequelize } from './config/database.js';

const server = app.listen(env.PORT, () => {
  console.info(`Casting API listening on port ${env.PORT}`);
});

const shutdown = async (signal) => {
  console.info(`${signal} received; shutting down`);
  server.close(async () => {
    await sequelize.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

export { server };
