import { handle } from 'hono/vercel';
import app from '../src/app.js';
import { assertEnv } from '../src/lib/env.js';

assertEnv();

export default handle(app);
