import jwt from 'jsonwebtoken';
import { User, Role, Permission } from '../models/index.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/http.js';

export const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) throw new AppError(401, 'Authentication required', null, 'UNAUTHORIZED');
  const claims = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET, { issuer: 'casting-api', audience: 'casting-admin' });
  const user = await User.findByPk(claims.sub, {
    include: [{ model: Role, as: 'roles', include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }] }]
  });
  if (!user || !user.isActive) throw new AppError(401, 'Account is unavailable', null, 'UNAUTHORIZED');
  req.user = user;
  req.permissions = new Set(user.roles.flatMap((role) => role.permissions.map((permission) => permission.key)));
  req.roleNames = user.roles.map((role) => role.name);
  next();
});

export function requirePermission(...permissions) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Authentication required', null, 'UNAUTHORIZED'));
    if (req.roleNames.includes('Super Admin') || permissions.some((permission) => req.permissions.has(permission))) return next();
    return next(new AppError(403, 'You do not have permission to perform this action', null, 'FORBIDDEN'));
  };
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (req.roleNames?.some((role) => roles.includes(role))) return next();
    return next(new AppError(403, 'You do not have permission to perform this action', null, 'FORBIDDEN'));
  };
}
