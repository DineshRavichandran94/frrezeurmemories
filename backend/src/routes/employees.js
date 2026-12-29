import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { applyLeave, createEmployee, getAttendance, listEmployees, listLeaves, punchIn, punchOut, reviewLeave, setEmployeeActive } from '../services/employee.js';
import { asyncHandler, sendSuccess, validate } from '../utils/http.js';

const router = Router();
router.use(authenticate);

const employeeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().email(),
  mobile: z.string().trim().min(7).max(32),
  password: z.string().min(12).max(72),
  dateOfBirth: z.string().date().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  address: z.string().max(5000).optional(),
  dateOfJoining: z.string().date(),
  department: z.string().trim().min(2).max(80),
  designation: z.string().trim().min(2).max(80),
  employeeRole: z.enum(['Telecaller', 'Digital Marketer', 'Business Executive', 'Admin']),
  reportingManagerId: z.coerce.number().int().positive().optional(),
  employmentStatus: z.enum(['Active', 'Inactive']).optional(),
  profilePhotoUrl: z.string().url().optional().or(z.literal('')),
  documents: z.record(z.string(), z.any()).optional()
}).strict();

router.get('/employees', requirePermission('employees:read'), asyncHandler(async (_req, res) => sendSuccess(res, await listEmployees(), 'Employees retrieved')));
router.post('/employees', requirePermission('employees:manage'), validate(employeeSchema), asyncHandler(async (req, res) => sendSuccess(res, await createEmployee(req.body, req.user.id), 'Employee created', 201)));
router.patch('/employees/:id/active', requirePermission('employees:manage'), validate(z.object({ isActive: z.boolean() }).strict()), asyncHandler(async (req, res) => sendSuccess(res, await setEmployeeActive(req.params.id, req.body.isActive), 'Employee status updated')));
router.get('/attendance', asyncHandler(async (req, res) => sendSuccess(res, await getAttendance(req.user.id), 'Attendance retrieved')));
router.post('/attendance/punch-in', asyncHandler(async (req, res) => sendSuccess(res, await punchIn(req.user.id), 'Punched in', 201)));
router.post('/attendance/punch-out', asyncHandler(async (req, res) => sendSuccess(res, await punchOut(req.user.id), 'Punched out')));
router.get('/leaves', asyncHandler(async (req, res) => sendSuccess(res, await listLeaves(req.roleNames.includes('Super Admin') || req.roleNames.includes('Admin') ? null : req.user.id), 'Leave requests retrieved')));
router.post('/leaves', validate(z.object({
  leaveType: z.enum(['Casual Leave', 'Sick Leave', 'Earned Leave', 'Loss of Pay', 'Emergency Leave']),
  fromDate: z.string().date(),
  toDate: z.string().date(),
  duration: z.enum(['Full Day', 'Half Day']),
  reason: z.string().trim().min(5).max(5000),
  documentUrl: z.string().url().optional().or(z.literal(''))
}).strict()), asyncHandler(async (req, res) => sendSuccess(res, await applyLeave(req.user.id, req.body), 'Leave request submitted', 201)));
router.patch('/leaves/:id', requirePermission('employees:manage'), validate(z.object({ status: z.enum(['Approved', 'Rejected']), remarks: z.string().max(5000).optional() }).strict()), asyncHandler(async (req, res) => sendSuccess(res, await reviewLeave(req.params.id, req.body, req.user.id), 'Leave request reviewed')));

export default router;
