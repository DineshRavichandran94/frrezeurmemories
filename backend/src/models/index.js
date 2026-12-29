import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

function parseJsonColumn(value) {
  return typeof value === 'string' ? JSON.parse(value) : value;
}

export const Role = sequelize.define('Role', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(40), allowNull: false, unique: true },
  description: { type: DataTypes.STRING(255), allowNull: false, defaultValue: '' }
}, { tableName: 'roles' });

export const Permission = sequelize.define('Permission', {
  id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  key: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  description: { type: DataTypes.STRING(255), allowNull: false, defaultValue: '' }
}, { tableName: 'permissions' });

export const RolePermission = sequelize.define('RolePermission', {
  roleId: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, field: 'role_id' },
  permissionId: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, field: 'permission_id' }
}, { tableName: 'role_permissions', timestamps: false });

export const UserRole = sequelize.define('UserRole', {
  userId: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, field: 'user_id' },
  roleId: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, field: 'role_id' }
}, { tableName: 'user_roles', timestamps: false });

export const User = sequelize.define('User', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(190), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: 'password_hash' },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_active' },
  lastLoginAt: { type: DataTypes.DATE, allowNull: true, field: 'last_login_at' }
}, { tableName: 'users', defaultScope: { attributes: { exclude: ['passwordHash'] } }, scopes: { withPassword: { attributes: {} } } });

export const RefreshToken = sequelize.define('RefreshToken', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'user_id' },
  tokenHash: { type: DataTypes.STRING(64), allowNull: false, unique: true, field: 'token_hash' },
  expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
  revokedAt: { type: DataTypes.DATE, allowNull: true, field: 'revoked_at' }
}, { tableName: 'refresh_tokens' });

export const EmployeeProfile = sequelize.define('EmployeeProfile', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, unique: true, field: 'user_id' },
  employeeId: { type: DataTypes.STRING(30), allowNull: false, unique: true, field: 'employee_id' },
  name: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(190), allowNull: false, unique: true },
  mobile: { type: DataTypes.STRING(32), allowNull: false },
  dateOfBirth: { type: DataTypes.DATEONLY, allowNull: true, field: 'date_of_birth' },
  gender: { type: DataTypes.STRING(20), allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: true },
  dateOfJoining: { type: DataTypes.DATEONLY, allowNull: false, field: 'date_of_joining' },
  department: { type: DataTypes.STRING(80), allowNull: false },
  designation: { type: DataTypes.STRING(80), allowNull: false },
  reportingManagerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'reporting_manager_id' },
  employmentStatus: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Active', field: 'employment_status' },
  profilePhotoUrl: { type: DataTypes.STRING(2048), allowNull: true, field: 'profile_photo_url' },
  documents: { type: DataTypes.JSON, allowNull: false, defaultValue: {} }
}, { tableName: 'employee_profiles' });

export const Attendance = sequelize.define('Attendance', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  employeeId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'employee_id' },
  attendanceDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'attendance_date' },
  punchInAt: { type: DataTypes.DATE, allowNull: true, field: 'punch_in_at' },
  punchOutAt: { type: DataTypes.DATE, allowNull: true, field: 'punch_out_at' },
  workingMinutes: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0, field: 'working_minutes' },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Present' }
}, { tableName: 'attendance', indexes: [{ unique: true, fields: ['employee_id', 'attendance_date'] }] });

export const LeaveRequest = sequelize.define('LeaveRequest', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  employeeId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'employee_id' },
  leaveType: { type: DataTypes.STRING(40), allowNull: false, field: 'leave_type' },
  fromDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'from_date' },
  toDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'to_date' },
  duration: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Full Day' },
  totalDays: { type: DataTypes.DECIMAL(4, 1), allowNull: false, field: 'total_days' },
  reason: { type: DataTypes.TEXT, allowNull: false },
  documentUrl: { type: DataTypes.STRING(2048), allowNull: true, field: 'document_url' },
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'Pending' },
  reviewedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'reviewed_by' },
  reviewedAt: { type: DataTypes.DATE, allowNull: true, field: 'reviewed_at' },
  reviewRemarks: { type: DataTypes.TEXT, allowNull: true, field: 'review_remarks' }
}, { tableName: 'leave_requests' });

export const ContentRecord = sequelize.define('ContentRecord', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  resource: { type: DataTypes.STRING(40), allowNull: false },
  slug: { type: DataTypes.STRING(190), allowNull: true },
  title: { type: DataTypes.STRING(250), allowNull: false },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'draft' },
  data: {
    type: DataTypes.JSON,
    allowNull: false,
    defaultValue: {},
    get() { return parseJsonColumn(this.getDataValue('data')); }
  },
  createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'created_by' },
  updatedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'updated_by' }
}, { tableName: 'content_records', indexes: [{ unique: true, fields: ['resource', 'slug'] }, { fields: ['resource', 'status'] }] });

export const BookingSlot = sequelize.define('BookingSlot', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  serviceId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'service_id' },
  bookingDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'booking_date' },
  startTime: { type: DataTypes.STRING(5), allowNull: false, field: 'start_time' },
  capacity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1 },
  reserved: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 }
}, { tableName: 'booking_slots', indexes: [{ unique: true, fields: ['service_id', 'booking_date', 'start_time'] }] });

export const Booking = sequelize.define('Booking', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  reference: { type: DataTypes.STRING(24), allowNull: false, unique: true },
  serviceId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'service_id' },
  slotId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'slot_id' },
  customerName: { type: DataTypes.STRING(120), allowNull: false, field: 'customer_name' },
  customerEmail: { type: DataTypes.STRING(190), allowNull: false, field: 'customer_email' },
  customerPhone: { type: DataTypes.STRING(32), allowNull: false, field: 'customer_phone' },
  bookingDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'booking_date' },
  startTime: { type: DataTypes.STRING(5), allowNull: false, field: 'start_time' },
  notes: { type: DataTypes.TEXT, allowNull: true },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'pending' },
  idempotencyKey: { type: DataTypes.STRING(100), allowNull: true, unique: true, field: 'idempotency_key' },
  createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'created_by' }
}, { tableName: 'bookings', indexes: [{ fields: ['booking_date', 'status'] }, { fields: ['customer_email', 'service_id', 'booking_date'] }] });

export const BookingEvent = sequelize.define('BookingEvent', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  bookingId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'booking_id' },
  fromStatus: { type: DataTypes.STRING(30), allowNull: true, field: 'from_status' },
  toStatus: { type: DataTypes.STRING(30), allowNull: false, field: 'to_status' },
  note: { type: DataTypes.STRING(500), allowNull: true },
  changedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'changed_by' }
}, { tableName: 'booking_events', updatedAt: false });

export const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  bookingId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'booking_id' },
  amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'INR' },
  method: { type: DataTypes.STRING(40), allowNull: false },
  reference: { type: DataTypes.STRING(120), allowNull: true, unique: true },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'recorded' },
  paidAt: { type: DataTypes.DATE, allowNull: false, field: 'paid_at' },
  notes: { type: DataTypes.STRING(500), allowNull: true },
  recordedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'recorded_by' }
}, { tableName: 'payments' });

export const Enquiry = sequelize.define('Enquiry', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(120), allowNull: false },
  email: { type: DataTypes.STRING(190), allowNull: false },
  phone: { type: DataTypes.STRING(32), allowNull: true },
  subject: { type: DataTypes.STRING(250), allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'new' },
  source: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'website' },
  assignedTo: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'assigned_to' }
}, { tableName: 'enquiries', indexes: [{ fields: ['status', 'created_at'] }] });

export const Lead = sequelize.define('Lead', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  leadId: { type: DataTypes.STRING(30), allowNull: false, unique: true, field: 'lead_id' },
  customerName: { type: DataTypes.STRING(120), allowNull: false, field: 'customer_name' },
  mobile: { type: DataTypes.STRING(32), allowNull: false },
  alternateMobile: { type: DataTypes.STRING(32), allowNull: true, field: 'alternate_mobile' },
  whatsapp: { type: DataTypes.STRING(32), allowNull: true },
  email: { type: DataTypes.STRING(190), allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: true },
  requiredProduct: { type: DataTypes.STRING(250), allowNull: false, field: 'required_product' },
  leadSource: { type: DataTypes.STRING(100), allowNull: false, field: 'lead_source' },
  assignedTo: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'assigned_to' },
  status: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'New Lead' },
  nextFollowUpAt: { type: DataTypes.DATE, allowNull: true, field: 'next_follow_up_at' },
  requirements: { type: DataTypes.TEXT, allowNull: true },
  remarks: { type: DataTypes.TEXT, allowNull: true },
  convertedOrderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'converted_order_id' },
  createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'created_by' },
  updatedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'updated_by' }
}, { tableName: 'leads', indexes: [{ fields: ['mobile'] }, { fields: ['status', 'next_follow_up_at'] }] });

export const LeadCall = sequelize.define('LeadCall', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  leadId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'lead_id' },
  callerId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'caller_id' },
  callStatus: { type: DataTypes.STRING(40), allowNull: false, field: 'call_status' },
  remarks: { type: DataTypes.TEXT, allowNull: true },
  callAt: { type: DataTypes.DATE, allowNull: false, field: 'call_at' },
  attemptNumber: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1, field: 'attempt_number' },
  nextFollowUpAt: { type: DataTypes.DATE, allowNull: true, field: 'next_follow_up_at' }
}, { tableName: 'lead_calls', updatedAt: false });

export const LeadFollowup = sequelize.define('LeadFollowup', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  leadId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'lead_id' },
  assignedTo: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'assigned_to' },
  followUpAt: { type: DataTypes.DATE, allowNull: false, field: 'follow_up_at' },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'pending' },
  reminderType: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'call', field: 'reminder_type' },
  notes: { type: DataTypes.TEXT, allowNull: true },
  completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' },
  createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'created_by' }
}, { tableName: 'lead_followups' });

export const LeadActivity = sequelize.define('LeadActivity', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  leadId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'lead_id' },
  userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'user_id' },
  action: { type: DataTypes.STRING(80), allowNull: false },
  details: {
    type: DataTypes.JSON, allowNull: false, defaultValue: {},
    get() { return parseJsonColumn(this.getDataValue('details')); }
  }
}, { tableName: 'lead_activities', updatedAt: false });

export const Order = sequelize.define('Order', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.STRING(30), allowNull: false, unique: true, field: 'order_id' },
  leadId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, unique: true, field: 'lead_id' },
  customerName: { type: DataTypes.STRING(120), allowNull: false, field: 'customer_name' },
  mobile: { type: DataTypes.STRING(32), allowNull: false },
  alternateMobile: { type: DataTypes.STRING(32), allowNull: true, field: 'alternate_mobile' },
  whatsapp: { type: DataTypes.STRING(32), allowNull: true },
  email: { type: DataTypes.STRING(190), allowNull: true },
  address: { type: DataTypes.TEXT, allowNull: true },
  productService: { type: DataTypes.STRING(250), allowNull: false, field: 'product_service' },
  orderDescription: { type: DataTypes.TEXT, allowNull: true, field: 'order_description' },
  orderAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: 'order_amount' },
  discount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
  finalAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: 'final_amount' },
  advancePayment: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: 'advance_payment' },
  balanceAmount: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: 'balance_amount' },
  paymentMethod: { type: DataTypes.STRING(40), allowNull: true, field: 'payment_method' },
  impressionAt: { type: DataTypes.DATE, allowNull: true, field: 'impression_at' },
  expectedDeliveryAt: { type: DataTypes.DATE, allowNull: true, field: 'expected_delivery_at' },
  specialRequirements: { type: DataTypes.TEXT, allowNull: true, field: 'special_requirements' },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'In Production' },
  currentStage: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'impression_appointment', field: 'current_stage' },
  progress: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
  createdBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'created_by' },
  updatedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'updated_by' }
}, { tableName: 'orders', indexes: [{ fields: ['status', 'expected_delivery_at'] }] });

export const OrderStage = sequelize.define('OrderStage', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'order_id' },
  stageKey: { type: DataTypes.STRING(40), allowNull: false, field: 'stage_key' },
  status: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Pending' },
  assignedTo: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'assigned_to' },
  startAt: { type: DataTypes.DATE, allowNull: true, field: 'start_at' },
  completionAt: { type: DataTypes.DATE, allowNull: true, field: 'completion_at' },
  isApplicable: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true, field: 'is_applicable' },
  data: {
    type: DataTypes.JSON, allowNull: false, defaultValue: {},
    get() { return parseJsonColumn(this.getDataValue('data')); }
  },
  remarks: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'order_stages', indexes: [{ unique: true, fields: ['order_id', 'stage_key'] }] });

export const OrderItem = sequelize.define('OrderItem', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'order_id' },
  itemName: { type: DataTypes.STRING(250), allowNull: false, field: 'item_name' },
  requiredQuantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 1, field: 'required_quantity' },
  availableQuantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0, field: 'available_quantity' },
  pendingQuantity: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0, field: 'pending_quantity' },
  expectedAvailabilityAt: { type: DataTypes.DATE, allowNull: true, field: 'expected_availability_at' },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'Pending' },
  remarks: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'order_items' });

export const OrderPayment = sequelize.define('OrderPayment', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'order_id' },
  amount: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  method: { type: DataTypes.STRING(40), allowNull: false },
  reference: { type: DataTypes.STRING(120), allowNull: true },
  status: { type: DataTypes.STRING(30), allowNull: false, defaultValue: 'recorded' },
  paidAt: { type: DataTypes.DATE, allowNull: false, field: 'paid_at' },
  notes: { type: DataTypes.TEXT, allowNull: true },
  recordedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'recorded_by' }
}, { tableName: 'order_payments' });

export const OrderDelivery = sequelize.define('OrderDelivery', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'order_id' },
  scheduledAt: { type: DataTypes.DATE, allowNull: true, field: 'scheduled_at' },
  address: { type: DataTypes.TEXT, allowNull: true },
  method: { type: DataTypes.STRING(40), allowNull: true },
  assignedTo: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'assigned_to' },
  trackingNumber: { type: DataTypes.STRING(120), allowNull: true, field: 'tracking_number' },
  status: { type: DataTypes.STRING(40), allowNull: false, defaultValue: 'Scheduled' },
  pendingBalance: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0, field: 'pending_balance' },
  instructions: { type: DataTypes.TEXT, allowNull: true },
  actualDeliveryAt: { type: DataTypes.DATE, allowNull: true, field: 'actual_delivery_at' },
  deliveredBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'delivered_by' },
  proofUrl: { type: DataTypes.STRING(2048), allowNull: true, field: 'proof_url' },
  acknowledgement: { type: DataTypes.TEXT, allowNull: true },
  feedback: { type: DataTypes.TEXT, allowNull: true },
  remarks: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'order_deliveries' });

export const OrderAttachment = sequelize.define('OrderAttachment', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'order_id' },
  stageKey: { type: DataTypes.STRING(40), allowNull: true, field: 'stage_key' },
  name: { type: DataTypes.STRING(250), allowNull: false },
  url: { type: DataTypes.STRING(2048), allowNull: false },
  mimeType: { type: DataTypes.STRING(100), allowNull: true, field: 'mime_type' },
  uploadedBy: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'uploaded_by' }
}, { tableName: 'order_attachments', updatedAt: false });

export const OrderActivity = sequelize.define('OrderActivity', {
  id: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
  orderId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: false, field: 'order_id' },
  userId: { type: DataTypes.BIGINT.UNSIGNED, allowNull: true, field: 'user_id' },
  action: { type: DataTypes.STRING(80), allowNull: false },
  details: {
    type: DataTypes.JSON, allowNull: false, defaultValue: {},
    get() { return parseJsonColumn(this.getDataValue('details')); }
  }
}, { tableName: 'order_activities', updatedAt: false });

Role.belongsToMany(Permission, { through: RolePermission, foreignKey: 'roleId', otherKey: 'permissionId', as: 'permissions' });
Permission.belongsToMany(Role, { through: RolePermission, foreignKey: 'permissionId', otherKey: 'roleId', as: 'roles' });
User.belongsToMany(Role, { through: UserRole, foreignKey: 'userId', otherKey: 'roleId', as: 'roles' });
Role.belongsToMany(User, { through: UserRole, foreignKey: 'roleId', otherKey: 'userId', as: 'users' });
EmployeeProfile.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasOne(EmployeeProfile, { foreignKey: 'userId', as: 'employeeProfile' });
Attendance.belongsTo(User, { foreignKey: 'employeeId', as: 'employee' });
LeaveRequest.belongsTo(User, { foreignKey: 'employeeId', as: 'employee' });
Booking.belongsTo(ContentRecord, { foreignKey: 'serviceId', as: 'service' });
BookingSlot.belongsTo(ContentRecord, { foreignKey: 'serviceId', as: 'service' });
Booking.belongsTo(BookingSlot, { foreignKey: 'slotId', as: 'slot' });
Booking.hasMany(BookingEvent, { foreignKey: 'bookingId', as: 'history' });
Booking.hasMany(Payment, { foreignKey: 'bookingId', as: 'payments' });
Lead.hasMany(LeadCall, { foreignKey: 'leadId', as: 'calls' });
Lead.hasMany(LeadFollowup, { foreignKey: 'leadId', as: 'followups' });
Lead.hasMany(LeadActivity, { foreignKey: 'leadId', as: 'activities' });
LeadCall.belongsTo(Lead, { foreignKey: 'leadId', as: 'lead' });
LeadCall.belongsTo(User, { foreignKey: 'callerId', as: 'caller' });
LeadFollowup.belongsTo(Lead, { foreignKey: 'leadId', as: 'lead' });
LeadFollowup.belongsTo(User, { foreignKey: 'assignedTo', as: 'assignee' });
LeadActivity.belongsTo(Lead, { foreignKey: 'leadId', as: 'lead' });
LeadActivity.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Lead.belongsTo(User, { foreignKey: 'assignedTo', as: 'telecaller' });
Lead.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
Order.belongsTo(Lead, { foreignKey: 'leadId', as: 'lead' });
Order.hasMany(OrderStage, { foreignKey: 'orderId', as: 'stages' });
Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
Order.hasMany(OrderPayment, { foreignKey: 'orderId', as: 'payments' });
Order.hasMany(OrderDelivery, { foreignKey: 'orderId', as: 'deliveries' });
Order.hasMany(OrderAttachment, { foreignKey: 'orderId', as: 'attachments' });
Order.hasMany(OrderActivity, { foreignKey: 'orderId', as: 'activities' });
OrderActivity.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
OrderActivity.belongsTo(User, { foreignKey: 'userId', as: 'user' });

export { sequelize };
