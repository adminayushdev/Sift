import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { hasEnv, isProduction } from '../lib/env.js';
import { AppError } from './error.js';

function makeLimiter(prefix, tokens, window) {
  if (!hasEnv('UPSTASH_REDIS_REST_URL') || !hasEnv('UPSTASH_REDIS_REST_TOKEN')) {
    return null;
  }
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
  const limiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(tokens, window),
    prefix,
  });
  return limiter;
}

let generalLimiter;
let authLimiter;

function getClientIp(c) {
  return (
    c.req.header('x-forwarded-for')?.split(',')[0].trim() ||
    c.req.header('x-real-ip') ||
    'unknown'
  );
}

// General API limit: 100 requests/min per IP. Auth limit: 10 requests/min per IP.
export function rateLimit() {
  return async (c, next) => {
    if (!generalLimiter && hasEnv('UPSTASH_REDIS_REST_URL')) {
      generalLimiter = makeLimiter('rl:general', 100, '1 m');
    }
    if (!authLimiter && hasEnv('UPSTASH_REDIS_REST_URL')) {
      authLimiter = makeLimiter('rl:auth', 10, '1 m');
    }
    if (!generalLimiter) {
      if (isProduction()) {
        throw new AppError(503, 'RATE_LIMIT_UNAVAILABLE', 'Service is not ready');
      }
      return next();
    } else {
      const limiter = c.req.path.startsWith('/api/auth/') ? authLimiter : generalLimiter;
      const { success } = await limiter.limit(getClientIp(c));
      if (!success) {
        throw new AppError(429, 'RATE_LIMITED', 'Too many requests. Please try again later.');
      }
    }
    await next();
  };
}
