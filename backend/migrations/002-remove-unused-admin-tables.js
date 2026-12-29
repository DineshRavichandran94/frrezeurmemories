async function dropIfExists(queryInterface, table) {
  try {
    await queryInterface.describeTable(table);
  } catch (error) {
    if (/doesn't exist|unknown table|er_no_such_table/i.test(error.message)) return;
    throw error;
  }
  await queryInterface.dropTable(table);
}

export async function up(queryInterface) {
  await queryInterface.bulkDelete('permissions', {
    key: ['users:manage', 'notifications:read', 'activity:read']
  });
  await dropIfExists(queryInterface, 'activities');
  await dropIfExists(queryInterface, 'notifications');
}

export async function down() {
}
