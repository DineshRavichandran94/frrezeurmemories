export async function up(queryInterface, Sequelize) {
  const { BIGINT, STRING, INTEGER, TEXT, DATE, DATEONLY, DECIMAL, JSON: JSONType, BOOLEAN } = Sequelize;
  const id = { type: BIGINT.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true };
  const timestamps = { created_at: { type: DATE, allowNull: false }, updated_at: { type: DATE, allowNull: false } };
  const ref = (model, onDelete = 'CASCADE') => ({ references: { model, key: 'id' }, onDelete, onUpdate: 'CASCADE' });
  await queryInterface.createTable('employee_profiles', {
    id,
    user_id: { type: BIGINT.UNSIGNED, allowNull: false, unique: true, ...ref('users') },
    employee_id: { type: STRING(30), allowNull: false, unique: true },
    name: { type: STRING(120), allowNull: false },
    email: { type: STRING(190), allowNull: false, unique: true },
    mobile: { type: STRING(32), allowNull: false },
    date_of_birth: { type: DATEONLY, allowNull: true },
    gender: { type: STRING(20), allowNull: true },
    address: { type: TEXT, allowNull: true },
    date_of_joining: { type: DATEONLY, allowNull: false },
    department: { type: STRING(80), allowNull: false },
    designation: { type: STRING(80), allowNull: false },
    reporting_manager_id: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
    employment_status: { type: STRING(20), allowNull: false, defaultValue: 'Active' },
    profile_photo_url: { type: STRING(2048), allowNull: true },
    documents: { type: JSONType, allowNull: false, defaultValue: {} },
    ...timestamps
  });
  await queryInterface.createTable('attendance', {
    id,
    employee_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('users') },
    attendance_date: { type: DATEONLY, allowNull: false },
    punch_in_at: { type: DATE, allowNull: true },
    punch_out_at: { type: DATE, allowNull: true },
    working_minutes: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
    status: { type: STRING(30), allowNull: false, defaultValue: 'Present' },
    ...timestamps
  });
  await queryInterface.createTable('leave_requests', {
    id,
    employee_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('users') },
    leave_type: { type: STRING(40), allowNull: false },
    from_date: { type: DATEONLY, allowNull: false },
    to_date: { type: DATEONLY, allowNull: false },
    duration: { type: STRING(20), allowNull: false, defaultValue: 'Full Day' },
    total_days: { type: DECIMAL(4, 1), allowNull: false },
    reason: { type: TEXT, allowNull: false },
    document_url: { type: STRING(2048), allowNull: true },
    status: { type: STRING(20), allowNull: false, defaultValue: 'Pending' },
    reviewed_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
    reviewed_at: { type: DATE, allowNull: true },
    review_remarks: { type: TEXT, allowNull: true },
    ...timestamps
  });
  await queryInterface.addIndex('attendance', ['employee_id', 'attendance_date'], { unique: true, name: 'attendance_employee_date_unique' });
}

export async function down(queryInterface) {
  await queryInterface.dropTable('leave_requests');
  await queryInterface.dropTable('attendance');
  await queryInterface.dropTable('employee_profiles');
}
