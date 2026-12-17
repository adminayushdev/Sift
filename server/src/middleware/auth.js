import jwt from 'jsonwebtoken';
import { getEnv } from '../lib/env.js';
import { AppError } from './error.js';

export const AUTH_COOKIE = 'token';

export async function requireAuth(c, next) {
  const token = c.req.header('cookie')?.match(/(?:^|;\s*)token=([^;]+)/)?.[1];
  if (!token) {
    throw new AppError(401, 'UNAUTHORIZED', 'Please log in');
  }
  try {
    const payload = jwt.verify(decodeURIComponent(token), getEnv('JWT_SECRET'));
    if (!payload || typeof payload !== 'object' || !payload.sub) {
      throw new AppError(401, 'UNAUTHORIZED', 'Session is invalid or expired');
    }
    c.set('userId', payload.sub);
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Session is invalid or expired');
  }
  await next();
}
