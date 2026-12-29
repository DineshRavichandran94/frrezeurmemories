import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Op } from 'sequelize';
import { env } from '../config/env.js';
import { sequelize } from '../config/database.js';
import { Permission, RefreshToken, Role, User } from '../models/index.js';
import { AppError } from '../utils/http.js';

const ACCESS_ISSUER = 'casting-api';
const ACCESS_AUDIENCE = 'casting-admin';
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export async function issueTokens(user, transaction = undefined) {
  const accessToken = jwt.sign({ sub: String(user.id) }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL, issuer: ACCESS_ISSUER, audience: ACCESS_AUDIENCE
  });
  const refreshToken = jwt.sign({ sub: String(user.id), jti: crypto.randomUUID() }, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.JWT_REFRESH_TTL_DAYS}d`, issuer: ACCESS_ISSUER, audience: ACCESS_AUDIENCE
  });
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_TTL_DAYS * 86400000);
  await RefreshToken.create({ userId: user.id, tokenHash: hashToken(refreshToken), expiresAt }, { transaction });
  return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: env.JWT_ACCESS_TTL };
}

export async function login(email, password) {
  const user = await User.scope('withPassword').findOne({
    where: { email: email.toLowerCase() },
    include: [{ model: Role, as: 'roles', include: [{ model: Permission, as: 'permissions', through: { attributes: [] } }] }]
  });
  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, 'Invalid email or password', null, 'INVALID_CREDENTIALS');
  }
  user.lastLoginAt = new Date();
  await user.save();
  const tokens = await issueTokens(user);
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      roles: user.roles.map((role) => role.name),
      permissions: [...new Set(user.roles.flatMap((role) => role.permissions.map((permission) => permission.key)))]
    },
    ...tokens
  };
}

export async function changePassword(userId, currentPassword, newPassword) {
  await sequelize.transaction(async (transaction) => {
    const user = await User.scope('withPassword').findByPk(userId, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });
    if (!user) throw new AppError(401, 'Account is unavailable', null, 'UNAUTHORIZED');
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new AppError(422, 'Current password is incorrect', [{ field: 'currentPassword', message: 'Current password is incorrect' }], 'VALIDATION_ERROR');
    }

    await user.update({ passwordHash: await bcrypt.hash(newPassword, 12) }, { transaction });
    await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { userId: user.id, revokedAt: null }, transaction }
    );
  });
}

export async function rotateRefreshToken(token) {
  let claims;
  try {
    claims = jwt.verify(token, env.JWT_REFRESH_SECRET, { issuer: ACCESS_ISSUER, audience: ACCESS_AUDIENCE });
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token', null, 'UNAUTHORIZED');
  }
  return sequelize.transaction(async (transaction) => {
    const stored = await RefreshToken.findOne({ where: { tokenHash: hashToken(token), revokedAt: null }, transaction, lock: transaction.LOCK.UPDATE });
    if (!stored || stored.expiresAt <= new Date() || String(stored.userId) !== String(claims.sub)) {
      throw new AppError(401, 'Refresh token has already been used or expired', null, 'UNAUTHORIZED');
    }
    const user = await User.findByPk(stored.userId, { transaction });
    if (!user || !user.isActive) throw new AppError(401, 'Account is unavailable', null, 'UNAUTHORIZED');
    await stored.update({ revokedAt: new Date() }, { transaction });
    return issueTokens(user, transaction);
  });
}

export async function revokeRefreshToken(token) {
  let claims;
  try {
    claims = jwt.verify(token, env.JWT_REFRESH_SECRET, { issuer: ACCESS_ISSUER, audience: ACCESS_AUDIENCE });
  } catch {
    return;
  }
  await RefreshToken.update(
    { revokedAt: new Date() },
    { where: { tokenHash: hashToken(token), userId: claims.sub, revokedAt: null, expiresAt: { [Op.gt]: new Date() } } }
  );
}
