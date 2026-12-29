import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { S3Client, DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../config/env.js';
import { AppError } from '../utils/http.js';

const uploadDirectory = path.resolve(process.cwd(), env.UPLOAD_DIR);
const s3 = env.STORAGE_DRIVER === 's3'
  ? new S3Client({
      region: env.S3_REGION || 'us-east-1',
      endpoint: env.S3_ENDPOINT || undefined,
      forcePathStyle: Boolean(env.S3_ENDPOINT),
      credentials: env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY }
        : undefined
    })
  : null;

if (env.STORAGE_DRIVER === 's3' && !env.S3_BUCKET) throw new Error('S3_BUCKET is required when STORAGE_DRIVER=s3');

const extensions = new Map([
  ['image/jpeg', '.jpg'], ['image/png', '.png'], ['image/webp', '.webp'], ['image/gif', '.gif'],
  ['video/mp4', '.mp4'], ['video/webm', '.webm'], ['application/pdf', '.pdf']
]);

export function validateUpload(file) {
  if (!file || !extensions.has(file.mimetype)) throw new AppError(415, 'Unsupported file type', [{ field: 'file', message: 'Upload a JPEG, PNG, WebP, GIF, MP4, WebM, or PDF file' }], 'UNSUPPORTED_MEDIA_TYPE');
  const bytes = file.buffer;
  const signatures = {
    'image/jpeg': bytes?.[0] === 0xff && bytes?.[1] === 0xd8 && bytes?.[2] === 0xff,
    'image/png': bytes?.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/webp': bytes?.toString('ascii', 0, 4) === 'RIFF' && bytes?.toString('ascii', 8, 12) === 'WEBP',
    'image/gif': ['GIF87a', 'GIF89a'].includes(bytes?.toString('ascii', 0, 6)),
    'application/pdf': bytes?.toString('ascii', 0, 5) === '%PDF-',
    'video/mp4': bytes?.toString('ascii', 4, 8) === 'ftyp',
    'video/webm': bytes?.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
  };
  if (!signatures[file.mimetype]) throw new AppError(415, 'File content does not match its declared type', [{ field: 'file', message: 'The file contents do not match the selected media type' }], 'INVALID_FILE_CONTENT');
}

export async function saveUpload(file) {
  validateUpload(file);
  const key = `${crypto.randomUUID()}${extensions.get(file.mimetype)}`;
  if (env.STORAGE_DRIVER === 's3') {
    await s3.send(new PutObjectCommand({
      Bucket: env.S3_BUCKET, Key: key, Body: file.buffer, ContentType: file.mimetype,
      ServerSideEncryption: 'AES256'
    }));
    return { key, url: `${env.API_BASE_URL}/api/v1/media/${encodeURIComponent(key)}` };
  }
  await fs.mkdir(uploadDirectory, { recursive: true });
  const filePath = path.join(uploadDirectory, key);
  await fs.writeFile(filePath, file.buffer, { flag: 'wx', mode: 0o640 });
  return { key, url: `${env.API_BASE_URL}/uploads/${key}` };
}

export async function resolveUpload(key) {
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4|webm|pdf)$/.test(key)) throw new AppError(404, 'Media not found', null, 'NOT_FOUND');
  if (env.STORAGE_DRIVER === 's3') return getSignedUrl(s3, new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), { expiresIn: 300 });
  return `/uploads/${key}`;
}

export async function deleteUpload(key) {
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp|gif|mp4|webm|pdf)$/.test(key)) throw new AppError(422, 'Invalid storage key');
  if (env.STORAGE_DRIVER === 's3') {
    await s3.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
  } else {
    await fs.unlink(path.join(uploadDirectory, key)).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}
