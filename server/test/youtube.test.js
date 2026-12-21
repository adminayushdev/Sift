import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchOEmbed, parseYouTubeId } from '../src/lib/youtube.js';

const ID = 'dQw4w9WgXcQ';

describe('parseYouTubeId', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=10s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?t=5`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])('extracts the id from %s', (url) => {
    expect(parseYouTubeId(url)).toBe(ID);
  });

  it.each([
    ['empty', ''],
    ['plain text', 'hello'],
    ['another site', 'https://vimeo.com/12345'],
    ['wrong host', `https://evil.com/watch?v=${ID}`],
    ['javascript url', 'javascript:alert(1)'],
    ['missing v', 'https://www.youtube.com/watch'],
    ['short id', 'https://www.youtube.com/watch?v=short'],
    ['bad characters', 'https://youtu.be/dQw4w9WgXc!'],
    ['channel page', 'https://www.youtube.com/channel/abc'],
  ])('rejects %s', (_, url) => {
    expect(parseYouTubeId(url)).toBeNull();
  });

  it('rejects non-string input', () => {
    expect(parseYouTubeId(null)).toBeNull();
    expect(parseYouTubeId(undefined)).toBeNull();
    expect(parseYouTubeId(123)).toBeNull();
  });
});

describe('fetchOEmbed', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns the title and thumbnail from YouTube oEmbed', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        title: 'Learn JS',
        thumbnail_url: `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`,
      }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(fetchOEmbed(ID)).resolves.toEqual({
      title: 'Learn JS',
      thumbnail: `https://i.ytimg.com/vi/${ID}/hqdefault.jpg`,
    });
    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${ID}`,
      )}&format=json`,
    );
  });

  it('throws VIDEO_UNAVAILABLE when oEmbed returns an error status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404, json: async () => ({}) })));
    await expect(fetchOEmbed(ID)).rejects.toMatchObject({
      status: 400,
      code: 'VIDEO_UNAVAILABLE',
    });
  });

  it('throws VIDEO_UNAVAILABLE when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('network down'))));
    await expect(fetchOEmbed(ID)).rejects.toMatchObject({
      status: 400,
      code: 'VIDEO_UNAVAILABLE',
    });
  });

  it('throws VIDEO_UNAVAILABLE when title or thumbnail is missing', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ title: 'x' }) })));
    await expect(fetchOEmbed(ID)).rejects.toMatchObject({ code: 'VIDEO_UNAVAILABLE' });
  });
});
