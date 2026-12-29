export async function up(queryInterface, Sequelize) {
  const { BIGINT, INTEGER, STRING, BOOLEAN, DATE, DATEONLY, TEXT, DECIMAL, JSON: JSONType } = Sequelize;
  const id = { type: BIGINT.UNSIGNED, allowNull: false, autoIncrement: true, primaryKey: true };
  const ref = (model, onDelete = 'CASCADE') => ({ references: { model, key: 'id' }, onDelete, onUpdate: 'CASCADE' });
  const timestamps = { created_at: { type: DATE, allowNull: false }, updated_at: { type: DATE, allowNull: false } };
  const tables = [
    ['leads', {
      id,
      lead_id: { type: STRING(30), allowNull: false, unique: true },
      customer_name: { type: STRING(120), allowNull: false },
      mobile: { type: STRING(32), allowNull: false },
      alternate_mobile: { type: STRING(32), allowNull: true },
      whatsapp: { type: STRING(32), allowNull: true },
      email: { type: STRING(190), allowNull: true },
      address: { type: TEXT, allowNull: true },
      required_product: { type: STRING(250), allowNull: false },
      lead_source: { type: STRING(100), allowNull: false },
      assigned_to: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      status: { type: STRING(40), allowNull: false, defaultValue: 'New Lead' },
      next_follow_up_at: { type: DATE, allowNull: true },
      requirements: { type: TEXT, allowNull: true },
      remarks: { type: TEXT, allowNull: true },
      converted_order_id: { type: BIGINT.UNSIGNED, allowNull: true },
      created_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      updated_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      ...timestamps
    }],
    ['lead_calls', {
      id,
      lead_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('leads') },
      caller_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('users', 'RESTRICT') },
      call_status: { type: STRING(40), allowNull: false },
      remarks: { type: TEXT, allowNull: true },
      call_at: { type: DATE, allowNull: false },
      attempt_number: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      next_follow_up_at: { type: DATE, allowNull: true },
      created_at: { type: DATE, allowNull: false }
    }],
    ['lead_followups', {
      id,
      lead_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('leads') },
      assigned_to: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('users', 'RESTRICT') },
      follow_up_at: { type: DATE, allowNull: false },
      status: { type: STRING(30), allowNull: false, defaultValue: 'pending' },
      reminder_type: { type: STRING(30), allowNull: false, defaultValue: 'call' },
      notes: { type: TEXT, allowNull: true },
      completed_at: { type: DATE, allowNull: true },
      created_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      ...timestamps
    }],
    ['lead_activities', {
      id,
      lead_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('leads') },
      user_id: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      action: { type: STRING(80), allowNull: false },
      details: { type: JSONType, allowNull: false, defaultValue: {} },
      created_at: { type: DATE, allowNull: false }
    }],
    ['orders', {
      id,
      order_id: { type: STRING(30), allowNull: false, unique: true },
      lead_id: { type: BIGINT.UNSIGNED, allowNull: true, unique: true, ...ref('leads', 'SET NULL') },
      customer_name: { type: STRING(120), allowNull: false },
      mobile: { type: STRING(32), allowNull: false },
      alternate_mobile: { type: STRING(32), allowNull: true },
      whatsapp: { type: STRING(32), allowNull: true },
      email: { type: STRING(190), allowNull: true },
      address: { type: TEXT, allowNull: true },
      product_service: { type: STRING(250), allowNull: false },
      order_description: { type: TEXT, allowNull: true },
      order_amount: { type: DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      discount: { type: DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      final_amount: { type: DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      advance_payment: { type: DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      balance_amount: { type: DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      payment_method: { type: STRING(40), allowNull: true },
      impression_at: { type: DATE, allowNull: true },
      expected_delivery_at: { type: DATE, allowNull: true },
      special_requirements: { type: TEXT, allowNull: true },
      status: { type: STRING(30), allowNull: false, defaultValue: 'In Production' },
      current_stage: { type: STRING(40), allowNull: false, defaultValue: 'impression_appointment' },
      progress: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      created_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      updated_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      ...timestamps
    }],
    ['order_stages', {
      id,
      order_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('orders') },
      stage_key: { type: STRING(40), allowNull: false },
      status: { type: STRING(40), allowNull: false, defaultValue: 'Pending' },
      assigned_to: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      start_at: { type: DATE, allowNull: true },
      completion_at: { type: DATE, allowNull: true },
      is_applicable: { type: BOOLEAN, allowNull: false, defaultValue: true },
      data: { type: JSONType, allowNull: false, defaultValue: {} },
      remarks: { type: TEXT, allowNull: true },
      ...timestamps
    }],
    ['order_items', {
      id,
      order_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('orders') },
      item_name: { type: STRING(250), allowNull: false },
      required_quantity: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
      available_quantity: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      pending_quantity: { type: INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      expected_availability_at: { type: DATE, allowNull: true },
      status: { type: STRING(30), allowNull: false, defaultValue: 'Pending' },
      remarks: { type: TEXT, allowNull: true },
      ...timestamps
    }],
    ['order_payments', {
      id,
      order_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('orders') },
      amount: { type: DECIMAL(12, 2), allowNull: false },
      method: { type: STRING(40), allowNull: false },
      reference: { type: STRING(120), allowNull: true },
      status: { type: STRING(30), allowNull: false, defaultValue: 'recorded' },
      paid_at: { type: DATE, allowNull: false },
      notes: { type: TEXT, allowNull: true },
      recorded_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      ...timestamps
    }],
    ['order_deliveries', {
      id,
      order_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('orders') },
      scheduled_at: { type: DATE, allowNull: true },
      address: { type: TEXT, allowNull: true },
      method: { type: STRING(40), allowNull: true },
      assigned_to: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      tracking_number: { type: STRING(120), allowNull: true },
      status: { type: STRING(40), allowNull: false, defaultValue: 'Scheduled' },
      pending_balance: { type: DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      instructions: { type: TEXT, allowNull: true },
      actual_delivery_at: { type: DATE, allowNull: true },
      delivered_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      proof_url: { type: STRING(2048), allowNull: true },
      acknowledgement: { type: TEXT, allowNull: true },
      feedback: { type: TEXT, allowNull: true },
      remarks: { type: TEXT, allowNull: true },
      ...timestamps
    }],
    ['order_attachments', {
      id,
      order_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('orders') },
      stage_key: { type: STRING(40), allowNull: true },
      name: { type: STRING(250), allowNull: false },
      url: { type: STRING(2048), allowNull: false },
      mime_type: { type: STRING(100), allowNull: true },
      uploaded_by: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      created_at: { type: DATE, allowNull: false }
    }],
    ['order_activities', {
      id,
      order_id: { type: BIGINT.UNSIGNED, allowNull: false, ...ref('orders') },
      user_id: { type: BIGINT.UNSIGNED, allowNull: true, ...ref('users', 'SET NULL') },
      action: { type: STRING(80), allowNull: false },
      details: { type: JSONType, allowNull: false, defaultValue: {} },
      created_at: { type: DATE, allowNull: false }
    }]
  ];
  for (const [name, columns] of tables) await queryInterface.createTable(name, columns);
  const indexes = [
    ['leads', 'lead_mobile', ['mobile']],
    ['leads', 'lead_status_followup', ['status', 'next_follow_up_at']],
    ['lead_calls', 'lead_call_lead_at', ['lead_id', 'call_at']],
    ['lead_followups', 'lead_followup_due', ['assigned_to', 'status', 'follow_up_at']],
    ['orders', 'order_status_delivery', ['status', 'expected_delivery_at']],
    ['order_stages', 'order_stage_unique', ['order_id', 'stage_key'], true],
    ['order_items', 'order_item_status', ['order_id', 'status']],
    ['order_deliveries', 'order_delivery_status_date', ['status', 'scheduled_at']]
  ];
  for (const [table, name, fields, unique = false] of indexes) await queryInterface.addIndex(table, fields, { name, unique });
}

export async function down(queryInterface) {
  for (const table of ['order_activities', 'order_attachments', 'order_deliveries', 'order_payments', 'order_items', 'order_stages', 'orders', 'lead_activities', 'lead_followups', 'lead_calls', 'leads']) {
    await queryInterface.dropTable(table);
  }
}
