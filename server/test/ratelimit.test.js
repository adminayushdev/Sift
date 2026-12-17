import { afterEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { rateLimit } from '../src/middleware/ratelimit.js';
import { errorHandler } from '../src/middleware/error.js';

delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

const originalNodeEnv = process.env.NODE_ENV;

function makeApp() {
  const app = new Hono();
  app.use('/api/*', rateLimit());
  app.get('/api/ping', (c) => c.json({ ok: true }));
  app.onError(errorHandler);
  return app;
}

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
});

describe('rateLimit without Upstash config', () => {
  it('lets requests through outside production', async () => {
    delete process.env.NODE_ENV;
    const res = await makeApp().request('/api/ping');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('fails closed with 503 in production', async () => {
    process.env.NODE_ENV = 'production';
    const res = await makeApp().request('/api/ping');
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe('RATE_LIMIT_UNAVAILABLE');
  });
});
