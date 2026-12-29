import crypto from 'node:crypto';
import { Op } from 'sequelize';
import * as XLSX from '@e965/xlsx';
import { sequelize } from '../config/database.js';
import {
  Lead, LeadActivity, LeadCall, LeadFollowup, Order, OrderActivity, OrderAttachment,
  OrderDelivery, OrderItem, OrderPayment, OrderStage, Role, User
} from '../models/index.js';
import { AppError, pagination } from '../utils/http.js';

export const leadStatuses = [
  'New Lead', 'Assigned', 'Call Attempted', 'Not Reachable', 'No Response', 'Switched Off',
  'Busy', 'Interested', 'Not Interested', 'Call Back Requested', 'Follow-up Required',
  'Quotation Shared', 'Waiting for Confirmation', 'Order Confirmed', 'Lost Lead',
  'Invalid Number', 'Converted'
];
export const callStatuses = leadStatuses.filter((status) => !['New Lead', 'Assigned', 'Converted'].includes(status));
export const stageKeys = [
  'impression_appointment', 'drying_process', 'painting_work', 'photo_designing',
  'required_items', 'frame_work', 'ready_to_deliver', 'order_delivered'
];
export const stageStatuses = ['Locked', 'Pending', 'In Progress', 'Completed', 'Overdue'];
export const followupStatuses = ['pending', 'completed', 'rescheduled', 'snoozed', 'missed'];
const phonePattern = /^[+()\d .-]{7,32}$/;

function error(message, field, code = 'invalid_value') {
  throw new AppError(422, message, [{ field, message, code }], 'VALIDATION_ERROR');
}

function cleanPhone(value) {
  if (typeof value !== 'string' || !phonePattern.test(value.trim())) error('Enter a valid mobile number', 'mobile');
  return value.trim();
}

function leadId() {
  return `LD${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function orderId() {
  return `ORD${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function validDate(value, field) {
  if (value === undefined || value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) error('Enter a valid date and time', field);
  return date;
}

function leadValues(input) {
  const values = {
    customerName: String(input.customerName || '').trim(),
    mobile: cleanPhone(input.mobile),
    alternateMobile: input.alternateMobile ? cleanPhone(input.alternateMobile) : null,
    whatsapp: input.whatsapp ? cleanPhone(input.whatsapp) : null,
    email: input.email ? String(input.email).trim().toLowerCase() : null,
    address: input.address ? String(input.address).trim() : null,
    requiredProduct: String(input.requiredProduct || '').trim(),
    leadSource: String(input.leadSource || '').trim(),
    assignedTo: input.assignedTo ? Number(input.assignedTo) : null,
    status: input.status || 'New Lead',
    nextFollowUpAt: validDate(input.nextFollowUpAt, 'nextFollowUpAt'),
    requirements: input.requirements ? String(input.requirements).trim() : null,
    remarks: input.remarks ? String(input.remarks).trim() : null
  };
  if (!values.customerName || values.customerName.length > 120) error('Customer name is required', 'customerName');
  if (!values.requiredProduct || values.requiredProduct.length > 250) error('Required product is required', 'requiredProduct');
  if (!values.leadSource || values.leadSource.length > 100) error('Lead source is required', 'leadSource');
  if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) error('Enter a valid email address', 'email');
  if (!leadStatuses.includes(values.status)) error('Choose a valid lead status', 'status');
  return values;
}

async function recordLeadActivity(leadIdValue, userId, action, details = {}, transaction) {
  await LeadActivity.create({ leadId: leadIdValue, userId: userId || null, action, details }, { transaction });
}

async function recordOrderActivity(orderIdValue, userId, action, details = {}, transaction) {
  await OrderActivity.create({ orderId: orderIdValue, userId: userId || null, action, details }, { transaction });
}

export async function createLead(input, userId) {
  const values = leadValues(input);
  const duplicate = await Lead.findOne({ where: { mobile: values.mobile } });
  if (duplicate) throw new AppError(409, 'A lead with this mobile number already exists', null, 'CONFLICT');
  const lead = await Lead.create({ ...values, leadId: leadId(), createdBy: userId, updatedBy: userId });
  await recordLeadActivity(lead.id, userId, 'lead_created', { status: lead.status });
  return lead;
}

export async function listLeads(query) {
  const { page, limit, offset } = pagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.source) where.leadSource = query.source;
  if (query.assignedTo) where.assignedTo = Number(query.assignedTo);
  if (query.search) {
    const search = `%${String(query.search).slice(0, 100)}%`;
    where[Op.or] = [
      { leadId: { [Op.like]: search } }, { customerName: { [Op.like]: search } },
      { mobile: { [Op.like]: search } }, { email: { [Op.like]: search } }
    ];
  }
  const { rows, count } = await Lead.findAndCountAll({
    where, limit, offset, order: [['createdAt', 'DESC']],
    include: [{ model: User, as: 'telecaller', attributes: ['id', 'name', 'email'] }]
  });
  return { data: rows, pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } };
}

export async function getLead(id) {
  const lead = await Lead.findByPk(id, {
    include: [
      { model: User, as: 'telecaller', attributes: ['id', 'name', 'email'] },
      { model: LeadCall, as: 'calls', include: [{ model: User, as: 'caller', attributes: ['id', 'name'] }] },
      { model: LeadFollowup, as: 'followups', include: [{ model: User, as: 'assignee', attributes: ['id', 'name'] }] },
      { model: LeadActivity, as: 'activities', include: [{ model: User, as: 'user', attributes: ['id', 'name'] }] }
    ],
    order: [[{ model: LeadCall, as: 'calls' }, 'callAt', 'DESC']]
  });
  if (!lead) throw new AppError(404, 'Lead not found', null, 'NOT_FOUND');
  return lead;
}

export async function updateLead(id, input, userId) {
  const lead = await Lead.findByPk(id);
  if (!lead) throw new AppError(404, 'Lead not found', null, 'NOT_FOUND');
  const values = leadValues({ ...lead.toJSON(), ...input });
  await lead.update({ ...values, updatedBy: userId });
  await recordLeadActivity(lead.id, userId, 'lead_updated', { status: lead.status });
  return lead;
}

export async function deleteLead(id) {
  const lead = await Lead.findByPk(id);
  if (!lead) throw new AppError(404, 'Lead not found', null, 'NOT_FOUND');
  if (lead.convertedOrderId) throw new AppError(409, 'Converted leads cannot be deleted', null, 'CONFLICT');
  await lead.destroy();
}

export async function addLeadCall(id, input, userId) {
  const lead = await Lead.findByPk(id);
  if (!lead) throw new AppError(404, 'Lead not found', null, 'NOT_FOUND');
  if (!callStatuses.includes(input.callStatus)) error('Choose a valid call status', 'callStatus');
  const attempts = await LeadCall.count({ where: { leadId: id } });
  const call = await LeadCall.create({
    leadId: id, callerId: userId, callStatus: input.callStatus,
    remarks: input.remarks ? String(input.remarks).trim() : null,
    callAt: validDate(input.callAt || new Date(), 'callAt') || new Date(),
    attemptNumber: attempts + 1,
    nextFollowUpAt: validDate(input.nextFollowUpAt, 'nextFollowUpAt')
  });
  await lead.update({
    status: input.callStatus,
    nextFollowUpAt: call.nextFollowUpAt,
    updatedBy: userId
  });
  await recordLeadActivity(id, userId, 'call_added', { callStatus: input.callStatus, attemptNumber: call.attemptNumber });
  return call;
}

export async function addLeadFollowup(id, input, userId) {
  const lead = await Lead.findByPk(id);
  if (!lead) throw new AppError(404, 'Lead not found', null, 'NOT_FOUND');
  const followUpAt = validDate(input.followUpAt, 'followUpAt');
  if (!followUpAt) error('Follow-up date and time is required', 'followUpAt');
  const followup = await LeadFollowup.create({
    leadId: id, assignedTo: input.assignedTo ? Number(input.assignedTo) : (lead.assignedTo || userId),
    followUpAt, status: 'pending', reminderType: input.reminderType || 'call',
    notes: input.notes || null, createdBy: userId
  });
  await lead.update({ nextFollowUpAt: followUpAt, updatedBy: userId });
  await recordLeadActivity(id, userId, 'followup_scheduled', { followUpAt });
  return followup;
}

export async function listFollowups(query) {
  const { page, limit, offset } = pagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.assignedTo) where.assignedTo = Number(query.assignedTo);
  const now = new Date();
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);
  if (query.bucket === 'today') {
    where.followUpAt = { [Op.between]: [new Date(now.setHours(0, 0, 0, 0)), todayEnd] };
  } else if (query.bucket === 'upcoming') {
    where.followUpAt = { [Op.gt]: todayEnd };
  } else if (query.bucket === 'overdue') {
    where.followUpAt = { [Op.lt]: now };
    where.status = 'pending';
  }
  const { rows, count } = await LeadFollowup.findAndCountAll({
    where, limit, offset, order: [['followUpAt', 'ASC']],
    include: [{ model: Lead, as: 'lead', attributes: ['id', 'leadId', 'customerName', 'mobile', 'status'] }, { model: User, as: 'assignee', attributes: ['id', 'name'] }]
  });
  return { data: rows, pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } };
}

export async function updateFollowup(id, input, userId) {
  const followup = await LeadFollowup.findByPk(id);
  if (!followup) throw new AppError(404, 'Follow-up not found', null, 'NOT_FOUND');
  if (!followupStatuses.includes(input.status)) error('Choose a valid follow-up status', 'status');
  const changes = { status: input.status, notes: input.notes ?? followup.notes };
  if (input.status === 'completed') changes.completedAt = new Date();
  if (input.followUpAt) changes.followUpAt = validDate(input.followUpAt, 'followUpAt');
  await followup.update(changes);
  await recordLeadActivity(followup.leadId, userId, 'followup_updated', { status: input.status });
  return followup;
}

async function createOrder(input, lead, userId, transaction) {
  const order = await Order.create({
    orderId: orderId(),
    leadId: lead?.id || null,
    customerName: input.customerName || lead?.customerName,
    mobile: input.mobile || lead?.mobile,
    alternateMobile: input.alternateMobile || lead?.alternateMobile,
    whatsapp: input.whatsapp || lead?.whatsapp,
    email: input.email || lead?.email,
    address: input.address || lead?.address,
    productService: input.productService || lead?.requiredProduct,
    orderDescription: input.orderDescription || null,
    orderAmount: Number(input.orderAmount || 0),
    discount: Number(input.discount || 0),
    finalAmount: Number(input.finalAmount || 0),
    advancePayment: Number(input.advancePayment || 0),
    balanceAmount: Number(input.balanceAmount || 0),
    paymentMethod: input.paymentMethod || null,
    impressionAt: validDate(input.impressionAt, 'impressionAt'),
    expectedDeliveryAt: validDate(input.expectedDeliveryAt, 'expectedDeliveryAt'),
    specialRequirements: input.specialRequirements || null,
    createdBy: userId, updatedBy: userId
  }, { transaction });
  await OrderStage.bulkCreate(stageKeys.map((stageKey) => ({
    orderId: order.id, stageKey, status: stageKey === 'impression_appointment' ? 'Pending' : 'Locked'
  })), { transaction });
  await recordOrderActivity(order.id, userId, 'order_created', { source: lead ? 'lead_conversion' : 'manual' }, transaction);
  return order;
}

export async function convertLeadToOrder(id, input, userId) {
  return sequelize.transaction(async (transaction) => {
    const lead = await Lead.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!lead) throw new AppError(404, 'Lead not found', null, 'NOT_FOUND');
    if (lead.convertedOrderId) {
      return Order.findByPk(lead.convertedOrderId, { transaction });
    }
    const order = await createOrder(input, lead, userId, transaction);
    await lead.update({ status: 'Converted', convertedOrderId: order.id, updatedBy: userId }, { transaction });
    await recordLeadActivity(id, userId, 'converted_to_order', { orderId: order.id }, transaction);
    return order;
  });
}

export async function createOrderRecord(input, userId) {
  return sequelize.transaction(async (transaction) => createOrder(input, null, userId, transaction));
}

export async function listOrders(query) {
  const { page, limit, offset } = pagination(query);
  const where = {};
  if (query.status) where.status = query.status;
  if (query.stage) where.currentStage = query.stage;
  if (query.search) {
    const search = `%${String(query.search).slice(0, 100)}%`;
    where[Op.or] = [{ orderId: { [Op.like]: search } }, { customerName: { [Op.like]: search } }, { mobile: { [Op.like]: search } }];
  }
  const { rows, count } = await Order.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
  return { data: rows, pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } };
}

export async function getOrder(id) {
  const order = await Order.findByPk(id, {
    include: [
      { model: OrderStage, as: 'stages' },
      { model: OrderItem, as: 'items' },
      { model: OrderPayment, as: 'payments' },
      { model: OrderDelivery, as: 'deliveries' },
      { model: OrderAttachment, as: 'attachments' },
      { model: OrderActivity, as: 'activities' }
    ],
    order: [[{ model: OrderStage, as: 'stages' }, 'stageKey', 'ASC']]
  });
  if (!order) throw new AppError(404, 'Order not found', null, 'NOT_FOUND');
  return order;
}

export async function updateOrder(id, input, userId) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', null, 'NOT_FOUND');
  const changes = {};
  for (const field of ['customerName', 'mobile', 'alternateMobile', 'whatsapp', 'email', 'address', 'productService', 'orderDescription', 'paymentMethod', 'specialRequirements', 'status']) {
    if (input[field] !== undefined) changes[field] = input[field];
  }
  for (const field of ['orderAmount', 'discount', 'finalAmount', 'advancePayment', 'balanceAmount']) {
    if (input[field] !== undefined) changes[field] = Number(input[field]);
  }
  if (input.impressionAt !== undefined) changes.impressionAt = validDate(input.impressionAt, 'impressionAt');
  if (input.expectedDeliveryAt !== undefined) changes.expectedDeliveryAt = validDate(input.expectedDeliveryAt, 'expectedDeliveryAt');
  changes.updatedBy = userId;
  await order.update(changes);
  await recordOrderActivity(order.id, userId, 'order_updated', changes);
  return order;
}

async function calculateProgress(orderId, transaction) {
  const stages = await OrderStage.findAll({ where: { orderId }, transaction });
  const applicable = stages.filter((stage) => stage.isApplicable);
  const completed = applicable.filter((stage) => stage.status === 'Completed').length;
  return applicable.length ? Math.round((completed / applicable.length) * 100) : 0;
}

export async function updateOrderStage(id, stageKey, input, userId, roleNames = []) {
  if (!stageKeys.includes(stageKey)) throw new AppError(404, 'Stage not found', null, 'NOT_FOUND');
  if (input.action !== 'reopen' && input.status && input.status === 'Assigned') {
    input.status = 'Pending';
  }
  return sequelize.transaction(async (transaction) => {
    const order = await Order.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!order) throw new AppError(404, 'Order not found', null, 'NOT_FOUND');
    const stage = await OrderStage.findOne({ where: { orderId: id, stageKey }, transaction, lock: transaction.LOCK.UPDATE });
    if (!stage) throw new AppError(404, 'Stage not found', null, 'NOT_FOUND');

    if (input.action === 'reopen') {
      if (!roleNames.some((role) => ['Super Admin', 'Admin'].includes(role))) {
        throw new AppError(403, 'Only administrators can reopen completed stages', null, 'FORBIDDEN');
      }
      if (!String(input.reopenReason || '').trim()) error('A reopen reason is required', 'reopenReason');
      if (stage.status !== 'Completed') error('Only completed stages can be reopened', 'status');
      const stageIndex = stageKeys.indexOf(stageKey);
      const laterStages = await OrderStage.findAll({
        where: { orderId: id, stageKey: { [Op.in]: stageKeys.slice(stageIndex + 1) } },
        transaction,
        lock: transaction.LOCK.UPDATE
      });
      for (const laterStage of laterStages) {
        await laterStage.update({ status: 'Locked', completionAt: null, startAt: laterStage.status === 'Completed' ? laterStage.startAt : null }, { transaction });
      }
      await stage.update({ status: 'Pending', completionAt: null }, { transaction });
      const progress = await calculateProgress(id, transaction);
      await order.update({ currentStage: stageKey, progress, status: 'In Production', updatedBy: userId }, { transaction });
      await recordOrderActivity(id, userId, 'stage_reopened', { stageKey, reason: input.reopenReason.trim(), progress }, transaction);
      return stage;
    }

    if (stage.status === 'Completed') throw new AppError(409, 'Completed stages are read-only', null, 'CONFLICT');
    if (stage.status === 'Locked') throw new AppError(409, 'Complete the previous stage before updating this stage', null, 'CONFLICT');
    if (input.status && !stageStatuses.includes(input.status)) error('Choose a valid stage status', 'status');
    const stageIndex = stageKeys.indexOf(stageKey);
    const previousStages = await OrderStage.findAll({
      where: { orderId: id, stageKey: { [Op.in]: stageKeys.slice(0, stageIndex) } },
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (previousStages.some((previous) => previous.status !== 'Completed')) {
      throw new AppError(409, 'Previous stages must be completed first', null, 'CONFLICT');
    }

    const status = input.status || stage.status;
    const completing = status === 'Completed';
    const data = { ...(stage.data || {}), ...(input.data || {}) };
    await stage.update({
      status,
      assignedTo: input.assignedTo ? Number(input.assignedTo) : stage.assignedTo,
      startAt: input.startAt ? validDate(input.startAt, 'startAt') : (status === 'In Progress' && !stage.startAt ? new Date() : stage.startAt),
      completionAt: completing ? (validDate(input.completionAt, 'completionAt') || new Date()) : stage.completionAt,
      isApplicable: input.isApplicable ?? stage.isApplicable,
      data,
      remarks: input.remarks ?? stage.remarks
    }, { transaction });

    let nextStageKey = stageKey;
    let orderStatus = order.status;
    if (completing) {
      const nextStage = stageKeys[stageIndex + 1];
      if (nextStage) {
        nextStageKey = nextStage;
        await OrderStage.update({ status: 'Pending' }, {
          where: { orderId: id, stageKey: nextStage, status: 'Locked' }, transaction
        });
      } else {
        orderStatus = 'Delivered';
      }
    }
    const progress = await calculateProgress(id, transaction);
    await order.update({
      currentStage: nextStageKey,
      progress,
      status: orderStatus,
      updatedBy: userId
    }, { transaction });
    await recordOrderActivity(id, userId, 'stage_updated', { stageKey, status, progress, nextStageKey }, transaction);
    return stage;
  });
}

export async function createOrderItem(id, input, userId) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', null, 'NOT_FOUND');
  const required = Number(input.requiredQuantity || 1);
  const available = Number(input.availableQuantity || 0);
  const item = await OrderItem.create({
    orderId: id, itemName: input.itemName, requiredQuantity: required,
    availableQuantity: available, pendingQuantity: Math.max(required - available, 0),
    expectedAvailabilityAt: validDate(input.expectedAvailabilityAt, 'expectedAvailabilityAt'),
    status: input.status || 'Pending', remarks: input.remarks || null
  });
  await recordOrderActivity(id, userId, 'item_added', { itemName: item.itemName });
  return item;
}

export async function createOrderPayment(id, input, userId) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', null, 'NOT_FOUND');
  const payment = await OrderPayment.create({
    orderId: id, amount: Number(input.amount), method: input.method,
    reference: input.reference || null, status: input.status || 'recorded',
    paidAt: validDate(input.paidAt || new Date(), 'paidAt'), notes: input.notes || null,
    recordedBy: userId
  });
  const paid = await OrderPayment.sum('amount', { where: { orderId: id, status: 'recorded' } }) || 0;
  await order.update({ advancePayment: paid, balanceAmount: Math.max(Number(order.finalAmount) - paid, 0), updatedBy: userId });
  await recordOrderActivity(id, userId, 'payment_recorded', { amount: payment.amount });
  return payment;
}

export async function createOrderDelivery(id, input, userId) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', null, 'NOT_FOUND');
  const delivery = await OrderDelivery.create({
    orderId: id, scheduledAt: validDate(input.scheduledAt, 'scheduledAt'), address: input.address || order.address,
    method: input.method || null, assignedTo: input.assignedTo ? Number(input.assignedTo) : null,
    trackingNumber: input.trackingNumber || null, status: input.status || 'Scheduled',
    pendingBalance: Number(input.pendingBalance ?? order.balanceAmount),
    instructions: input.instructions || null, actualDeliveryAt: validDate(input.actualDeliveryAt, 'actualDeliveryAt'),
    deliveredBy: input.deliveredBy ? Number(input.deliveredBy) : null,
    proofUrl: input.proofUrl || null, acknowledgement: input.acknowledgement || null,
    feedback: input.feedback || null, remarks: input.remarks || null
  });
  if (delivery.status === 'Delivered') {
    await order.update({ status: 'Completed', progress: 100, updatedBy: userId });
  }
  await recordOrderActivity(id, userId, 'delivery_updated', { status: delivery.status });
  return delivery;
}

export async function createOrderAttachment(id, input, userId) {
  const order = await Order.findByPk(id);
  if (!order) throw new AppError(404, 'Order not found', null, 'NOT_FOUND');
  const attachment = await OrderAttachment.create({
    orderId: id, stageKey: input.stageKey || null, name: input.name,
    url: input.url, mimeType: input.mimeType || null, uploadedBy: userId
  });
  await recordOrderActivity(id, userId, 'attachment_added', { name: attachment.name });
  return attachment;
}

export async function listStaff() {
  const roles = await Role.findAll({ where: { name: ['Super Admin', 'Admin', 'Manager', 'Telecaller', 'Production Staff', 'Designer', 'Delivery Staff'] } });
  const users = await User.findAll({
    where: { isActive: true },
    include: [{ model: Role, as: 'roles', attributes: ['id', 'name'], through: { attributes: [] } }],
    order: [['name', 'ASC']]
  });
  return users.filter((user) => user.roles.some((role) => roles.some((target) => target.name === role.name)));
}

export async function dashboardStats() {
  const [totalLeads, newLeads, assignedLeads, interestedLeads, convertedLeads, lostLeads, totalOrders, completedOrders] = await Promise.all([
    Lead.count(), Lead.count({ where: { status: 'New Lead' } }), Lead.count({ where: { status: 'Assigned' } }),
    Lead.count({ where: { status: 'Interested' } }), Lead.count({ where: { status: 'Converted' } }),
    Lead.count({ where: { status: 'Lost Lead' } }), Order.count(), Order.count({ where: { status: 'Completed' } })
  ]);
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);
  const [todayFollowups, overdueFollowups] = await Promise.all([
    LeadFollowup.count({ where: { status: 'pending', followUpAt: { [Op.between]: [startOfToday, todayEnd] } } }),
    LeadFollowup.count({ where: { status: 'pending', followUpAt: { [Op.lt]: now } } })
  ]);
  return {
    totalLeads, newLeads, assignedLeads, interestedLeads, todayFollowups, overdueFollowups,
    convertedLeads, lostLeads, leadConversionRate: totalLeads ? Math.round((convertedLeads / totalLeads) * 100) : 0,
    totalOrders, completedOrders
  };
}

export async function reportData(type, query = {}) {
  const dateWhere = {};
  if (query.from) dateWhere[Op.gte] = new Date(query.from);
  if (query.to) dateWhere[Op.lte] = new Date(query.to);
  if (type === 'leads') return Lead.findAll({ where: Object.keys(dateWhere).length ? { createdAt: dateWhere } : {}, order: [['createdAt', 'DESC']] });
  if (type === 'followups') return LeadFollowup.findAll({ where: Object.keys(dateWhere).length ? { followUpAt: dateWhere } : {}, order: [['followUpAt', 'ASC']] });
  if (type === 'telecaller') return LeadCall.findAll({
    where: Object.keys(dateWhere).length ? { callAt: dateWhere } : {},
    include: [{ model: User, as: 'caller', attributes: ['id', 'name'] }, { model: Lead, as: 'lead', attributes: ['leadId', 'customerName'] }],
    order: [['callAt', 'DESC']]
  });
  if (type === 'conversion') return Lead.findAll({ where: { status: 'Converted' }, order: [['updatedAt', 'DESC']] });
  if (type === 'orders') return Order.findAll({ where: Object.keys(dateWhere).length ? { createdAt: dateWhere } : {}, order: [['createdAt', 'DESC']] });
  if (type === 'impression') return Order.findAll({ where: { impressionAt: { [Op.not]: null } }, order: [['impressionAt', 'ASC']] });
  if (type === 'production') return OrderStage.findAll({ where: Object.keys(dateWhere).length ? { updatedAt: dateWhere } : {}, order: [['updatedAt', 'DESC']] });
  if (type === 'materials') return OrderItem.findAll({ where: { status: { [Op.notIn]: ['Available', 'Received'] } }, order: [['createdAt', 'DESC']] });
  if (type === 'deliveries') return OrderDelivery.findAll({ where: Object.keys(dateWhere).length ? { scheduledAt: dateWhere } : {}, order: [['scheduledAt', 'ASC']] });
  if (type === 'payments') return OrderPayment.findAll({ where: Object.keys(dateWhere).length ? { paidAt: dateWhere } : {}, order: [['paidAt', 'DESC']] });
  if (type === 'employee') return OrderActivity.findAll({
    where: Object.keys(dateWhere).length ? { createdAt: dateWhere } : {},
    include: [{ model: User, as: 'user', attributes: ['id', 'name'] }],
    order: [['createdAt', 'DESC']]
  });
  throw new AppError(422, 'Unknown report type', null, 'VALIDATION_ERROR');
}

function mapImportRow(row, mapping) {
  const mapped = {};
  for (const [field, header] of Object.entries(mapping || {})) {
    if (header) mapped[field] = row[header];
  }
  return mapped;
}

function parseImportBuffer(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!sheet) error('The uploaded file does not contain a worksheet', 'file');
  return XLSX.utils.sheet_to_json(sheet, { defval: '' });
}

export async function previewLeadImport(buffer, mapping) {
  const rows = parseImportBuffer(buffer);
  const mandatory = ['customerName', 'mobile', 'requiredProduct', 'leadSource'];
  const preview = [];
  for (let index = 0; index < rows.length; index += 1) {
    const input = mapImportRow(rows[index], mapping);
    const errors = [];
    for (const field of mandatory) if (!input[field]) errors.push(`${field} is required`);
    if (input.mobile && !phonePattern.test(String(input.mobile).trim())) errors.push('mobile is invalid');
    const duplicate = input.mobile ? await Lead.findOne({ where: { mobile: String(input.mobile).trim() } }) : null;
    preview.push({ row: index + 2, data: input, errors, duplicate: Boolean(duplicate), duplicateLeadId: duplicate?.leadId || null });
  }
  return { rows: preview, total: preview.length, valid: preview.filter((row) => !row.errors.length).length, duplicates: preview.filter((row) => row.duplicate).length };
}

export async function importLeads(buffer, mapping, duplicateMode, userId) {
  const preview = await previewLeadImport(buffer, mapping);
  let created = 0;
  let updated = 0;
  let failed = 0;
  const failures = [];
  for (const item of preview.rows) {
    if (item.errors.length) {
      failed += 1;
      failures.push({ row: item.row, errors: item.errors });
      continue;
    }
    try {
      if (item.duplicate && duplicateMode === 'skip') continue;
      if (item.duplicate && duplicateMode === 'update') {
        const existing = await Lead.findOne({ where: { mobile: String(item.data.mobile).trim() } });
        await existing.update({ ...leadValues(item.data), updatedBy: userId });
        updated += 1;
      } else {
        await createLead(item.data, userId);
        created += 1;
      }
    } catch (importError) {
      failed += 1;
      failures.push({ row: item.row, errors: [importError.message] });
    }
  }
  return { created, updated, failed, duplicates: preview.duplicates, failures };
}

export function leadTemplateBuffer() {
  const headers = ['customerName', 'mobile', 'alternateMobile', 'whatsapp', 'email', 'address', 'requiredProduct', 'leadSource', 'assignedTo', 'status', 'nextFollowUpAt', 'requirements', 'remarks'];
  const sheet = XLSX.utils.json_to_sheet([Object.fromEntries(headers.map((header) => [header, '']))], { header: headers });
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Leads');
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}
