import { afterEach, describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import app from '../src/app.js';
import { AppError, errorHandler, notFoundHandler } from '../src/middleware/error.js';

const originalNodeEnv = process.env.NODE_ENV;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

function makeApp() {
  const testApp = new Hono();
  testApp.get('/app-error', () => {
    throw new AppError(400, 'VALIDATION_ERROR', 'Email is required');
  });
  testApp.get('/boom', () => {
    throw new Error('database password leaked');
  });
  testApp.notFound(notFoundHandler);
  testApp.onError(errorHandler);
  return testApp;
}

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
});

describe('error handler', () => {
  it('returns 400 with the AppError shape', async () => {
    const res = await makeApp().request('/app-error');
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Email is required' },
    });
  });

  it('returns 500 INTERNAL_ERROR for unexpected errors', async () => {
    delete process.env.NODE_ENV;
    const res = await makeApp().request('/boom');
    expect(res.status).toBe(500);
    expect((await res.json()).error.code).toBe('INTERNAL_ERROR');
  });

  it('hides the error message in production', async () => {
    process.env.NODE_ENV = 'production';
    const res = await makeApp().request('/boom');
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Internal server error' },
    });
  });

  it('returns 404 NOT_FOUND for unknown routes on the real app', async () => {
    const res = await app.request('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });
});
