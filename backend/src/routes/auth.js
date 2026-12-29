import { Router } from 'express';
import { z } from 'zod';
import { changePassword, login, revokeRefreshToken, rotateRefreshToken } from '../services/auth.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler, sendSuccess, validate } from '../utils/http.js';

const router = Router();
const loginSchema = z.object({
  email: z.string().email().max(190).transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password is too long')
}).strict();
const refreshSchema = z.object({ refreshToken: z.string().min(20).max(4096) }).strict();
const passwordSchema = z.string().min(12).max(128)
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes');
const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128)
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Password is too long'),
  newPassword: passwordSchema
}).strict();

router.post('/login', validate(loginSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await login(req.body.email, req.body.password), 'Signed in');
}));
router.post('/refresh', validate(refreshSchema), asyncHandler(async (req, res) => {
  sendSuccess(res, await rotateRefreshToken(req.body.refreshToken), 'Token refreshed');
}));
router.post('/logout', validate(refreshSchema), asyncHandler(async (req, res) => {
  await revokeRefreshToken(req.body.refreshToken);
  sendSuccess(res, null, 'Signed out');
}));
router.post('/change-password', authenticate, validate(changePasswordSchema), asyncHandler(async (req, res) => {
  await changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
  sendSuccess(res, null, 'Password changed; sign in again with your new password');
}));
router.get('/me', authenticate, asyncHandler(async (req, res) => {
  sendSuccess(res, {
    id: req.user.id, name: req.user.name, email: req.user.email,
    roles: req.roleNames, permissions: [...req.permissions]
  }, 'Current user');
}));

export default router;
