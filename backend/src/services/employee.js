import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Op } from 'sequelize';
import { sequelize } from '../config/database.js';
import { Attendance, EmployeeProfile, LeaveRequest, Role, User } from '../models/index.js';
import { AppError } from '../utils/http.js';

const employeeRoles = ['Telecaller', 'Digital Marketer', 'Business Executive', 'Admin'];
const leaveTypes = ['Casual Leave', 'Sick Leave', 'Earned Leave', 'Loss of Pay', 'Emergency Leave'];

export async function listEmployees() {
  return EmployeeProfile.findAll({ include: [{ model: User, as: 'user', attributes: ['id', 'isActive', 'lastLoginAt'], include: [{ model: Role, as: 'roles', attributes: ['name'] }] }], order: [['createdAt', 'DESC']] });
}

export async function createEmployee(input, actorId) {
  if (!employeeRoles.includes(input.employeeRole)) throw new AppError(422, 'Choose a valid employee role', null, 'VALIDATION_ERROR');
  return sequelize.transaction(async (transaction) => {
    const duplicate = await EmployeeProfile.findOne({ where: { [Op.or]: [{ email: input.email.toLowerCase() }, { mobile: input.mobile }] }, transaction });
    if (duplicate) throw new AppError(409, 'An employee with this email or mobile already exists', null, 'CONFLICT');
    const user = await User.create({ name: input.name, email: input.email.toLowerCase(), passwordHash: await bcrypt.hash(input.password, 12), isActive: input.employmentStatus !== 'Inactive' }, { transaction });
    const role = await Role.findOne({ where: { name: input.employeeRole }, transaction });
    if (!role) throw new AppError(422, 'Employee role is not configured', null, 'VALIDATION_ERROR');
    await user.addRole(role, { transaction });
    const employeeId = `EMP${new Date().getFullYear()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    await EmployeeProfile.create({
      userId: user.id, employeeId, name: input.name, email: user.email, mobile: input.mobile,
      dateOfBirth: input.dateOfBirth || null, gender: input.gender || null, address: input.address || null,
      dateOfJoining: input.dateOfJoining, department: input.department, designation: input.designation,
      reportingManagerId: input.reportingManagerId || null, employmentStatus: input.employmentStatus || 'Active',
      profilePhotoUrl: input.profilePhotoUrl || null, documents: input.documents || {}
    }, { transaction });
    return user;
  });
}

export async function setEmployeeActive(id, isActive) {
  const profile = await EmployeeProfile.findByPk(id);
  if (!profile) throw new AppError(404, 'Employee not found', null, 'NOT_FOUND');
  await User.update({ isActive }, { where: { id: profile.userId } });
  await profile.update({ employmentStatus: isActive ? 'Active' : 'Inactive' });
  return profile;
}

export async function punchIn(userId) {
  const now = new Date();
  const attendanceDate = now.toISOString().slice(0, 10);
  const existing = await Attendance.findOne({ where: { employeeId: userId, attendanceDate } });
  if (existing?.punchInAt) throw new AppError(409, 'Punch-in already recorded today', null, 'CONFLICT');
  return existing ? existing.update({ punchInAt: now, status: 'Present' }) : Attendance.create({ employeeId: userId, attendanceDate, punchInAt: now, status: 'Present' });
}

export async function punchOut(userId) {
  const now = new Date();
  const attendanceDate = now.toISOString().slice(0, 10);
  const attendance = await Attendance.findOne({ where: { employeeId: userId, attendanceDate } });
  if (!attendance?.punchInAt) throw new AppError(409, 'Punch in before punching out', null, 'CONFLICT');
  if (attendance.punchOutAt) throw new AppError(409, 'Punch-out already recorded today', null, 'CONFLICT');
  const workingMinutes = Math.max(0, Math.round((now - attendance.punchInAt) / 60000));
  return attendance.update({ punchOutAt: now, workingMinutes });
}

export async function getAttendance(userId) {
  return Attendance.findAll({ where: { employeeId: userId }, order: [['attendanceDate', 'DESC']], limit: 31 });
}

export async function applyLeave(userId, input) {
  if (!leaveTypes.includes(input.leaveType)) throw new AppError(422, 'Choose a valid leave type', null, 'VALIDATION_ERROR');
  const from = new Date(input.fromDate);
  const to = new Date(input.toDate);
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to < from) throw new AppError(422, 'Choose a valid leave date range', null, 'VALIDATION_ERROR');
  const totalDays = input.duration === 'Half Day' ? 0.5 : Math.round((to - from) / 86400000) + 1;
  return LeaveRequest.create({ employeeId: userId, leaveType: input.leaveType, fromDate: input.fromDate, toDate: input.toDate, duration: input.duration, totalDays, reason: input.reason, documentUrl: input.documentUrl || null });
}

export async function listLeaves(userId = null) {
  const where = userId ? { employeeId: userId } : {};
  return LeaveRequest.findAll({ where, order: [['createdAt', 'DESC']] });
}

export async function reviewLeave(id, input, reviewerId) {
  const leave = await LeaveRequest.findByPk(id);
  if (!leave) throw new AppError(404, 'Leave request not found', null, 'NOT_FOUND');
  if (!['Approved', 'Rejected'].includes(input.status)) throw new AppError(422, 'Choose Approved or Rejected', null, 'VALIDATION_ERROR');
  return leave.update({ status: input.status, reviewedBy: reviewerId, reviewedAt: new Date(), reviewRemarks: input.remarks || null });
}
