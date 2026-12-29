import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { Permission, Role, User } from '../src/models/index.js';

const permissionDescriptions = {
  'dashboard:read': 'View dashboard summary',
  'content:read': 'View website content and media',
  'content:manage': 'Create, edit, and remove website content',
  'bookings:read': 'View booking requests',
  'bookings:manage': 'Manage booking status and availability',
  'payments:read': 'View payment records',
  'payments:manage': 'Record booking payments',
  'enquiries:read': 'View customer enquiries',
  'enquiries:manage': 'Manage customer enquiries',
  'leads:read': 'View lead records',
  'leads:manage': 'Create, edit, assign, and convert leads',
  'followups:read': 'View follow-up reminders',
  'followups:manage': 'Complete and reschedule follow-ups',
  'orders:read': 'View order records',
  'orders:manage': 'Create and update orders',
  'production:manage': 'Update production stages and required items',
  'delivery:manage': 'Schedule and complete deliveries',
  'reports:read': 'Generate and export reports',
  'employees:read': 'View employee records',
  'employees:manage': 'Register, edit and manage employees'
};
const allPermissions = Object.keys(permissionDescriptions);
const permissionsByRole = {
  'Super Admin': allPermissions,
  Admin: allPermissions,
  Telecaller: ['dashboard:read', 'leads:read', 'leads:manage', 'followups:read', 'followups:manage'],
  'Digital Marketer': ['dashboard:read', 'content:read', 'content:manage'],
  'Business Executive': ['dashboard:read', 'orders:read', 'orders:manage', 'production:manage', 'delivery:manage'],
  Manager: allPermissions,
  'Production Staff': ['dashboard:read', 'orders:read', 'production:manage'],
  Designer: ['dashboard:read', 'orders:read', 'production:manage'],
  'Delivery Staff': ['dashboard:read', 'orders:read', 'delivery:manage'],
  Staff: ['dashboard:read', 'bookings:read', 'bookings:manage', 'enquiries:read', 'enquiries:manage']
};

export async function up() {
  for (const [key, description] of Object.entries(permissionDescriptions)) {
    await Permission.findOrCreate({ where: { key }, defaults: { description } });
  }
  const permissions = await Permission.findAll();
  for (const [name, keys] of Object.entries(permissionsByRole)) {
    const [role] = await Role.findOrCreate({
      where: { name }, defaults: { description: `${name} access for the casting business admin API` }
    });
    await role.setPermissions(permissions.filter((permission) => keys.includes(permission.key)));
  }

  if (!env.BOOTSTRAP_ADMIN_EMAIL || !env.BOOTSTRAP_ADMIN_PASSWORD) {
    const existingSuperAdmins = await User.count({
      include: [{ model: Role, as: 'roles', where: { name: 'Super Admin' }, through: { attributes: [] } }]
    });
    if (!existingSuperAdmins) throw new Error('Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD to create the initial Super Admin.');
    return;
  }

  let user = await User.findOne({ where: { email: env.BOOTSTRAP_ADMIN_EMAIL.toLowerCase() } });
  if (!user) {
    user = await User.create({
      name: env.BOOTSTRAP_ADMIN_NAME,
      email: env.BOOTSTRAP_ADMIN_EMAIL.toLowerCase(),
      passwordHash: await bcrypt.hash(env.BOOTSTRAP_ADMIN_PASSWORD, 12),
      isActive: true
    });
  } else {
    const existingRoles = await user.getRoles();
    if (existingRoles.length && !existingRoles.some((role) => role.name === 'Super Admin')) {
      throw new Error('Bootstrap email belongs to an existing non-Super-Admin account; refusing to grant administrator privileges.');
    }
  }
  const superAdmin = await Role.findOne({ where: { name: 'Super Admin' } });
  await user.addRole(superAdmin);
  console.info(`Ensured Super Admin account for ${user.email}; existing passwords are never overwritten.`);
}
