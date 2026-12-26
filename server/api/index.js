import app from '../src/app.js';
import { assertEnv } from '../src/lib/env.js';

assertEnv();

export default {
  fetch(request) {
    return app.fetch(request);
  },
};
