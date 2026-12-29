import { AppError } from '../utils/http.js';

export function notFound(req, _res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.path}`, null, 'NOT_FOUND'));
}

export function errorHandler(error, _req, res, _next) {
  let status = error.status || 500;
  let message = error.message || 'Internal server error';
  let errors = error.errors || null;
  let code = error.code || null;

  if (error.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body contains invalid JSON';
    code = 'BAD_REQUEST';
  } else if (error.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
    code = 'PAYLOAD_TOO_LARGE';
  } else if (error.name === 'ZodError') {
    status = 422;
    message = 'Validation failed';
    errors = error.issues?.map((issue) => ({ field: issue.path.join('.'), message: issue.message, code: issue.code })) || null;
    code = 'VALIDATION_ERROR';
  } else if (error.name === 'SequelizeUniqueConstraintError') {
    status = 409;
    message = 'A record with these details already exists';
    errors = error.errors?.map(({ path, message: detail }) => ({ field: path, message: detail })) || null;
    code = 'CONFLICT';
  } else if (error.name === 'SequelizeForeignKeyConstraintError') {
    status = 409;
    message = 'The record is referenced by other data and cannot be removed';
    code = 'CONFLICT';
  } else if (error.name === 'SequelizeValidationError') {
    status = 422;
    message = 'The supplied data is invalid';
    errors = error.errors?.map(({ path, message: detail }) => ({ field: path, message: detail })) || null;
    code = 'VALIDATION_ERROR';
  } else if (error.name === 'MulterError') {
    status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds the configured size limit' : 'Upload rejected';
    code = 'UPLOAD_ERROR';
  } else if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
    status = 401;
    message = 'Invalid or expired authentication token';
    code = 'UNAUTHORIZED';
  }

  if (!(error instanceof AppError) && status === 500) console.error(error);
  return res.status(status).json({
    success: false,
    message: status === 500 && process.env.NODE_ENV === 'production' ? 'Internal server error' : message,
    data: null,
    errors,
    ...(code ? { code } : {})
  });
}
