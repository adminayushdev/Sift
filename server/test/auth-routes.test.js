import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import authRoutes from '../src/routes/auth.js';
import { errorHandler } from '../src/middleware/error.js';

const bareAuth = new Hono().route('/api/auth', authRoutes).onError(errorHandler);

const SECRET = 'test-secret';
process.env.JWT_SECRET = SECRET;
const originalNodeEnv = process.env.NODE_ENV;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

const state = vi.hoisted(() => ({ users: [], playlists: [] }));

vi.mock('../src/lib/db.js', () => ({ connectDb: vi.fn(async () => {}) }));

vi.mock('../src/models/User.js', () => ({
  default: {
    findOne: vi.fn(async (filter) => state.users.find((u) => u.email === filter.email) ?? null),
    findById: vi.fn(async (id) => state.users.find((u) => u.id === id) ?? null),
    create: vi.fn(async ({ email, passwordHash }) => {
      const user = {
        id: `user-${state.users.length + 1}`,
        email,
        passwordHash,
        toJSON() {
          return { id: this.id, email: this.email };
        },
      };
      state.users.push(user);
      return user;
    }),
  },
}));

vi.mock('../src/models/Playlist.js', () => ({
  default: {
    create: vi.fn(async (data) => {
      const playlist = { id: `playlist-${state.playlists.length + 1}`, ...data };
      state.playlists.push(playlist);
      return playlist;
    }),
  },
}));

const postJson = (path, body) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

const tokenCookie = (res) => {
  const raw = res.headers.get('set-cookie');
  const [pair, ...attrs] = raw.split(';').map((part) => part.trim());
  const [name, value] = pair.split('=');
  return { name, value, attrs, raw };
};

beforeEach(() => {
  state.users.length = 0;
  state.playlists.length = 0;
});

afterEach(() => {
  process.env.NODE_ENV = originalNodeEnv;
});

describe('POST /api/auth/signup', () => {
  it('creates a user with a bcrypt hash and returns 201 without the hash', async () => {
    const res = await postJson('/api/auth/signup', {
      email: 'New@Example.com',
      password: 'password123',
    });
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.user).toEqual({ id: 'user-1', email: 'new@example.com' });
    expect(state.users).toHaveLength(1);
    expect(state.users[0].email).toBe('new@example.com');
    expect(state.users[0].passwordHash).not.toBe('password123');
    expect(state.users[0].passwordHash.startsWith('$2')).toBe(true);
  });

  it('rejects a malformed email with 400', async () => {
    const res = await postJson('/api/auth/signup', {
      email: 'not-an-email',
      password: 'password123',
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('VALIDATION_ERROR');
    expect(state.users).toHaveLength(0);
  });

  it('rejects a password shorter than 8 characters with 400', async () => {
    const res = await postJson('/api/auth/signup', {
      email: 'new@example.com',
      password: 'short',
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('VALIDATION_ERROR');
    expect(state.users).toHaveLength(0);
  });

  it('rejects missing email or password with 400', async () => {
    expect((await postJson('/api/auth/signup', { email: 'new@example.com' })).status).toBe(400);
    expect((await postJson('/api/auth/signup', { password: 'password123' })).status).toBe(400);
    expect(state.users).toHaveLength(0);
  });

  it('rejects a duplicate email with 400 regardless of case', async () => {
    await postJson('/api/auth/signup', { email: 'taken@example.com', password: 'password123' });
    const res = await postJson('/api/auth/signup', {
      email: 'Taken@Example.com',
      password: 'password456',
    });
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('EMAIL_TAKEN');
    expect(state.users).toHaveLength(1);
  });

  it('creates the default Learning playlist for the new user', async () => {
    const res = await postJson('/api/auth/signup', {
      email: 'new@example.com',
      password: 'password123',
    });
    expect(res.status).toBe(201);
    expect(state.playlists).toHaveLength(1);
    expect(state.playlists[0]).toMatchObject({
      userId: 'user-1',
      name: 'Learning',
      isDefault: true,
    });
  });

  it('sets an httpOnly JWT cookie with SameSite=Lax and Path=/', async () => {
    const res = await postJson('/api/auth/signup', {
      email: 'new@example.com',
      password: 'password123',
    });
    const cookie = tokenCookie(res);
    expect(cookie.name).toBe('token');
    const payload = jwt.verify(decodeURIComponent(cookie.value), SECRET);
    expect(payload.sub).toBe('user-1');
    expect(cookie.attrs).toContain('HttpOnly');
    expect(cookie.attrs).toContain('SameSite=Lax');
    expect(cookie.attrs).toContain('Path=/');
    expect(cookie.attrs).toContain('Max-Age=604800');
    expect(cookie.attrs).not.toContain('Secure');
  });

  it('marks the cookie Secure in production', async () => {
    process.env.NODE_ENV = 'production';
    const body = JSON.stringify({ email: 'new@example.com', password: 'password123' });
    const res = await bareAuth.request('/api/auth/signup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });
    expect(res.status).toBe(201);
    expect(tokenCookie(res).attrs).toContain('Secure');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await postJson('/api/auth/signup', { email: 'new@example.com', password: 'password123' });
  });

  it('returns the user and sets a token cookie for valid credentials', async () => {
    const res = await postJson('/api/auth/login', {
      email: 'New@Example.com',
      password: 'password123',
    });
    expect(res.status).toBe(200);
    expect((await res.json()).user).toEqual({ id: 'user-1', email: 'new@example.com' });
    const cookie = tokenCookie(res);
    expect(cookie.name).toBe('token');
    expect(jwt.verify(decodeURIComponent(cookie.value), SECRET).sub).toBe('user-1');
    expect(cookie.attrs).toContain('HttpOnly');
  });

  it('rejects a wrong password with 401 and sets no cookie', async () => {
    const res = await postJson('/api/auth/login', {
      email: 'new@example.com',
      password: 'wrong-password',
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' },
    });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('rejects an unknown email with the same 401 as a wrong password', async () => {
    const res = await postJson('/api/auth/login', {
      email: 'nobody@example.com',
      password: 'password123',
    });
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' },
    });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('rejects a malformed email or missing password with 400', async () => {
    expect(
      (await postJson('/api/auth/login', { email: 'bad', password: 'password123' })).status,
    ).toBe(400);
    expect(
      (await postJson('/api/auth/login', { email: 'new@example.com' })).status,
    ).toBe(400);
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the token cookie and returns ok', async () => {
    const res = await postJson('/api/auth/logout', {});
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const cookie = tokenCookie(res);
    expect(cookie.name).toBe('token');
    expect(cookie.value).toBe('');
    expect(cookie.attrs).toContain('Max-Age=0');
    expect(cookie.attrs).toContain('Path=/');
    expect(cookie.attrs).toContain('HttpOnly');
  });
});

describe('GET /api/auth/me', () => {
  const sessionCookie = (sub) => `token=${jwt.sign({ sub }, SECRET, { expiresIn: '1h' })}`;

  beforeEach(async () => {
    await postJson('/api/auth/signup', { email: 'new@example.com', password: 'password123' });
  });

  it('returns the current user without the password hash', async () => {
    const res = await app.request('/api/auth/me', {
      headers: { cookie: sessionCookie('user-1') },
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: { id: 'user-1', email: 'new@example.com' } });
  });

  it('returns 401 when logged out', async () => {
    const res = await app.request('/api/auth/me');
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Please log in' },
    });
  });

  it('returns 401 when the token user no longer exists', async () => {
    const res = await app.request('/api/auth/me', {
      headers: { cookie: sessionCookie('user-999') },
    });
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe('UNAUTHORIZED');
  });
});

describe('malformed JSON bodies', () => {
  it('returns 400 INVALID_JSON on signup and login', async () => {
    for (const path of ['/api/auth/signup', '/api/auth/login']) {
      const res = await app.request(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{not valid json',
      });
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({
        error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON' },
      });
    }
  });
});
