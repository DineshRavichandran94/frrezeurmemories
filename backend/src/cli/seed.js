import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import { DataTypes, QueryTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

try {
  await sequelize.authenticate();
  await sequelize.getQueryInterface().createTable('seed_migrations', {
    name: { type: DataTypes.STRING(190), primaryKey: true, allowNull: false },
    executed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  }).catch((error) => {
    if (!/already exists|ER_TABLE_EXISTS_ERROR/i.test(error.message)) throw error;
  });
  const directory = path.resolve(process.cwd(), 'seeders');
  const files = (await fs.readdir(directory)).filter((file) => file.endsWith('.js')).sort();
  const executed = new Set((await sequelize.query('SELECT name FROM seed_migrations', { type: QueryTypes.SELECT })).map((row) => row.name));
  for (const file of files) {
    if (executed.has(file)) continue;
    const seeder = await import(pathToFileURL(path.join(directory, file)).href);
    await seeder.up();
    await sequelize.query('INSERT INTO seed_migrations (name, executed_at) VALUES (:name, NOW())', { replacements: { name: file } });
    console.info(`Applied seeder ${file}`);
  }
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
