import { Router } from 'express';
import { z } from 'zod';
import { ContentRecord, Enquiry } from '../models/index.js';
import { asyncHandler, AppError, sendSuccess, validate } from '../utils/http.js';
import { contentContracts, getContent, listContent } from '../services/content.js';
import { createBooking, isValidBookingDate, listAvailability } from '../services/bookings.js';
import { resolveUpload } from '../services/storage.js';

const router = Router();
const publicResources = Object.keys(contentContracts).filter((resource) => resource !== 'availability' && resource !== 'media');
const enquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email().max(190).transform((value) => value.toLowerCase()),
  phone: z.string().trim().max(32).optional(),
  subject: z.string().trim().min(2).max(250),
  message: z.string().trim().min(5).max(10000)
}).strict();
const bookingSchema = z.object({
  serviceId: z.union([z.number(), z.string()]),
  name: z.string(), email: z.string(), phone: z.string(), date: z.string(),
  startTime: z.string(), notes: z.string().optional()
}).strict();

router.get('/media/:key', asyncHandler(async (req, res) => {
  const location = await resolveUpload(req.params.key);
  res.redirect(302, location);
}));

for (const resource of publicResources) {
  router.get(`/${resource}`, asyncHandler(async (req, res) => {
    const result = await listContent(resource, req.query, false);
    sendSuccess(res, result.data, `${resource} retrieved`, 200, { pagination: result.pagination });
  }));
  router.get(`/${resource}/:key`, asyncHandler(async (req, res) => {
    sendSuccess(res, await getContent(resource, req.params.key, false), `${resource} item retrieved`);
  }));
}

router.get('/availability', asyncHandler(async (req, res) => {
  if (req.query.serviceId && (!/^\d+$/.test(req.query.serviceId) || Number(req.query.serviceId) <= 0)) throw new AppError(422, 'Invalid serviceId filter');
  if (req.query.date && !isValidBookingDate(req.query.date)) throw new AppError(422, 'Invalid date filter');
  sendSuccess(res, await listAvailability(req.query), 'Available booking slots');
}));
router.get('/services/:serviceId/availability', asyncHandler(async (req, res) => {
  if (!/^\d+$/.test(req.params.serviceId)) throw new AppError(404, 'Service not found', null, 'NOT_FOUND');
  const service = await ContentRecord.findOne({ where: { id: req.params.serviceId, resource: 'services', status: 'published' } });
  if (!service) throw new AppError(404, 'Service not found', null, 'NOT_FOUND');
  sendSuccess(res, await listAvailability({ ...req.query, serviceId: service.id }), 'Available booking slots');
}));
router.post('/enquiries', validate(enquirySchema), asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.create({ ...req.body, status: 'new', source: 'website' });
  sendSuccess(res, { id: enquiry.id }, 'Enquiry received', 201);
}));
router.post('/bookings', validate(bookingSchema), asyncHandler(async (req, res) => {
  const result = await createBooking(req.body, req.get('Idempotency-Key') || null);
  sendSuccess(res, { id: result.booking.id, reference: result.booking.reference, status: result.booking.status }, result.duplicate ? 'Existing booking returned' : 'Booking received', result.duplicate ? 200 : 201);
}));

export default router;
