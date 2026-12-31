import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';
import leadOrderRoutes from './routes/lead-order.js';
import employeeRoutes from './routes/employees.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { AppError, asyncHandler, sendSuccess } from './utils/http.js';
import { swaggerDocument } from './swagger.js';
import { sequelize } from './config/database.js';

const app = express();
const origins = env.FRONTEND_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);
const uploadDirectory = path.resolve(process.cwd(), env.UPLOAD_DIR);
fs.mkdirSync(uploadDirectory, { recursive: true });

app.disable('x-powered-by');
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: env.NODE_ENV === 'production' ? undefined : false
}));

const validOrigins = [
  'https://freezeurmemories.in'
];

app.use(cors({
  origin(origin, callback) {
    if (!origin || validOrigins.includes('*') || validOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(
      new AppError(403, 'Origin is not allowed by CORS', null, 'CORS_ORIGIN_DENIED')
    );
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type', 'Idempotency-Key'],
  credentials: false,
  maxAge: 600
}));

app.use(express.json({ limit: '1mb', strict: true }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use('/uploads', express.static(uploadDirectory, {
  dotfiles: 'deny',
  index: false,
  immutable: true,
  maxAge: '7d',
  setHeaders(res) { res.setHeader('X-Content-Type-Options', 'nosniff'); }
}));

const rateLimitHandler = (_req, res) => res.status(429).json({
  success: false, message: 'Too many requests; please try again later', data: null, errors: null, code: 'RATE_LIMITED'
});
const generalLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false, handler: rateLimitHandler });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, handler: rateLimitHandler });
const bookingLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, handler: rateLimitHandler });
app.use('/api/v1', generalLimiter);
app.get('/health/live', (_req, res) => sendSuccess(res, { status: 'alive' }, 'Process is running'));
app.get('/health/ready', asyncHandler(async (_req, res) => {
  try {
    await sequelize.authenticate();
    sendSuccess(res, { status: 'ready' }, 'Database connection is ready');
  } catch {
    res.status(503).json({ success: false, message: 'Database is unavailable', data: null, errors: null, code: 'NOT_READY' });
  }
}));

app.use('/api/docs', (_req, res, next) => {
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'");
  next();
}, swaggerUi.serve, swaggerUi.setup(swaggerDocument, { explorer: true }));
app.get('/api/openapi.json', (_req, res) => res.json(swaggerDocument));
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/refresh', authLimiter);
app.use('/api/v1/bookings', bookingLimiter);
app.use('/api/v1/enquiries', bookingLimiter);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', publicRoutes);

app.use('/api/v1/admin', leadOrderRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/admin', employeeRoutes);

const webDirectory = path.resolve(process.cwd(), env.WEB_DIST_DIR);
if (fs.existsSync(path.join(webDirectory, 'index.html'))) {
  app.use(express.static(webDirectory, { index: false }));
  app.use((req, res, next) => {
    if (req.method !== 'GET' ||
      req.path.startsWith('/api/') ||
      req.path.startsWith('/health/') ||
      req.path.startsWith('/uploads/') ||
      path.extname(req.path)) {
      return next();
    }
    const entry = req.path === '/admin' || req.path.startsWith('/admin/')
      ? path.join(webDirectory, 'admin', 'index.html')
      : path.join(webDirectory, 'index.html');
    if (!fs.existsSync(entry)) return next();
    return res.sendFile(entry);
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
