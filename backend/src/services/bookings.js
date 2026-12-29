import crypto from 'node:crypto';
import { Op, QueryTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { Booking, BookingEvent, BookingSlot, ContentRecord, Enquiry, Payment } from '../models/index.js';
import { AppError, pagination } from '../utils/http.js';

const emailSchema = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const timeSchema = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isValidBookingDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
};
const reference = () => `BK${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
const sameBookingDetails = (booking, input) =>
  booking.customerEmail === input.customerEmail &&
  Number(booking.serviceId) === input.serviceId &&
  booking.bookingDate === input.bookingDate &&
  booking.startTime === input.startTime &&
  booking.customerName === input.customerName &&
  booking.customerPhone === input.customerPhone &&
  (booking.notes || null) === input.notes;

export function validateBooking(input) {
  const errors = [];
  if (!Number.isSafeInteger(Number(input.serviceId)) || Number(input.serviceId) <= 0) errors.push({ field: 'serviceId', message: 'A valid serviceId is required' });
  if (typeof input.name !== 'string' || input.name.trim().length < 2 || input.name.length > 120) errors.push({ field: 'name', message: 'Name must be between 2 and 120 characters' });
  if (typeof input.email !== 'string' || !emailSchema.test(input.email) || input.email.length > 190) errors.push({ field: 'email', message: 'A valid email is required' });
  if (typeof input.phone !== 'string' || !/^[+()\d .-]{7,32}$/.test(input.phone)) errors.push({ field: 'phone', message: 'A valid phone number is required' });
  if (typeof input.date !== 'string' || !isValidBookingDate(input.date) || input.date < new Date().toISOString().slice(0, 10)) errors.push({ field: 'date', message: 'Date must be today or later in YYYY-MM-DD format' });
  if (typeof input.startTime !== 'string' || !timeSchema.test(input.startTime)) errors.push({ field: 'startTime', message: 'Time must use 24-hour HH:mm format' });
  if (input.notes !== undefined && (typeof input.notes !== 'string' || input.notes.length > 2000)) errors.push({ field: 'notes', message: 'Notes must be 2000 characters or fewer' });
  const allowed = new Set(['serviceId', 'name', 'email', 'phone', 'date', 'startTime', 'notes']);
  for (const key of Object.keys(input)) if (!allowed.has(key)) errors.push({ field: key, message: 'Unknown field' });
  if (errors.length) throw new AppError(422, 'Validation failed', errors.map((error) => ({ ...error, code: 'invalid_value' })), 'VALIDATION_ERROR');
  return {
    serviceId: Number(input.serviceId), customerName: input.name.trim(), customerEmail: input.email.toLowerCase(),
    customerPhone: input.phone.trim(), bookingDate: input.date, startTime: input.startTime, notes: input.notes?.trim() || null
  };
}

export async function createBooking(rawInput, idempotencyKey = null) {
  const input = validateBooking(rawInput);
  if (idempotencyKey !== null && (typeof idempotencyKey !== 'string' || !/^[a-zA-Z0-9._:-]{8,100}$/.test(idempotencyKey))) {
    throw new AppError(422, 'Invalid Idempotency-Key header', [{ field: 'Idempotency-Key', message: 'Use 8-100 letters, numbers, dots, underscores, colons or hyphens' }], 'VALIDATION_ERROR');
  }
  const service = await ContentRecord.findOne({ where: { id: input.serviceId, resource: 'services', status: 'published' } });
  if (!service) throw new AppError(422, 'Selected service is unavailable', [{ field: 'serviceId', message: 'Choose a published service' }], 'VALIDATION_ERROR');

  return sequelize.transaction(async (transaction) => {
    if (idempotencyKey) {
      const prior = await Booking.findOne({ where: { idempotencyKey }, transaction });
      if (prior) {
        if (!sameBookingDetails(prior, input)) {
          throw new AppError(409, 'Idempotency key has already been used for another booking', null, 'CONFLICT');
        }
        return { booking: prior, duplicate: true };
      }
    }

    const slot = await BookingSlot.findOne({
      where: { serviceId: input.serviceId, bookingDate: input.bookingDate, startTime: input.startTime },
      transaction, lock: transaction.LOCK.UPDATE
    });
    if (!slot) throw new AppError(409, 'This time slot is unavailable', null, 'SLOT_UNAVAILABLE');
    if (idempotencyKey) {
      const prior = await Booking.findOne({ where: { idempotencyKey }, transaction, lock: transaction.LOCK.UPDATE });
      if (prior) {
        if (!sameBookingDetails(prior, input)) {
          throw new AppError(409, 'Idempotency key has already been used for another booking', null, 'CONFLICT');
        }
        return { booking: prior, duplicate: true };
      }
    }
    if (slot.capacity <= slot.reserved) throw new AppError(409, 'This time slot is fully booked', null, 'SLOT_UNAVAILABLE');
    const existing = await Booking.findOne({
      where: {
        serviceId: input.serviceId, bookingDate: input.bookingDate, startTime: input.startTime,
        customerEmail: input.customerEmail, status: { [Op.notIn]: ['cancelled', 'rejected'] }
      }, transaction, lock: transaction.LOCK.UPDATE
    });
    if (existing) throw new AppError(409, 'You already have a booking for this time slot', null, 'DUPLICATE_BOOKING');
    await slot.increment('reserved', { by: 1, transaction });
    const booking = await Booking.create({
      ...input, slotId: slot.id, reference: reference(), idempotencyKey, status: 'pending'
    }, { transaction });
    await BookingEvent.create({ bookingId: booking.id, toStatus: 'pending', note: 'Booking submitted', changedBy: null }, { transaction });
    return { booking, duplicate: false };
  });
}

export async function listBookings(query) {
  const { page, limit, offset } = pagination(query);
  const where = {};
  if (query.status && ['pending', 'confirmed', 'completed', 'cancelled', 'rejected'].includes(query.status)) where.status = query.status;
  if (query.date && isValidBookingDate(query.date)) where.bookingDate = query.date;
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  if (search) {
    where[Op.or] = ['reference', 'customerName', 'customerEmail', 'customerPhone']
      .map((field) => ({ [field]: { [Op.like]: `%${search}%` } }));
  }
  const { rows, count } = await Booking.findAndCountAll({
    where, limit, offset, order: [['createdAt', 'DESC']], include: [{ model: ContentRecord, as: 'service', attributes: ['id', 'title', 'slug'] }]
  });
  return { data: rows, pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } };
}

export async function getBooking(id) {
  const booking = await Booking.findByPk(id, {
    include: [
      { model: ContentRecord, as: 'service', attributes: ['id', 'title', 'slug'] },
      { model: BookingEvent, as: 'history', order: [['createdAt', 'ASC']] },
      { model: Payment, as: 'payments' }
    ]
  });
  if (!booking) throw new AppError(404, 'Booking not found', null, 'NOT_FOUND');
  return booking;
}

const transitions = {
  pending: ['confirmed', 'cancelled', 'rejected'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  rejected: []
};

export async function changeBookingStatus(id, status, note, userId) {
  if (!Object.hasOwn(transitions, status)) throw new AppError(422, 'Invalid booking status');
  const initial = await Booking.findByPk(id);
  if (!initial) throw new AppError(404, 'Booking not found', null, 'NOT_FOUND');
  return sequelize.transaction(async (transaction) => {
    await BookingSlot.findByPk(initial.slotId, { transaction, lock: transaction.LOCK.UPDATE });
    const booking = await Booking.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!booking) throw new AppError(404, 'Booking not found', null, 'NOT_FOUND');
    if (!transitions[booking.status].includes(status)) throw new AppError(409, `Cannot move booking from ${booking.status} to ${status}`, null, 'INVALID_TRANSITION');
    const oldStatus = booking.status;
    await booking.update({ status }, { transaction });
    await BookingEvent.create({ bookingId: booking.id, fromStatus: oldStatus, toStatus: status, note: note || null, changedBy: userId }, { transaction });
    if (['cancelled', 'rejected'].includes(status)) {
      const slot = await BookingSlot.findByPk(booking.slotId, { transaction, lock: transaction.LOCK.UPDATE });
      if (slot && slot.reserved > 0) await slot.decrement('reserved', { by: 1, transaction });
    }
    return booking;
  });
}

export async function recordPayment(bookingId, input, userId) {
  const errors = [];
  if (typeof input.amount !== 'number' || !Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 100000000) errors.push({ field: 'amount', message: 'Amount must be a positive number' });
  if (!['cash', 'bank_transfer', 'card', 'upi', 'other'].includes(input.method)) errors.push({ field: 'method', message: 'Unsupported payment method' });
  if (input.currency !== undefined && !/^[A-Z]{3}$/.test(input.currency)) errors.push({ field: 'currency', message: 'Currency must be a 3-letter uppercase code' });
  if (input.status !== undefined && !['recorded', 'refunded', 'failed'].includes(input.status)) errors.push({ field: 'status', message: 'Invalid payment status' });
  if (input.paidAt !== undefined && (Number.isNaN(Date.parse(input.paidAt)) || Date.parse(input.paidAt) > Date.now())) errors.push({ field: 'paidAt', message: 'Payment date must be valid and not in the future' });
  if (input.reference !== undefined && (typeof input.reference !== 'string' || input.reference.length > 120)) errors.push({ field: 'reference', message: 'Reference must be 120 characters or fewer' });
  if (input.notes !== undefined && (typeof input.notes !== 'string' || input.notes.length > 500)) errors.push({ field: 'notes', message: 'Notes must be 500 characters or fewer' });
  if (errors.length) throw new AppError(422, 'Validation failed', errors.map((error) => ({ ...error, code: 'invalid_value' })), 'VALIDATION_ERROR');
  return sequelize.transaction(async (transaction) => {
    const booking = await Booking.findByPk(bookingId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!booking) throw new AppError(404, 'Booking not found', null, 'NOT_FOUND');
    return Payment.create({
      bookingId, amount: input.amount, currency: input.currency || 'INR', method: input.method,
      reference: input.reference || null, status: input.status || 'recorded', paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
      notes: input.notes || null, recordedBy: userId
    }, { transaction });
  });
}

export async function createAvailability(input) {
  const errors = [];
  if (!Number.isSafeInteger(Number(input.serviceId)) || Number(input.serviceId) <= 0) errors.push({ field: 'serviceId', message: 'A valid serviceId is required' });
  if (!isValidBookingDate(input.date) || input.date < new Date().toISOString().slice(0, 10)) errors.push({ field: 'date', message: 'Date must be today or later' });
  if (!timeSchema.test(input.startTime || '')) errors.push({ field: 'startTime', message: 'Time must use HH:mm format' });
  if (!Number.isSafeInteger(Number(input.capacity)) || Number(input.capacity) < 1 || Number(input.capacity) > 1000) errors.push({ field: 'capacity', message: 'Capacity must be between 1 and 1000' });
  if (errors.length) throw new AppError(422, 'Validation failed', errors.map((error) => ({ ...error, code: 'invalid_value' })), 'VALIDATION_ERROR');
  const service = await ContentRecord.findOne({ where: { id: input.serviceId, resource: 'services' } });
  if (!service) throw new AppError(422, 'Service not found', [{ field: 'serviceId', message: 'Select an existing service' }], 'VALIDATION_ERROR');
  return sequelize.transaction(async (transaction) => {
    await sequelize.query(
      'INSERT INTO booking_slots (service_id, booking_date, start_time, capacity, reserved, created_at, updated_at) VALUES (:serviceId, :date, :time, :capacity, 0, NOW(), NOW()) ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)',
      { replacements: { serviceId: Number(input.serviceId), date: input.date, time: input.startTime, capacity: Number(input.capacity) }, type: QueryTypes.INSERT, transaction }
    );
    const slot = await BookingSlot.findOne({
      where: { serviceId: Number(input.serviceId), bookingDate: input.date, startTime: input.startTime },
      transaction, lock: transaction.LOCK.UPDATE
    });
    if (slot.reserved > Number(input.capacity)) throw new AppError(409, 'Capacity cannot be lower than the current reservations', null, 'CONFLICT');
    await slot.update({ capacity: Number(input.capacity) }, { transaction });
    return slot;
  });
}

export async function updateAvailabilityCapacity(id, capacity) {
  if (!Number.isSafeInteger(Number(capacity)) || Number(capacity) < 1 || Number(capacity) > 1000) {
    throw new AppError(422, 'Validation failed', [{ field: 'capacity', message: 'Capacity must be between 1 and 1000', code: 'invalid_value' }], 'VALIDATION_ERROR');
  }
  return sequelize.transaction(async (transaction) => {
    const slot = await BookingSlot.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
    if (!slot) throw new AppError(404, 'Availability slot not found', null, 'NOT_FOUND');
    if (slot.reserved > Number(capacity)) throw new AppError(409, 'Capacity cannot be lower than the current reservations', null, 'CONFLICT');
    await slot.update({ capacity: Number(capacity) }, { transaction });
    return slot;
  });
}

export async function listAvailability(query, publicOnly = true) {
  const where = { capacity: { [Op.gt]: sequelize.col('reserved') } };
  if (query.serviceId && Number.isSafeInteger(Number(query.serviceId))) where.serviceId = Number(query.serviceId);
  if (query.date && isValidBookingDate(query.date)) where.bookingDate = query.date;
  if (!query.date) where.bookingDate = { [Op.gte]: new Date().toISOString().slice(0, 10) };
  return BookingSlot.findAll({
    where, order: [['bookingDate', 'ASC'], ['startTime', 'ASC']],
    include: [{
      model: ContentRecord, as: 'service', attributes: ['id', 'title', 'slug'],
      where: publicOnly ? { resource: 'services', status: 'published' } : { resource: 'services' },
      required: true
    }]
  });
}

export async function listEnquiries(query) {
  const { page, limit, offset } = pagination(query);
  const where = {};
  if (query.status && ['new', 'in_progress', 'resolved', 'spam'].includes(query.status)) where.status = query.status;
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  if (search) {
    where[Op.or] = ['name', 'email', 'phone', 'subject', 'message']
      .map((field) => ({ [field]: { [Op.like]: `%${search}%` } }));
  }
  const { rows, count } = await Enquiry.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] });
  return { data: rows, pagination: { page, limit, total: count, totalPages: Math.ceil(count / limit) } };
}
