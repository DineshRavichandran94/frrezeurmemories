export async function up(queryInterface, Sequelize) {
  await queryInterface.sequelize.query(
    "UPDATE order_stages SET status = 'Pending' WHERE status = 'Assigned'"
  );
  await queryInterface.sequelize.query(
    "UPDATE order_stages SET status = 'Locked' WHERE stage_key = 'delivery_scheduling'"
  );
  await queryInterface.sequelize.query(
    "UPDATE orders SET status = 'In Production' WHERE status = 'In Production'"
  );
}

export async function down() {}
