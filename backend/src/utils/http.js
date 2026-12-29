export class AppError extends Error {
  constructor(status, message, errors = null, code = null) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
  }
}

export function sendSuccess(res, data, message = 'OK', status = 200, extra = {}) {
  return res.status(status).json({ success: true, message, data, errors: null, ...extra });
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function pagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
}

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
        code: issue.code
      }));
      return next(new AppError(422, 'Validation failed', errors, 'VALIDATION_ERROR'));
    }
    req[source] = result.data;
    next();
  };
}
