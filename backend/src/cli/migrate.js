import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DataTypes, QueryTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

try {
  await sequelize.authenticate();
  await sequelize.getQueryInterface().createTable('schema_migrations', {
    name: { type: DataTypes.STRING(190), primaryKey: true, allowNull: false },
    executed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  }).catch(async (error) => {
    if (!/already exists|ER_TABLE_EXISTS_ERROR/i.test(error.message)) throw error;
  });
  const directory = path.resolve(process.cwd(), 'migrations');
  const files = (await fs.readdir(directory)).filter((file) => file.endsWith('.js')).sort();
  const executed = new Set((await sequelize.query('SELECT name FROM schema_migrations', { type: QueryTypes.SELECT })).map((row) => row.name));
  for (const file of files) {
    if (executed.has(file)) continue;
    const migration = await import(pathToFileURL(path.join(directory, file)).href);
    await migration.up(sequelize.getQueryInterface(), DataTypes);
    await sequelize.query('INSERT INTO schema_migrations (name, executed_at) VALUES (:name, NOW())', { replacements: { name: file } });
    console.info(`Applied ${file}`);
  }
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
