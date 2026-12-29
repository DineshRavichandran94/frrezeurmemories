import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import { Booking, ContentRecord, Enquiry, Payment } from '../models/index.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { createContent, deleteContent, getContent, listContent, updateContent } from '../services/content.js';
import { changeBookingStatus, getBooking, isValidBookingDate, listBookings, listEnquiries, recordPayment } from '../services/bookings.js';
import { deleteUpload, saveUpload, validateUpload } from '../services/storage.js';
import { asyncHandler, AppError, pagination, sendSuccess, validate } from '../utils/http.js';
import { env } from '../config/env.js';

const router = Router();
router.use(authenticate);
router.param('id', (req, _res, next, id) => {
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) || Number(id) < 1) {
    return next(new AppError(422, 'Invalid record ID', [{ field: 'id', message: 'ID must be a positive integer' }], 'VALIDATION_ERROR'));
  }
  return next();
});
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5, parts: 6 },
  fileFilter(_req, file, callback) {
    const accepted = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'application/pdf'];
    const allowed = accepted.includes(file.mimetype);
    callback(allowed ? null : new AppError(415, 'Unsupported file type', null, 'UNSUPPORTED_MEDIA_TYPE'), allowed);
  }
});

const statusSchema = z.object({ status: z.enum(['pending', 'confirmed', 'completed', 'cancelled', 'rejected']), note: z.string().max(500).optional() }).strict();
const enquiryPatchSchema = z.object({ status: z.enum(['new', 'in_progress', 'resolved', 'spam']).optional(), assignedTo: z.number().int().positive().nullable().optional() }).strict()
  .refine((value) => Object.keys(value).length > 0, 'At least one field is required');
const paymentSchema = z.object({
  amount: z.number().positive().max(100000000), method: z.enum(['cash', 'bank_transfer', 'card', 'upi', 'other']),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(), reference: z.string().max(120).optional(),
  status: z.enum(['recorded', 'refunded', 'failed']).optional(), paidAt: z.string().datetime().optional(), notes: z.string().max(500).optional()
}).strict();

router.get('/dashboard', requirePermission('dashboard:read'), asyncHandler(async (_req, res) => {
  const [bookings, enquiries, publishedContent] = await Promise.all([
    Booking.count(), Enquiry.count(), ContentRecord.count({ where: { status: 'published' } })
  ]);
  sendSuccess(res, { bookings, enquiries, publishedContent }, 'Dashboard totals');
}));

for (const resource of ['gallery', 'blogs', 'banners', 'testimonials']) {
  router.get(`/${resource}`, requirePermission('content:read'), asyncHandler(async (req, res) => {
    if (req.query.status && !['draft', 'published', 'archived', 'active', 'inactive'].includes(req.query.status)) throw new AppError(422, 'Invalid content status filter');
    const result = await listContent(resource, req.query, true);
    sendSuccess(res, result.data, `${resource} retrieved`, 200, { pagination: result.pagination });
  }));
  router.get(`/${resource}/:key`, requirePermission('content:read'), asyncHandler(async (req, res) => {
    sendSuccess(res, await getContent(resource, req.params.key, true), `${resource} item retrieved`);
  }));
  router.post(`/${resource}`, requirePermission('content:manage'), asyncHandler(async (req, res) => {
    const item = await createContent(resource, req.body, req.user.id);
    sendSuccess(res, item, `${resource} item created`, 201);
  }));
  router.patch(`/${resource}/:id`, requirePermission('content:manage'), asyncHandler(async (req, res) => {
    const item = await updateContent(resource, req.params.id, req.body, req.user.id);
    sendSuccess(res, item, `${resource} item updated`);
  }));
  router.delete(`/${resource}/:id`, requirePermission('content:manage'), asyncHandler(async (req, res) => {
    await deleteContent(resource, req.params.id);
    sendSuccess(res, null, `${resource} item deleted`);
  }));
}

router.get('/bookings', requirePermission('bookings:read'), asyncHandler(async (req, res) => {
  if (req.query.status && !['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].includes(req.query.status)) throw new AppError(422, 'Invalid booking status filter');
  if (req.query.date && !isValidBookingDate(req.query.date)) throw new AppError(422, 'Invalid booking date filter');
  const result = await listBookings(req.query);
  sendSuccess(res, result.data, 'Bookings retrieved', 200, { pagination: result.pagination });
}));
router.get('/bookings/:id', requirePermission('bookings:read'), asyncHandler(async (req, res) => {
  sendSuccess(res, await getBooking(req.params.id), 'Booking retrieved');
}));
router.patch('/bookings/:id/status', requirePermission('bookings:manage'), validate(statusSchema), asyncHandler(async (req, res) => {
  const booking = await changeBookingStatus(req.params.id, req.body.status, req.body.note, req.user.id);
  sendSuccess(res, booking, 'Booking status updated');
}));
router.post('/bookings/:id/payments', requirePermission('payments:manage'), validate(paymentSchema), asyncHandler(async (req, res) => {
  const payment = await recordPayment(req.params.id, req.body, req.user.id);
  sendSuccess(res, payment, 'Payment recorded', 201);
}));
router.get('/payments', requirePermission('payments:read'), asyncHandler(async (req, res) => {
  const { page, limit, offset } = pagination(req.query);
  const where = {};
  if (req.query.bookingId) {
    if (!/^\d+$/.test(req.query.bookingId) || Number(req.query.bookingId) <= 0) throw new AppError(422, 'Invalid bookingId filter');
    where.bookingId = req.query.bookingId;
  }
  const { rows, count } = await Payment.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
  sendSuccess(res, rows, 'Payments retrieved', 200, { pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } });
}));

router.post('/enquiries', requirePermission('enquiries:manage'), asyncHandler(async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(120), email: z.string().email().max(190),
    phone: z.string().max(32).optional(), subject: z.string().trim().min(2).max(250),
    message: z.string().trim().min(5).max(10000), status: z.enum(['new', 'in_progress', 'resolved', 'spam']).optional()
  }).strict();
  const body = schema.parse(req.body);
  const item = await Enquiry.create(body);
  sendSuccess(res, item, 'Enquiry created', 201);
}));
router.get('/enquiries', requirePermission('enquiries:read'), asyncHandler(async (req, res) => {
  if (req.query.status && !['new', 'in_progress', 'resolved', 'spam'].includes(req.query.status)) throw new AppError(422, 'Invalid enquiry status filter');
  const result = await listEnquiries(req.query);
  sendSuccess(res, result.data, 'Enquiries retrieved', 200, { pagination: result.pagination });
}));
router.get('/enquiries/:id', requirePermission('enquiries:read'), asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findByPk(req.params.id);
  if (!enquiry) throw new AppError(404, 'Enquiry not found', null, 'NOT_FOUND');
  sendSuccess(res, enquiry, 'Enquiry retrieved');
}));
router.patch('/enquiries/:id', requirePermission('enquiries:manage'), validate(enquiryPatchSchema), asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findByPk(req.params.id);
  if (!enquiry) throw new AppError(404, 'Enquiry not found', null, 'NOT_FOUND');
  await enquiry.update(req.body);
  sendSuccess(res, enquiry, 'Enquiry updated');
}));
router.delete('/enquiries/:id', requirePermission('enquiries:manage'), asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findByPk(req.params.id);
  if (!enquiry) throw new AppError(404, 'Enquiry not found', null, 'NOT_FOUND');
  await enquiry.destroy();
  sendSuccess(res, null, 'Enquiry deleted');
}));

router.post('/media/upload', requirePermission('content:manage'), upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError(422, 'No file was provided', [{ field: 'file', message: 'Select a file to upload' }], 'VALIDATION_ERROR');
  for (const field of ['title', 'alt']) {
    if (req.body[field] !== undefined && (typeof req.body[field] !== 'string' || req.body[field].length > 250)) {
      throw new AppError(422, 'Validation failed', [{ field, message: `${field} must be at most 250 characters`, code: 'invalid_value' }], 'VALIDATION_ERROR');
    }
  }
  validateUpload(req.file);
  const stored = await saveUpload(req.file);
  let record;
  try {
    record = await ContentRecord.create({
      resource: 'media', title: req.body.title?.trim() || req.file.originalname.slice(0, 250),
      status: 'published', createdBy: req.user.id, updatedBy: req.user.id,
      data: { key: stored.key, url: stored.url, mimeType: req.file.mimetype, size: req.file.size, alt: req.body.alt?.slice(0, 250) || '' }
    });
  } catch (error) {
    await deleteUpload(stored.key).catch((cleanupError) => console.error('Could not clean up failed upload:', cleanupError.message));
    throw error;
  }
  sendSuccess(res, { id: record.id, ...record.data, title: record.title }, 'Media uploaded', 201);
}));

export default router;
