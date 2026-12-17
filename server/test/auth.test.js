import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import { AUTH_COOKIE, requireAuth } from '../src/middleware/auth.js';
import { errorHandler } from '../src/middleware/error.js';

const SECRET = 'test-secret';
process.env.JWT_SECRET = SECRET;

function makeApp() {
  const app = new Hono();
  app.get('/me', requireAuth, (c) => c.json({ userId: c.get('userId') }));
  app.onError(errorHandler);
  return app;
}

const sign = (payload = { sub: 'user-123' }, opts = { expiresIn: '1h' }) =>
  jwt.sign(payload, SECRET, opts);

describe('requireAuth', () => {
  it('rejects a request without a token cookie', async () => {
    const res = await makeApp().request('/me');
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Please log in' },
    });
  });

  it('rejects an invalid token', async () => {
    const res = await makeApp().request('/me', {
      headers: { cookie: `${AUTH_COOKIE}=not-a-jwt` },
    });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an expired token', async () => {
    const token = sign({ sub: 'user-123' }, { expiresIn: -10 });
    const res = await makeApp().request('/me', {
      headers: { cookie: `${AUTH_COOKIE}=${token}` },
    });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('UNAUTHORIZED');
  });

  it('rejects a token signed with another secret', async () => {
    const token = jwt.sign({ sub: 'user-123' }, 'wrong-secret', { expiresIn: '1h' });
    const res = await makeApp().request('/me', {
      headers: { cookie: `${AUTH_COOKIE}=${token}` },
    });
    expect(res.status).toBe(401);
  });

  it('sets userId from a valid token cookie', async () => {
    const res = await makeApp().request('/me', {
      headers: { cookie: `${AUTH_COOKIE}=${sign()}` },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: 'user-123' });
  });

  it('rejects a token that has no userId', async () => {
    const token = jwt.sign({ role: 'user' }, SECRET, { expiresIn: '1h' });
    const res = await makeApp().request('/me', {
      headers: { cookie: `${AUTH_COOKIE}=${token}` },
    });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('UNAUTHORIZED');
  });

  it('finds the token when other cookies are present', async () => {
    const res = await makeApp().request('/me', {
      headers: { cookie: `theme=dark; ${AUTH_COOKIE}=${sign()}; other=1` },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ userId: 'user-123' });
  });

  it('does not match a cookie whose name only starts with token', async () => {
    const res = await makeApp().request('/me', {
      headers: { cookie: `tokenish=${sign()}` },
    });
    expect(res.status).toBe(401);
  });
});
