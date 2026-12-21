import { vi } from 'vitest';

// Route table: "METHOD /path" -> { status, body } or a function returning that.
export function mockFetch(routes = {}) {
  const calls = [];
  const fn = vi.fn(async (url, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    const path = String(url).replace(/^.*\/api/, '');
    const body = options.body ? JSON.parse(options.body) : undefined;
    calls.push({ url, method, path, body, options });
    let route = routes[`${method} ${path}`];
    if (typeof route === 'function') {
      route = route({ method, path, body, options });
    }
    if (route && typeof route.then === 'function') {
      route = await route;
    }
    if (!route) {
      throw new Error(`No fetch mock for ${method} ${path}`);
    }
    const { status = 200, body: responseBody = {} } = route;
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => responseBody,
    };
  });
  vi.stubGlobal('fetch', fn);
  return { calls, fn };
}
