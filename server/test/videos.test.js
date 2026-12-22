import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

const SECRET = 'test-secret';
process.env.JWT_SECRET = SECRET;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

const h = vi.hoisted(() => {
  const state = { videos: [], playlists: [], notes: [], clock: 0 };
  const oid = (n) => `64b00000000000000000${String(n).padStart(4, '0')}`;
  const matches = (doc, filter) =>
    Object.entries(filter || {}).every(([key, value]) => String(doc[key]) === String(value));

  const makeVideo = (data) => {
    state.clock += 1;
    const id = data.id || oid(300 + state.clock);
    return {
      _id: id,
      id,
      userId: data.userId,
      youtubeId: data.youtubeId,
      url: data.url,
      title: data.title,
      thumbnail: data.thumbnail,
      watched: data.watched ?? false,
      progress: data.progress ?? 0,
      duration: data.duration ?? 0,
      createdAt: data.createdAt ?? new Date(2026, 0, 1, 0, 0, state.clock),
      toJSON() {
        return {
          id: this.id,
          youtubeId: this.youtubeId,
          url: this.url,
          title: this.title,
          thumbnail: this.thumbnail,
          watched: this.watched,
          progress: this.progress,
          duration: this.duration,
        };
      },
      async save() {},
    };
  };

  const makePlaylist = (data) => {
    state.clock += 1;
    const id = data.id || oid(400 + state.clock);
    return {
      _id: id,
      id,
      userId: data.userId,
      name: data.name,
      isDefault: data.isDefault ?? false,
      videos: [...(data.videos || [])],
      async save() {},
    };
  };

  return { state, oid, matches, makeVideo, makePlaylist };
});

const { state, oid, matches, makeVideo, makePlaylist } = h;

vi.mock('../src/lib/db.js', () => ({ connectDb: vi.fn(async () => {}) }));

vi.mock('../src/models/Video.js', () => ({
  default: {
    find: vi.fn((filter = {}) => ({
      sort: vi.fn(async (spec) => {
        const list = state.videos.filter((video) => matches(video, filter));
        const [key, direction] = Object.entries(spec)[0];
        return [...list].sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * direction);
      }),
    })),
    create: vi.fn(async (data) => {
      const video = makeVideo(data);
      state.videos.push(video);
      return video;
    }),
    findOne: vi.fn(async (filter) => state.videos.find((video) => matches(video, filter)) ?? null),
    findOneAndDelete: vi.fn(async (filter) => {
      const index = state.videos.findIndex((video) => matches(video, filter));
      return index === -1 ? null : state.videos.splice(index, 1)[0];
    }),
  },
}));

vi.mock('../src/models/Playlist.js', () => ({
  default: {
    find: vi.fn(async (filter = {}) => state.playlists.filter((playlist) => matches(playlist, filter))),
    findOne: vi.fn(
      async (filter) => state.playlists.find((playlist) => matches(playlist, filter)) ?? null,
    ),
    create: vi.fn(async (data) => {
      const playlist = makePlaylist(data);
      state.playlists.push(playlist);
      return playlist;
    }),
    updateMany: vi.fn(async (filter, update) => {
      const pull = update?.$pull?.videos;
      for (const playlist of state.playlists.filter((p) => matches(p, filter))) {
        if (pull !== undefined) {
          playlist.videos = playlist.videos.filter((id) => String(id) !== String(pull));
        }
      }
    }),
  },
}));

vi.mock('../src/models/Note.js', () => ({
  default: {
    deleteMany: vi.fn(async (filter) => {
      for (let i = state.notes.length - 1; i >= 0; i -= 1) {
        if (matches(state.notes[i], filter)) {
          state.notes.splice(i, 1);
        }
      }
    }),
  },
}));

const USER1 = oid(101);
const USER2 = oid(102);
const THUMB = 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg';

const cookieFor = (userId) => `token=${jwt.sign({ sub: userId }, SECRET, { expiresIn: '1h' })}`;

const postJson = (path, body, userId) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(userId ? { cookie: cookieFor(userId) } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const patch = (path, userId) =>
  app.request(path, { method: 'PATCH', headers: userId ? { cookie: cookieFor(userId) } : {} });

const patchJson = (path, body, userId) =>
  app.request(path, {
    method: 'PATCH',
    headers: {
      'content-type': 'application/json',
      ...(userId ? { cookie: cookieFor(userId) } : {}),
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const remove = (path, userId) =>
  app.request(path, { method: 'DELETE', headers: userId ? { cookie: cookieFor(userId) } : {} });

const get = (path, userId) =>
  app.request(path, { headers: userId ? { cookie: cookieFor(userId) } : {} });

function stubOEmbed({ title = 'Learn JS', thumbnail = THUMB, ok = true } = {}) {
  const fetchMock = vi.fn(async () => ({
    ok,
    status: ok ? 200 : 404,
    json: async () => (ok ? { title, thumbnail_url: thumbnail } : {}),
  }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function seedPlaylist(data) {
  const playlist = makePlaylist(data);
  state.playlists.push(playlist);
  return playlist;
}

function seedVideo(data) {
  const video = makeVideo(data);
  state.videos.push(video);
  return video;
}

beforeEach(() => {
  state.videos.length = 0;
  state.playlists.length = 0;
  state.notes.length = 0;
  state.clock = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('POST /api/videos', () => {
  it('creates a video from a YouTube link and adds it to Learning by default', async () => {
    const learning = seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });
    stubOEmbed();

    const res = await postJson('/api/videos', { url: 'https://youtu.be/dQw4w9WgXcQ' }, USER1);

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.video).toMatchObject({
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
      watched: false,
      playlistIds: [learning.id],
    });
    expect(body.video.id).toBeTruthy();
    expect(state.videos).toHaveLength(1);
    expect(state.videos[0].userId).toBe(USER1);
    expect(learning.videos).toEqual([body.video.id]);
  });

  it('creates Learning when the user has no default playlist yet', async () => {
    stubOEmbed();
    const res = await postJson('/api/videos', { url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }, USER1);
    expect(res.status).toBe(201);
    expect(state.playlists).toHaveLength(1);
    expect(state.playlists[0]).toMatchObject({ userId: USER1, name: 'Learning', isDefault: true });
  });

  it('rejects a non-YouTube link with 400 and does not call oEmbed or save', async () => {
    const fetchMock = stubOEmbed();
    const res = await postJson('/api/videos', { url: 'https://vimeo.com/12345' }, USER1);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: { code: 'INVALID_YOUTUBE_URL', message: 'Enter a valid YouTube link' },
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.videos).toHaveLength(0);
  });

  it('rejects a malformed YouTube link with 400', async () => {
    const fetchMock = stubOEmbed();
    const res = await postJson('/api/videos', { url: 'https://www.youtube.com/watch?v=short' }, USER1);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('INVALID_YOUTUBE_URL');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(state.videos).toHaveLength(0);
  });

  it('returns a clear error and saves nothing when oEmbed fails', async () => {
    seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });
    stubOEmbed({ ok: false });
    const res = await postJson('/api/videos', { url: 'https://youtu.be/dQw4w9WgXcQ' }, USER1);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('VIDEO_UNAVAILABLE');
    expect(state.videos).toHaveLength(0);
    expect(state.playlists[0].videos).toEqual([]);
  });

  it('adds the video to a chosen playlist', async () => {
    const math = seedPlaylist({ userId: USER1, name: 'Math' });
    stubOEmbed();
    const res = await postJson(
      '/api/videos',
      { url: 'https://youtu.be/dQw4w9WgXcQ', playlistId: math.id },
      USER1,
    );
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.video.playlistIds).toEqual([math.id]);
    expect(math.videos).toEqual([body.video.id]);
  });

  it('rejects a playlist that belongs to another user with 404 and saves nothing', async () => {
    const otherPlaylist = seedPlaylist({ userId: USER2, name: 'Math' });
    stubOEmbed();
    const res = await postJson(
      '/api/videos',
      { url: 'https://youtu.be/dQw4w9WgXcQ', playlistId: otherPlaylist.id },
      USER1,
    );
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe('NOT_FOUND');
    expect(state.videos).toHaveLength(0);
    expect(otherPlaylist.videos).toEqual([]);
  });

  it('returns 400 INVALID_JSON on malformed JSON', async () => {
    const res = await postJson('/api/videos', '{not json', USER1);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('INVALID_JSON');
  });
});

describe('GET /api/videos', () => {
  it('returns only the current user videos, newest first, with playlist ids', async () => {
    const first = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'First',
      thumbnail: THUMB,
      createdAt: new Date('2026-01-01'),
    });
    const second = seedVideo({
      userId: USER1,
      youtubeId: 'aaaaaaaaaaa',
      url: 'https://youtu.be/aaaaaaaaaaa',
      title: 'Second',
      thumbnail: THUMB,
      createdAt: new Date('2026-01-03'),
    });
    seedVideo({
      userId: USER2,
      youtubeId: 'bbbbbbbbbbb',
      url: 'https://youtu.be/bbbbbbbbbbb',
      title: 'Other user',
      thumbnail: THUMB,
      createdAt: new Date('2026-01-04'),
    });
    const learning = seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true, videos: [first.id] });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [first.id, second.id] });
    seedPlaylist({ userId: USER2, name: 'Other', videos: [first.id] });

    const res = await get('/api/videos', USER1);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.videos.map((v) => v.title)).toEqual(['Second', 'First']);
    const byTitle = Object.fromEntries(body.videos.map((v) => [v.title, v]));
    expect(byTitle.First.playlistIds.sort()).toEqual([learning.id, math.id].sort());
    expect(byTitle.Second.playlistIds).toEqual([math.id]);
  });
});

describe('PATCH /api/videos/:id/watch', () => {
  it('toggles watched on an own video', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
    });

    const on = await patch(`/api/videos/${video.id}/watch`, USER1);
    expect(on.status).toBe(200);
    expect((await on.json()).video.watched).toBe(true);
    expect(video.watched).toBe(true);

    const off = await patch(`/api/videos/${video.id}/watch`, USER1);
    expect(off.status).toBe(200);
    expect((await off.json()).video.watched).toBe(false);
    expect(video.watched).toBe(false);
  });

  it("returns 404 for another user's video and leaves it unchanged", async () => {
    const video = seedVideo({
      userId: USER2,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Other',
      thumbnail: THUMB,
    });
    const res = await patch(`/api/videos/${video.id}/watch`, USER1);
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe('NOT_FOUND');
    expect(video.watched).toBe(false);
  });

  it('returns 404 for an unknown or malformed id', async () => {
    expect((await patch(`/api/videos/${oid(999)}/watch`, USER1)).status).toBe(404);
    expect((await patch('/api/videos/not-an-id/watch', USER1)).status).toBe(404);
  });
});

describe('DELETE /api/videos/:id', () => {
  it('deletes the video, its notes, and its links in all playlists', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
    });
    const keep = seedVideo({
      userId: USER1,
      youtubeId: 'aaaaaaaaaaa',
      url: 'https://youtu.be/aaaaaaaaaaa',
      title: 'Keep me',
      thumbnail: THUMB,
    });
    state.notes.push(
      { userId: USER1, videoId: video.id, text: 'mine' },
      { userId: USER1, videoId: keep.id, text: 'keep' },
    );
    const learning = seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true, videos: [video.id] });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [video.id, keep.id] });

    const res = await remove(`/api/videos/${video.id}`, USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(state.videos.map((v) => v.id)).toEqual([keep.id]);
    expect(state.notes.map((n) => n.text)).toEqual(['keep']);
    expect(learning.videos).toEqual([]);
    expect(math.videos).toEqual([keep.id]);
  });

  it("returns 404 for another user's video and deletes nothing", async () => {
    const video = seedVideo({
      userId: USER2,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Other',
      thumbnail: THUMB,
    });
    const playlist = seedPlaylist({ userId: USER2, name: 'Learning', isDefault: true, videos: [video.id] });
    state.notes.push({ userId: USER2, videoId: video.id, text: 'other note' });

    const res = await remove(`/api/videos/${video.id}`, USER1);

    expect(res.status).toBe(404);
    expect(state.videos).toHaveLength(1);
    expect(state.notes).toHaveLength(1);
    expect(playlist.videos).toEqual([video.id]);
  });
});

describe('GET /api/videos/:id', () => {
  it('returns an own video with progress, duration, watched, and playlist ids', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
      progress: 42,
      duration: 600,
    });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [video.id],
    });

    const res = await get(`/api/videos/${video.id}`, USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      video: {
        id: video.id,
        youtubeId: 'dQw4w9WgXcQ',
        url: 'https://youtu.be/dQw4w9WgXcQ',
        title: 'Learn JS',
        thumbnail: THUMB,
        watched: false,
        progress: 42,
        duration: 600,
        playlistIds: [learning.id],
      },
    });
  });

  it("returns 404 for another user's video, an unknown id, or a malformed id", async () => {
    const other = seedVideo({
      userId: USER2,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Other',
      thumbnail: THUMB,
    });
    expect((await get(`/api/videos/${other.id}`, USER1)).status).toBe(404);
    expect((await get(`/api/videos/${oid(999)}`, USER1)).status).toBe(404);
    expect((await get('/api/videos/not-an-id', USER1)).status).toBe(404);
  });
});

describe('PATCH /api/videos/:id/progress', () => {
  it('saves progress and duration for an own video', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
    });

    const res = await patchJson(`/api/videos/${video.id}/progress`, { progress: 120, duration: 600 }, USER1);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.video).toMatchObject({ id: video.id, progress: 120, duration: 600, watched: false });
    expect(video.progress).toBe(120);
    expect(video.duration).toBe(600);
    expect(video.watched).toBe(false);
  });

  it('auto-marks the video watched at 95% or more', async () => {
    const at95 = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'At 95',
      thumbnail: THUMB,
    });
    const below = seedVideo({
      userId: USER1,
      youtubeId: 'aaaaaaaaaaa',
      url: 'https://youtu.be/aaaaaaaaaaa',
      title: 'Below 95',
      thumbnail: THUMB,
    });

    const hit = await patchJson(`/api/videos/${at95.id}/progress`, { progress: 570, duration: 600 }, USER1);
    expect(hit.status).toBe(200);
    expect((await hit.json()).video.watched).toBe(true);
    expect(at95.watched).toBe(true);

    const miss = await patchJson(`/api/videos/${below.id}/progress`, { progress: 569, duration: 600 }, USER1);
    expect(miss.status).toBe(200);
    expect((await miss.json()).video.watched).toBe(false);
    expect(below.watched).toBe(false);
  });

  it('uses the saved duration when duration is omitted', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
      duration: 600,
    });

    const res = await patchJson(`/api/videos/${video.id}/progress`, { progress: 580 }, USER1);

    expect(res.status).toBe(200);
    expect((await res.json()).video).toMatchObject({ progress: 580, duration: 600, watched: true });
  });

  it('keeps a watched video watched when progress is saved lower later', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
      watched: true,
      duration: 600,
    });

    const res = await patchJson(`/api/videos/${video.id}/progress`, { progress: 100 }, USER1);

    expect(res.status).toBe(200);
    expect((await res.json()).video).toMatchObject({ progress: 100, watched: true });
  });

  it('clamps progress above the duration to the duration', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
    });

    const res = await patchJson(`/api/videos/${video.id}/progress`, { progress: 900, duration: 600 }, USER1);

    expect(res.status).toBe(200);
    expect((await res.json()).video).toMatchObject({ progress: 600, duration: 600, watched: true });
    expect(video.progress).toBe(600);
  });

  it('rejects a missing, negative, or out-of-range progress or duration with 400', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
      progress: 10,
    });
    const badBodies = [
      {},
      { progress: -1 },
      { progress: 86401 },
      { progress: 'abc' },
      { progress: 10, duration: -5 },
      { progress: 10, duration: 86401 },
    ];
    for (const body of badBodies) {
      const res = await patchJson(`/api/videos/${video.id}/progress`, body, USER1);
      expect(res.status).toBe(400);
      expect((await res.json()).error.code).toBe('VALIDATION_ERROR');
    }
    expect(video.progress).toBe(10);
  });

  it('returns 400 INVALID_JSON on malformed JSON', async () => {
    const video = seedVideo({
      userId: USER1,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Learn JS',
      thumbnail: THUMB,
    });
    const res = await patchJson(`/api/videos/${video.id}/progress`, '{not json', USER1);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('INVALID_JSON');
  });

  it("returns 404 for another user's video and leaves it unchanged", async () => {
    const video = seedVideo({
      userId: USER2,
      youtubeId: 'dQw4w9WgXcQ',
      url: 'https://youtu.be/dQw4w9WgXcQ',
      title: 'Other',
      thumbnail: THUMB,
    });
    const res = await patchJson(`/api/videos/${video.id}/progress`, { progress: 100, duration: 600 }, USER1);
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe('NOT_FOUND');
    expect(video.progress).toBe(0);
    expect(video.duration).toBe(0);
    expect(video.watched).toBe(false);
  });

  it('returns 404 for an unknown or malformed id', async () => {
    expect(
      (await patchJson(`/api/videos/${oid(999)}/progress`, { progress: 10 }, USER1)).status,
    ).toBe(404);
    expect((await patchJson('/api/videos/not-an-id/progress', { progress: 10 }, USER1)).status).toBe(
      404,
    );
  });
});

describe('video route auth', () => {
  it('returns 401 without a login cookie', async () => {
    const videoId = oid(1);
    const requests = [
      get('/api/videos'),
      get(`/api/videos/${videoId}`),
      postJson('/api/videos', { url: 'https://youtu.be/dQw4w9WgXcQ' }),
      patch(`/api/videos/${videoId}/watch`),
      patchJson(`/api/videos/${videoId}/progress`, { progress: 10 }),
      remove(`/api/videos/${videoId}`),
    ];
    for (const res of await Promise.all(requests)) {
      expect(res.status).toBe(401);
      expect((await res.json()).error.code).toBe('UNAUTHORIZED');
    }
  });
});
