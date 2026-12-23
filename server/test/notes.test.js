import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';

const SECRET = 'test-secret';
process.env.JWT_SECRET = SECRET;
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

const h = vi.hoisted(() => {
  const state = { videos: [], notes: [], clock: 0 };
  const oid = (n) => `64b00000000000000000${String(n).padStart(4, '0')}`;
  const matches = (doc, filter) =>
    Object.entries(filter || {}).every(([key, value]) => String(doc[key]) === String(value));

  const makeNote = (data) => {
    state.clock += 1;
    const id = data.id || oid(500 + state.clock);
    return {
      _id: id,
      id,
      userId: data.userId,
      videoId: data.videoId,
      time: data.time,
      text: data.text,
      createdAt: data.createdAt ?? new Date(2026, 0, 1, 0, 0, state.clock),
      async save() {},
    };
  };

  return { state, oid, matches, makeNote };
});

const { state, oid, matches, makeNote } = h;

vi.mock('../src/lib/db.js', () => ({ connectDb: vi.fn(async () => {}) }));

vi.mock('../src/models/Video.js', () => ({
  default: {
    findOne: vi.fn(async (filter) => state.videos.find((video) => matches(video, filter)) ?? null),
    find: vi.fn(async () => []),
    findOneAndDelete: vi.fn(async () => null),
  },
}));

vi.mock('../src/models/Playlist.js', () => ({
  default: {
    find: vi.fn(async () => []),
    findOne: vi.fn(async () => null),
    updateMany: vi.fn(async () => {}),
  },
}));

vi.mock('../src/models/Note.js', () => ({
  default: {
    find: vi.fn((filter = {}) => ({
      sort: vi.fn(async (spec) => {
        const list = state.notes.filter((note) => matches(note, filter));
        const keys = Object.entries(spec);
        return [...list].sort((a, b) => {
          for (const [key, direction] of keys) {
            if (a[key] > b[key]) return direction;
            if (a[key] < b[key]) return -direction;
          }
          return 0;
        });
      }),
    })),
    create: vi.fn(async (data) => {
      const note = makeNote(data);
      state.notes.push(note);
      return note;
    }),
    findOneAndDelete: vi.fn(async (filter) => {
      const index = state.notes.findIndex((note) => matches(note, filter));
      return index === -1 ? null : state.notes.splice(index, 1)[0];
    }),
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

const cookieFor = (userId) => `token=${jwt.sign({ sub: userId }, SECRET, { expiresIn: '1h' })}`;

const jsonHeaders = (userId) => ({
  'content-type': 'application/json',
  ...(userId ? { cookie: cookieFor(userId) } : {}),
});

const postJson = (path, body, userId) =>
  app.request(path, {
    method: 'POST',
    headers: jsonHeaders(userId),
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const remove = (path, userId) =>
  app.request(path, { method: 'DELETE', headers: userId ? { cookie: cookieFor(userId) } : {} });

const get = (path, userId) =>
  app.request(path, { headers: userId ? { cookie: cookieFor(userId) } : {} });

function seedVideo(data) {
  const video = { _id: data.id, id: data.id, userId: data.userId, title: 'Video' };
  state.videos.push(video);
  return video;
}

function seedNote(data) {
  const note = makeNote(data);
  state.notes.push(note);
  return note;
}

beforeEach(() => {
  state.videos.length = 0;
  state.notes.length = 0;
  state.clock = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GET /api/videos/:id/notes', () => {
  it('returns only the current user notes for the video, sorted by time', async () => {
    const video = seedVideo({ id: oid(301), userId: USER1 });
    const otherVideo = seedVideo({ id: oid(302), userId: USER1 });
    seedNote({ userId: USER1, videoId: video.id, time: 95, text: 'Second' });
    seedNote({ userId: USER1, videoId: video.id, time: 42, text: 'First' });
    seedNote({ userId: USER1, videoId: otherVideo.id, time: 10, text: 'Other video' });
    seedNote({ userId: USER2, videoId: video.id, time: 20, text: 'Other user' });

    const res = await get(`/api/videos/${video.id}/notes`, USER1);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.notes.map((n) => ({ time: n.time, text: n.text }))).toEqual([
      { time: 42, text: 'First' },
      { time: 95, text: 'Second' },
    ]);
    expect(body.notes[0].id).toBeTruthy();
    expect(body.notes[0].videoId).toBe(video.id);
  });

  it('returns an empty list when the video has no notes', async () => {
    const video = seedVideo({ id: oid(301), userId: USER1 });
    const res = await get(`/api/videos/${video.id}/notes`, USER1);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ notes: [] });
  });

  it("returns 404 for another user's video, an unknown id, or a malformed id", async () => {
    const other = seedVideo({ id: oid(301), userId: USER2 });
    seedNote({ userId: USER2, videoId: other.id, time: 5, text: 'Private' });
    expect((await get(`/api/videos/${other.id}/notes`, USER1)).status).toBe(404);
    expect((await get(`/api/videos/${oid(999)}/notes`, USER1)).status).toBe(404);
    expect((await get('/api/videos/not-an-id/notes', USER1)).status).toBe(404);
  });
});

describe('POST /api/videos/:id/notes', () => {
  it('creates a trimmed note for an own video and returns it', async () => {
    const video = seedVideo({ id: oid(301), userId: USER1 });

    const res = await postJson(
      `/api/videos/${video.id}/notes`,
      { time: 42, text: '  Key idea  ' },
      USER1,
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.note).toMatchObject({ videoId: video.id, time: 42, text: 'Key idea' });
    expect(body.note.id).toBeTruthy();
    expect(state.notes).toHaveLength(1);
    expect(state.notes[0].userId).toBe(USER1);
    expect(state.notes[0].text).toBe('Key idea');
  });

  it('rejects a missing or blank text, bad time, or missing time with 400', async () => {
    const video = seedVideo({ id: oid(301), userId: USER1 });
    const badBodies = [
      { time: 42 },
      { time: 42, text: '' },
      { time: 42, text: '   ' },
      { text: 'No time' },
      { time: -1, text: 'Negative' },
      { time: 86401, text: 'Too late' },
      { time: 'abc', text: 'Not a number' },
    ];
    for (const body of badBodies) {
      const res = await postJson(`/api/videos/${video.id}/notes`, body, USER1);
      expect(res.status).toBe(400);
      expect((await res.json()).error.code).toBe('VALIDATION_ERROR');
    }
    expect(state.notes).toHaveLength(0);
  });

  it('returns 400 INVALID_JSON on malformed JSON', async () => {
    const video = seedVideo({ id: oid(301), userId: USER1 });
    const res = await postJson(`/api/videos/${video.id}/notes`, '{not json', USER1);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('INVALID_JSON');
  });

  it("returns 404 for another user's video, an unknown id, or a malformed id", async () => {
    const other = seedVideo({ id: oid(301), userId: USER2 });
    const res = await postJson(
      `/api/videos/${other.id}/notes`,
      { time: 10, text: 'Hack' },
      USER1,
    );
    expect(res.status).toBe(404);
    expect((await res.json()).error.code).toBe('NOT_FOUND');
    expect(state.notes).toHaveLength(0);
    expect(
      (await postJson(`/api/videos/${oid(999)}/notes`, { time: 10, text: 'X' }, USER1)).status,
    ).toBe(404);
    expect(
      (await postJson('/api/videos/not-an-id/notes', { time: 10, text: 'X' }, USER1)).status,
    ).toBe(404);
  });
});

describe('DELETE /api/notes/:id', () => {
  it('deletes an own note and keeps the other notes', async () => {
    const video = seedVideo({ id: oid(301), userId: USER1 });
    const note = seedNote({ userId: USER1, videoId: video.id, time: 42, text: 'Remove me' });
    const keep = seedNote({ userId: USER1, videoId: video.id, time: 50, text: 'Keep me' });

    const res = await remove(`/api/notes/${note.id}`, USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(state.notes.map((n) => n.id)).toEqual([keep.id]);
  });

  it("returns 404 for another user's note, an unknown id, or a malformed id", async () => {
    const video = seedVideo({ id: oid(301), userId: USER2 });
    const note = seedNote({ userId: USER2, videoId: video.id, time: 10, text: 'Other' });
    const foreign = await remove(`/api/notes/${note.id}`, USER1);
    expect(foreign.status).toBe(404);
    expect((await foreign.json()).error.code).toBe('NOT_FOUND');
    expect(state.notes).toHaveLength(1);
    expect((await remove(`/api/notes/${oid(999)}`, USER1)).status).toBe(404);
    expect((await remove('/api/notes/not-an-id', USER1)).status).toBe(404);
  });
});

describe('notes route auth', () => {
  it('returns 401 without a login cookie', async () => {
    const videoId = oid(1);
    const noteId = oid(2);
    const requests = [
      get(`/api/videos/${videoId}/notes`),
      postJson(`/api/videos/${videoId}/notes`, { time: 10, text: 'Hi' }),
      remove(`/api/notes/${noteId}`),
    ];
    for (const res of await Promise.all(requests)) {
      expect(res.status).toBe(401);
      expect((await res.json()).error.code).toBe('UNAUTHORIZED');
    }
  });
});
