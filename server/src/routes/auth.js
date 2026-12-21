import { Hono } from 'hono';
import { deleteCookie, setCookie } from 'hono/cookie';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { connectDb } from '../lib/db.js';
import { getEnv, isProduction } from '../lib/env.js';
import { parseInput, readJson } from '../lib/validate.js';
import { AUTH_COOKIE, requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import User from '../models/User.js';
import Playlist from '../models/Playlist.js';

const auth = new Hono();
const BCRYPT_ROUNDS = 10;
const SESSION_SECONDS = 60 * 60 * 24 * 7;

function setAuthCookie(c, userId) {
  const token = jwt.sign({ sub: userId }, getEnv('JWT_SECRET'), { expiresIn: SESSION_SECONDS });
  setCookie(c, AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isProduction(),
    path: '/',
    maxAge: SESSION_SECONDS,
  });
}

const signupSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be 72 characters or fewer'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

auth.post('/signup', async (c) => {
  const input = parseInput(signupSchema, await readJson(c));
  const email = input.email.toLowerCase();
  await connectDb();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(400, 'EMAIL_TAKEN', 'An account with this email already exists');
  }
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({ email, passwordHash });
  await Playlist.create({ userId: user.id, name: 'Learning', isDefault: true });
  setAuthCookie(c, user.id);
  return c.json({ user: user.toJSON() }, 201);
});

auth.post('/login', async (c) => {
  const input = parseInput(loginSchema, await readJson(c));
  const email = input.email.toLowerCase();
  await connectDb();
  const user = await User.findOne({ email });
  const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
  if (!valid) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  setAuthCookie(c, user.id);
  return c.json({ user: user.toJSON() });
});

auth.get('/me', requireAuth, async (c) => {
  await connectDb();
  const user = await User.findById(c.get('userId'));
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'Session is invalid or expired');
  }
  return c.json({ user: user.toJSON() });
});

auth.post('/logout', (c) => {
  deleteCookie(c, AUTH_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: isProduction(),
  });
  return c.json({ ok: true });
});

export default auth;
