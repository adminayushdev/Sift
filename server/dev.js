import 'dotenv/config';
import { serve } from '@hono/node-server';
import app from './src/app.js';
import { assertEnv } from './src/lib/env.js';

try {
  assertEnv();
} catch (err) {
  console.error(err.message);
  console.error('Copy server/.env.example to server/.env and fill all values. See docs/plans/KEYS_SETUP.md.');
  process.exit(1);
}

const port = Number(process.env.PORT || 3001);
serve({ fetch: app.fetch, port }, () => {
  console.log(`Server running on http://localhost:${port}`);
});
