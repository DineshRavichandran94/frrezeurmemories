import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import * as XLSX from '@e965/xlsx';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { Lead } from '../models/index.js';
import {
  addLeadCall, addLeadFollowup, convertLeadToOrder, createLead, createOrderAttachment,
  createOrderDelivery, createOrderItem, createOrderPayment, createOrderRecord,
  dashboardStats, deleteLead, getLead, getOrder, importLeads, leadTemplateBuffer,
  listFollowups, listLeads, listOrders, listStaff, previewLeadImport, reportData,
  updateFollowup, updateLead, updateOrder, updateOrderStage
} from '../services/lead-order.js';
import { asyncHandler, AppError, sendSuccess, validate } from '../utils/http.js';

const router = Router();
router.use(authenticate);
router.param('id', (req, _res, next, id) => {
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) < 1) {
    return next(new AppError(422, 'Invalid record ID', [{ field: 'id', message: 'ID must be a positive integer' }], 'VALIDATION_ERROR'));
  }
  next();
});

const importUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 4, parts: 5 },
  fileFilter(_req, file, callback) {
    const accepted = ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv', 'application/csv'];
    callback(accepted.includes(file.mimetype) || /\.(csv|xls|xlsx)$/i.test(file.originalname)
      ? null
      : new AppError(415, 'Upload a CSV, XLS, or XLSX file', null, 'UNSUPPORTED_IMPORT_FILE'), true);
  }
});

const leadSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  mobile: z.string().trim().min(7).max(32),
  alternateMobile: z.string().trim().max(32).optional(),
  whatsapp: z.string().trim().max(32).optional(),
  email: z.string().email().max(190).optional().or(z.literal('')),
  address: z.string().max(5000).optional(),
  requiredProduct: z.string().trim().min(2).max(250),
  leadSource: z.string().trim().min(2).max(100),
  assignedTo: z.coerce.number().int().positive().optional(),
  status: z.string().optional(),
  nextFollowUpAt: z.string().datetime().optional().or(z.literal('')),
  requirements: z.string().max(10000).optional(),
  remarks: z.string().max(10000).optional()
}).strict();
const leadUpdateSchema = leadSchema.partial().refine((value) => Object.keys(value).length > 0, 'At least one field is required');
const callSchema = z.object({
  callStatus: z.string().min(2),
  remarks: z.string().max(5000).optional(),
  callAt: z.string().datetime().optional(),
  nextFollowUpAt: z.string().datetime().optional()
}).strict();
const followupSchema = z.object({
  followUpAt: z.string().datetime(),
  assignedTo: z.coerce.number().int().positive().optional(),
  reminderType: z.enum(['call', 'callback', 'followup']).optional(),
  notes: z.string().max(5000).optional()
}).strict();
const followupUpdateSchema = z.object({
  status: z.enum(['pending', 'completed', 'rescheduled', 'snoozed', 'missed']),
  followUpAt: z.string().datetime().optional(),
  notes: z.string().max(5000).optional()
}).strict();
const orderSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  mobile: z.string().trim().min(7).max(32),
  alternateMobile: z.string().trim().max(32).optional(),
  whatsapp: z.string().trim().max(32).optional(),
  email: z.string().email().max(190).optional().or(z.literal('')),
  address: z.string().max(5000).optional(),
  productService: z.string().trim().min(2).max(250),
  orderDescription: z.string().max(10000).optional(),
  orderAmount: z.coerce.number().min(0).optional(),
  discount: z.coerce.number().min(0).optional(),
  finalAmount: z.coerce.number().min(0).optional(),
  advancePayment: z.coerce.number().min(0).optional(),
  balanceAmount: z.coerce.number().min(0).optional(),
  paymentMethod: z.string().max(40).optional(),
  impressionAt: z.string().datetime().optional(),
  expectedDeliveryAt: z.string().datetime().optional(),
  specialRequirements: z.string().max(10000).optional()
}).strict();
const orderUpdateSchema = orderSchema.partial().refine((value) => Object.keys(value).length > 0, 'At least one field is required');
const stageSchema = z.object({
  action: z.enum(['reopen']).optional(),
  reopenReason: z.string().trim().min(10).max(500).optional(),
  status: z.enum(['Locked', 'Pending', 'In Progress', 'Completed', 'Overdue']).optional(),
  assignedTo: z.coerce.number().int().positive().optional(),
  startAt: z.string().datetime({ offset: true }).optional(),
  completionAt: z.string().datetime({ offset: true }).optional(),
  isApplicable: z.boolean().optional(),
  data: z.record(z.string(), z.any()).optional(),
  remarks: z.string().max(5000).optional()
}).strict().refine((value) => value.action === 'reopen' || value.status, 'Choose a stage status');
const itemSchema = z.object({
  itemName: z.string().trim().min(2).max(250),
  requiredQuantity: z.coerce.number().int().positive().optional(),
  availableQuantity: z.coerce.number().int().nonnegative().optional(),
  expectedAvailabilityAt: z.string().datetime().optional(),
  status: z.string().optional(),
  remarks: z.string().max(5000).optional()
}).strict();
const paymentSchema = z.object({
  amount: z.coerce.number().positive(),
  method: z.string().min(2).max(40),
  reference: z.string().max(120).optional(),
  status: z.enum(['recorded', 'refunded', 'failed']).optional(),
  paidAt: z.string().datetime().optional(),
  notes: z.string().max(5000).optional()
}).strict();
const deliverySchema = z.object({
  scheduledAt: z.string().datetime().optional(),
  address: z.string().max(5000).optional(),
  method: z.enum(['Direct Delivery', 'Courier', 'Customer Pickup']).optional(),
  assignedTo: z.coerce.number().int().positive().optional(),
  trackingNumber: z.string().max(120).optional(),
  status: z.string().optional(),
  pendingBalance: z.coerce.number().min(0).optional(),
  instructions: z.string().max(5000).optional(),
  actualDeliveryAt: z.string().datetime().optional(),
  deliveredBy: z.coerce.number().int().positive().optional(),
  proofUrl: z.string().url().optional().or(z.literal('')),
  acknowledgement: z.string().max(5000).optional(),
  feedback: z.string().max(5000).optional(),
  remarks: z.string().max(5000).optional()
}).strict();
const attachmentSchema = z.object({
  stageKey: z.string().optional(),
  name: z.string().trim().min(1).max(250),
  url: z.string().url(),
  mimeType: z.string().max(100).optional()
}).strict();

function mappingFromBody(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    throw new AppError(422, 'Invalid column mapping', null, 'VALIDATION_ERROR');
  }
}

router.get('/staff', requirePermission('leads:read', 'orders:read'), asyncHandler(async (_req, res) => {
  sendSuccess(res, await listStaff(), 'Staff retrieved');
}));
router.get('/dashboard-stats', requirePermission('dashboard:read'), asyncHandler(async (_req, res) => {
  sendSuccess(res, await dashboardStats(), 'Lead and order dashboard totals');
}));

router.get('/leads/template', requirePermission('leads:read'), asyncHandler(async (_req, res) => {
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="lead-import-template.xlsx"');
  res.send(leadTemplateBuffer());
}));
router.get('/leads/export', requirePermission('leads:read'), asyncHandler(async (req, res) => {
  const rows = await Lead.findAll({ order: [['createdAt', 'DESC']] });
  const sheet = XLSX.utils.json_to_sheet(rows.map((row) => row.toJSON()));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Leads');
  const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: format });
  res.setHeader('Content-Type', format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="leads.${format}"`);
  res.send(buffer);
}));
router.post('/leads/import-preview', requirePermission('leads:manage'), importUpload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(422, 'Choose a CSV, XLS, or XLSX file', null, 'VALIDATION_ERROR');
  sendSuccess(res, await previewLeadImport(req.file.buffer, mappingFromBody(req.body.mapping)), 'Import preview generated');
}));
router.post('/leads/import', requirePermission('leads:manage'), importUpload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(422, 'Choose a CSV, XLS, or XLSX file', null, 'VALIDATION_ERROR');
  const duplicateMode = ['skip', 'update'].includes(req.body.duplicateMode) ? req.body.duplicateMode : 'skip';
  sendSuccess(res, await importLeads(req.file.buffer, mappingFromBody(req.body.mapping), duplicateMode, req.user.id), 'Lead import completed');
}));

router.get('/leads', requirePermission('leads:read'), asyncHandler(async (req, res) => {
  const result = await listLeads(req.query);
  sendSuccess(res, result.data, 'Leads retrieved', 200, { pagination: result.pagination });
}));
router.post('/leads', requirePermission('leads:manage'), validate(leadSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await createLead(req.body, req.user.id), 'Lead created', 201);
}));
router.get('/leads/:id', requirePermission('leads:read'), asyncHandler(async (req, res) => {
  sendSuccess(res, await getLead(req.params.id), 'Lead retrieved');
}));
router.patch('/leads/:id', requirePermission('leads:manage'), validate(leadUpdateSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await updateLead(req.params.id, req.body, req.user.id), 'Lead updated');
}));
router.delete('/leads/:id', requirePermission('leads:manage'), asyncHandler(async (req, res) => {
  await deleteLead(req.params.id);
  sendSuccess(res, null, 'Lead deleted');
}));
router.post('/leads/:id/calls', requirePermission('leads:manage'), validate(callSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await addLeadCall(req.params.id, req.body, req.user.id), 'Call recorded', 201);
}));
router.post('/leads/:id/followups', requirePermission('followups:manage'), validate(followupSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await addLeadFollowup(req.params.id, req.body, req.user.id), 'Follow-up scheduled', 201);
}));
router.post('/leads/:id/convert', requirePermission('orders:manage'), validate(orderSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await convertLeadToOrder(req.params.id, req.body, req.user.id), 'Lead converted to order', 201);
}));

router.get('/followups', requirePermission('followups:read'), asyncHandler(async (req, res) => {
  const result = await listFollowups(req.query);
  sendSuccess(res, result.data, 'Follow-ups retrieved', 200, { pagination: result.pagination });
}));
router.patch('/followups/:id', requirePermission('followups:manage'), validate(followupUpdateSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await updateFollowup(req.params.id, req.body, req.user.id), 'Follow-up updated');
}));

router.get('/orders', requirePermission('orders:read'), asyncHandler(async (req, res) => {
  const result = await listOrders(req.query);
  sendSuccess(res, result.data, 'Orders retrieved', 200, { pagination: result.pagination });
}));
router.post('/orders', requirePermission('orders:manage'), validate(orderSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await createOrderRecord(req.body, req.user.id), 'Order created', 201);
}));
router.get('/orders/:id', requirePermission('orders:read'), asyncHandler(async (req, res) => {
  sendSuccess(res, await getOrder(req.params.id), 'Order retrieved');
}));
router.patch('/orders/:id', requirePermission('orders:manage'), validate(orderUpdateSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await updateOrder(req.params.id, req.body, req.user.id), 'Order updated');
}));
router.patch('/orders/:id/stages/:stageKey', requirePermission('production:manage'), validate(stageSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await updateOrderStage(req.params.id, req.params.stageKey, req.body, req.user.id, req.roleNames), 'Stage updated');
}));
router.post('/orders/:id/items', requirePermission('production:manage'), validate(itemSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await createOrderItem(req.params.id, req.body, req.user.id), 'Order item added', 201);
}));
router.post('/orders/:id/payments', requirePermission('orders:manage'), validate(paymentSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await createOrderPayment(req.params.id, req.body, req.user.id), 'Payment recorded', 201);
}));
router.post('/orders/:id/deliveries', requirePermission('delivery:manage'), validate(deliverySchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await createOrderDelivery(req.params.id, req.body, req.user.id), 'Delivery updated', 201);
}));
router.post('/orders/:id/attachments', requirePermission('orders:manage'), validate(attachmentSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await createOrderAttachment(req.params.id, req.body, req.user.id), 'Attachment added', 201);
}));

router.get('/reports', requirePermission('reports:read'), asyncHandler(async (req, res) => {
  sendSuccess(res, await reportData(req.query.type, req.query), 'Report generated');
}));
router.get('/reports/export', requirePermission('reports:read'), asyncHandler(async (req, res) => {
  const rows = await reportData(req.query.type, req.query);
  const plain = rows.map((row) => row.toJSON ? row.toJSON() : row);
  const sheet = XLSX.utils.json_to_sheet(plain);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Report');
  const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: format });
  res.setHeader('Content-Type', format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${req.query.type || 'report'}.${format}"`);
  res.send(buffer);
}));

export default router;
