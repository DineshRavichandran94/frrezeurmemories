import dotenv from 'dotenv';
import { z } from 'zod';

const environment = process.env.NODE_ENV || 'development';
dotenv.config({ path: `.env.${environment}` });
dotenv.config({ path: '.env' });

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  API_BASE_URL: z.string().url().default('http://localhost:4000'),
  FRONTEND_ORIGIN: z.string().default('http://localhost:5173,http://localhost:5174'),
  DB_HOST: z.string().default('127.0.0.1'),
  DB_PORT: z.coerce.number().int().positive().default(3306),
  DB_NAME: z.string().default('freeze'),
  DB_USER: z.string().default('root'),
  DB_PASSWORD: z.string().default(''),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_TTL: z.string().regex(/^\d+[smhd]?$/).default('15m'),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  BOOTSTRAP_ADMIN_EMAIL: z.string().email().optional(),
  BOOTSTRAP_ADMIN_PASSWORD: z.string().min(12).refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Must be at most 72 UTF-8 bytes for bcrypt').optional(),
  BOOTSTRAP_ADMIN_NAME: z.string().default('Super Admin'),
  UPLOAD_DIR: z.string().default('storage/uploads'),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(10),
  STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
  WEB_DIST_DIR: z.string().default('../dist'),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  S3_ENDPOINT: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional()
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.issues.map((issue) => issue.path.join('.') + ' ' + issue.message).join('; ')}`);
}
if (parsed.data.NODE_ENV === 'production' &&
  (parsed.data.JWT_ACCESS_SECRET.includes('replace-with') || parsed.data.JWT_REFRESH_SECRET.includes('replace-with'))) {
  throw new Error('Production JWT secrets must be replaced with strong, unique values.');
}
if (parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET) {
  throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different values.');
}
if (parsed.data.NODE_ENV === 'production' && parsed.data.BOOTSTRAP_ADMIN_PASSWORD &&
  ['change-this-on-first-deployment', 'change-me', 'replace-with'].some((placeholder) => parsed.data.BOOTSTRAP_ADMIN_PASSWORD.toLowerCase().includes(placeholder))) {
  throw new Error('Replace the example bootstrap administrator password before production seeding.');
}
if (parsed.data.NODE_ENV === 'production' && (
  parsed.data.DB_USER.toLowerCase() === 'root' ||
  parsed.data.DB_USER.toLowerCase().includes('replace-with') ||
  !parsed.data.DB_PASSWORD ||
  parsed.data.DB_PASSWORD.toLowerCase().includes('change-me') ||
  parsed.data.DB_PASSWORD.toLowerCase().includes('replace-with') ||
  parsed.data.DB_HOST.toLowerCase().includes('replace-with') ||
  ['localhost', '127.0.0.1'].includes(new URL(parsed.data.API_BASE_URL).hostname) ||
  parsed.data.FRONTEND_ORIGIN.toLowerCase().includes('localhost')
)) {
  throw new Error('Configure production database credentials, API_BASE_URL, and FRONTEND_ORIGIN.');
}
if (Boolean(parsed.data.BOOTSTRAP_ADMIN_EMAIL) !== Boolean(parsed.data.BOOTSTRAP_ADMIN_PASSWORD)) {
  throw new Error('Set both BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD to bootstrap an administrator.');
}

export const env = parsed.data;
