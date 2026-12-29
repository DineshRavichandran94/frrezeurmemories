import { sequelize } from '../config/database.js';
import { up } from '../../seeders/002-website-content.js';

try {
  await sequelize.authenticate();
  await up();
} catch (error) {
  console.error('Website content seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
