import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from './api.js';

afterEach(() => vi.unstubAllGlobals());

describe('apiFetch', () => {
  it('turns a network failure into a friendly error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(apiFetch('/videos')).rejects.toMatchObject({
      message: 'Could not connect. Check your connection and try again.',
      code: 'NETWORK_ERROR',
      status: 0,
    });
  });

  it('keeps the server error code, message, and status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        json: async () => ({ error: { code: 'VALIDATION_ERROR', message: 'Bad input' } }),
      }),
    );
    await expect(apiFetch('/videos')).rejects.toMatchObject({
      message: 'Bad input',
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });
});
