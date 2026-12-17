import { Hono } from 'hono';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { rateLimit } from './middleware/ratelimit.js';
import health from './routes/health.js';

const app = new Hono();

app.use('/api/*', rateLimit());
app.route('/api', health);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
