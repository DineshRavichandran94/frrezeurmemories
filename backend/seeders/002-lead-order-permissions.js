import { Permission, Role } from '../src/models/index.js';

const permissionDescriptions = {
  'leads:read': 'View lead records',
  'leads:manage': 'Create, edit, assign, and convert leads',
  'followups:read': 'View follow-up reminders',
  'followups:manage': 'Complete and reschedule follow-ups',
  'orders:read': 'View order records',
  'orders:manage': 'Create and update orders',
  'production:manage': 'Update production stages and required items',
  'delivery:manage': 'Schedule and complete deliveries',
  'reports:read': 'Generate and export reports'
};

const rolePermissions = {
  Manager: Object.keys(permissionDescriptions),
  Telecaller: ['leads:read', 'leads:manage', 'followups:read', 'followups:manage'],
  'Production Staff': ['orders:read', 'production:manage'],
  Designer: ['orders:read', 'production:manage'],
  'Delivery Staff': ['orders:read', 'delivery:manage']
};

export async function up() {
  for (const [key, description] of Object.entries(permissionDescriptions)) {
    await Permission.findOrCreate({ where: { key }, defaults: { description } });
  }
  const permissions = await Permission.findAll();
  for (const [name, keys] of Object.entries(rolePermissions)) {
    const [role] = await Role.findOrCreate({
      where: { name },
      defaults: { description: `${name} access for lead and order management` }
    });
    await role.setPermissions(permissions.filter((permission) => keys.includes(permission.key)));
  }
  const superAdmin = await Role.findOne({ where: { name: 'Super Admin' } });
  const admin = await Role.findOne({ where: { name: 'Admin' } });
  if (superAdmin) await superAdmin.setPermissions(permissions);
  if (admin) await admin.setPermissions(permissions);
}
