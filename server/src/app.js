import { Hono } from 'hono';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { rateLimit } from './middleware/ratelimit.js';
import auth from './routes/auth.js';
import health from './routes/health.js';
import videos from './routes/videos.js';

const app = new Hono();

app.use('/api/*', rateLimit());
app.route('/api/auth', auth);
app.route('/api/videos', videos);
app.route('/api', health);

app.notFound(notFoundHandler);
app.onError(errorHandler);

export default app;
