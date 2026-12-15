export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function notFoundHandler(c) {
  return c.json({ error: { code: 'NOT_FOUND', message: 'Route not found' } }, 404);
}

export function errorHandler(err, c) {
  if (err instanceof AppError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }
  const message =
    process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message || 'Internal server error';
  return c.json({ error: { code: 'INTERNAL_ERROR', message } }, 500);
}
