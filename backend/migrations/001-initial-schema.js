export async function up(queryInterface, Sequelize) {
  const { INTEGER, BIGINT, STRING, BOOLEAN, DATE, DATEONLY, TEXT, DECIMAL, JSON: JSONType } = Sequelize;
  const id = { type: BIGINT.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true };
  const ref = (model, onDelete = 'CASCADE') => ({ references: { model, key: 'id' }, onDelete, onUpdate: 'CASCADE' });
  const timestamps = { created_at: { type: DATE, allowNull: false }, updated_at: { type: DATE, allowNull: false } };
  const tables = [
    ['roles', { id: { ...id, type: INTEGER.UNSIGNED }, name: { type: STRING(40), allowNull: false, unique: true }, description: { type: STRING(255), allowNull: false, defaultValue: '' }, ...timestamps }],
    ['permissions', { id: { ...id, type: INTEGER.UNSIGNED }, key: { type: STRING(100), allowNull: false, unique: true }, description: { type: STRING(255), allowNull: false, defaultValue: '' }, ...timestamps }],
    ['role_permissions', { role_id: { type: INTEGER.UNSIGNED, allowNull: false, primaryKey: true, ...ref('roles') }, permission_id: { type: INTEGER.UNSIGNED, allowNull: false, primaryKey: true, ...ref('permissions') } }],
    ['users', { id, name: { type: STRING(120), allowNull: false }, email: { type: STRING(190), allowNull: false, unique: true }, password_hash: { type: STRING(255), allowNull: false }, is_active: { type: BOOLEAN, allowNull: false, defaultValue: true }, last_login_at: { type: DATE, allowNull: true }, ...timestamps }],
    ['user_roles', { user_id: { type: BIGINT.UNSIGNED, allowNull: false, primaryKey: true, ...ref('users') }, role_id: { type: INTEGER.UNSIGNED, allowNull: false, primaryKey: true, ...ref('roles') } }],
    ['refresh_tokens', { id, user_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('users') }, token_hash: { type: STRING(64), allowNull: false, unique: true }, expires_at: { type: DATE, allowNull: false }, revoked_at: { type: DATE, allowNull: true }, ...timestamps }],
    ['content_records', { id, resource: { type: STRING(40), allowNull: false }, slug: { type: STRING(190), allowNull: true }, title: { type: STRING(250), allowNull: false }, status: { type: STRING(30), allowNull: false, defaultValue: 'draft' }, data: { type: JSONType, allowNull: false }, created_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') }, updated_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') }, ...timestamps }],
    ['booking_slots', { id, service_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('content_records', 'RESTRICT') }, booking_date: { type: DATEONLY, allowNull: false }, start_time: { type: STRING(5), allowNull: false }, capacity: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 }, reserved: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }, ...timestamps }],
    ['bookings', { id, reference: { type: STRING(24), allowNull: false, unique: true }, service_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('content_records', 'RESTRICT') }, slot_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('booking_slots', 'RESTRICT') }, customer_name: { type: STRING(120), allowNull: false }, customer_email: { type: STRING(190), allowNull: false }, customer_phone: { type: STRING(32), allowNull: false }, booking_date: { type: DATEONLY, allowNull: false }, start_time: { type: STRING(5), allowNull: false }, notes: { type: TEXT, allowNull: true }, status: { type: STRING(30), allowNull: false, defaultValue: 'pending' }, idempotency_key: { type: STRING(100), allowNull: true, unique: true }, created_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') }, ...timestamps }],
    ['booking_events', { id, booking_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('bookings') }, from_status: { type: STRING(30), allowNull: true }, to_status: { type: STRING(30), allowNull: false }, note: { type: STRING(500), allowNull: true }, changed_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') }, created_at: { type: DATE, allowNull: false } }],
    ['payments', { id, booking_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('bookings') }, amount: { type: DECIMAL(12, 2), allowNull: false }, currency: { type: STRING(3), allowNull: false, defaultValue: 'INR' }, method: { type: STRING(40), allowNull: false }, reference: { type: STRING(120), allowNull: true, unique: true }, status: { type: STRING(30), allowNull: false, defaultValue: 'recorded' }, paid_at: { type: DATE, allowNull: false }, notes: { type: STRING(500), allowNull: true }, recorded_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') }, ...timestamps }],
    ['enquiries', { id, name: { type: STRING(120), allowNull: false }, email: { type: STRING(190), allowNull: false }, phone: { type: STRING(32), allowNull: true }, subject: { type: STRING(250), allowNull: false }, message: { type: TEXT, allowNull: false }, status: { type: STRING(30), allowNull: false, defaultValue: 'new' }, source: { type: STRING(40), allowNull: false, defaultValue: 'website' }, assigned_to: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') }, ...timestamps }]
  ];
  for (const [name, columns] of tables) await queryInterface.createTable(name, columns);
  const indexes = [
    ['content_records', 'content_resource_slug_unique', ['resource', 'slug'], true],
    ['content_records', 'content_resource_status', ['resource', 'status']],
    ['booking_slots', 'slot_service_date_time_unique', ['service_id', 'booking_date', 'start_time'], true],
    ['bookings', 'booking_date_status', ['booking_date', 'status']],
    ['bookings', 'booking_customer_service_date', ['customer_email', 'service_id', 'booking_date']],
    ['enquiries', 'enquiry_status_created', ['status', 'created_at']]
  ];
  for (const [table, name, fields, unique = false] of indexes) await queryInterface.addIndex(table, fields, { name, unique });
}

export async function down(queryInterface) {
  for (const table of ['enquiries', 'payments', 'booking_events', 'bookings', 'booking_slots', 'content_records', 'refresh_tokens', 'user_roles', 'users', 'role_permissions', 'permissions', 'roles']) {
    await queryInterface.dropTable(table);
  }
}
