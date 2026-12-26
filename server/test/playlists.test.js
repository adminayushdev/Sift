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
      async deleteOne() {
        const index = state.playlists.indexOf(this);
        if (index !== -1) {
          state.playlists.splice(index, 1);
        }
      },
    };
  };

  return { state, oid, matches, makeVideo, makePlaylist };
});

const { state, oid, matches, makeVideo, makePlaylist } = h;

vi.mock('../src/lib/db.js', () => ({ connectDb: vi.fn(async () => {}) }));

vi.mock('../src/models/Video.js', () => ({
  default: {
    find: vi.fn(async (filter = {}) => state.videos.filter((video) => matches(video, filter))),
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
    deleteOne: vi.fn(async (filter) => {
      const index = state.playlists.findIndex((playlist) => matches(playlist, filter));
      if (index !== -1) {
        state.playlists.splice(index, 1);
      }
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

const patchJson = (path, body, userId) =>
  app.request(path, {
    method: 'PATCH',
    headers: jsonHeaders(userId),
    body: JSON.stringify(body),
  });

const remove = (path, userId) =>
  app.request(path, { method: 'DELETE', headers: userId ? { cookie: cookieFor(userId) } : {} });

const get = (path, userId) =>
  app.request(path, { headers: userId ? { cookie: cookieFor(userId) } : {} });

function seedPlaylist(data) {
  const playlist = makePlaylist(data);
  state.playlists.push(playlist);
  return playlist;
}

function seedVideo(data) {
  const video = makeVideo({
    youtubeId: 'dQw4w9WgXcQ',
    url: 'https://youtu.be/dQw4w9WgXcQ',
    title: 'Video',
    thumbnail: THUMB,
    ...data,
  });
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

describe('GET /api/playlists', () => {
  it('lists own playlists with the default first and video counts, excluding other users', async () => {
    const v1 = seedVideo({ userId: USER1 });
    const v2 = seedVideo({ userId: USER1 });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [v1.id, v2.id] });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [v1.id],
    });
    seedPlaylist({ userId: USER2, name: 'Other', videos: [] });

    const res = await get('/api/playlists', USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      playlists: [
        { id: learning.id, name: 'Learning', isDefault: true, videoCount: 1 },
        { id: math.id, name: 'Math', isDefault: false, videoCount: 2 },
      ],
    });
  });

  it('returns an empty list when the user has no playlists', async () => {
    const res = await get('/api/playlists', USER1);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ playlists: [] });
  });
});

describe('POST /api/playlists', () => {
  it('creates a playlist with a trimmed name', async () => {
    const res = await postJson('/api/playlists', { name: '  Math  ' }, USER1);

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.playlist).toMatchObject({ name: 'Math', isDefault: false, videoCount: 0 });
    expect(body.playlist.id).toBeTruthy();
    expect(state.playlists).toHaveLength(1);
    expect(state.playlists[0].userId).toBe(USER1);
  });

  it('rejects an empty or whitespace-only name with 400', async () => {
    for (const name of ['', '   ']) {
      const res = await postJson('/api/playlists', { name }, USER1);
      expect(res.status).toBe(400);
      expect((await res.json()).error.code).toBe('VALIDATION_ERROR');
    }
    expect(state.playlists).toHaveLength(0);
  });

  it('rejects a duplicate name for the same user and allows it for another user', async () => {
    seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });

    const dup = await postJson('/api/playlists', { name: 'Learning' }, USER1);
    expect(dup.status).toBe(400);
    expect((await dup.json()).error.code).toBe('PLAYLIST_EXISTS');
    expect(state.playlists).toHaveLength(1);

    const other = await postJson('/api/playlists', { name: 'Learning' }, USER2);
    expect(other.status).toBe(201);
    expect(state.playlists).toHaveLength(2);
  });

  it('rejects a duplicate name that differs only by case', async () => {
    seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });

    const dup = await postJson('/api/playlists', { name: 'learning' }, USER1);
    expect(dup.status).toBe(400);
    expect((await dup.json()).error.code).toBe('PLAYLIST_EXISTS');
    expect(state.playlists).toHaveLength(1);
  });

  it('returns 400 INVALID_JSON on malformed JSON', async () => {
    const res = await postJson('/api/playlists', '{not json', USER1);
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('INVALID_JSON');
  });
});

describe('PATCH /api/playlists/:id', () => {
  it('renames an own playlist with a trimmed name', async () => {
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [oid(1)] });

    const res = await patchJson(`/api/playlists/${math.id}`, { name: '  Advanced Math  ' }, USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      playlist: { id: math.id, name: 'Advanced Math', isDefault: false, videoCount: 1 },
    });
    expect(math.name).toBe('Advanced Math');
  });

  it('allows renaming the default Learning playlist', async () => {
    const learning = seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });

    const res = await patchJson(`/api/playlists/${learning.id}`, { name: 'Core' }, USER1);

    expect(res.status).toBe(200);
    expect((await res.json()).playlist).toMatchObject({ name: 'Core', isDefault: true });
    expect(learning.name).toBe('Core');
    expect(learning.isDefault).toBe(true);
  });

  it('rejects a blank name with 400 and keeps the old name', async () => {
    const math = seedPlaylist({ userId: USER1, name: 'Math' });

    const res = await patchJson(`/api/playlists/${math.id}`, { name: '   ' }, USER1);

    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('VALIDATION_ERROR');
    expect(math.name).toBe('Math');
  });

  it('rejects renaming to another playlist name for the same user', async () => {
    seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });
    const math = seedPlaylist({ userId: USER1, name: 'Math' });

    const res = await patchJson(`/api/playlists/${math.id}`, { name: 'Learning' }, USER1);

    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('PLAYLIST_EXISTS');
    expect(math.name).toBe('Math');
  });

  it('rejects renaming to another playlist name that differs only by case', async () => {
    seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });
    const math = seedPlaylist({ userId: USER1, name: 'Math' });

    const res = await patchJson(`/api/playlists/${math.id}`, { name: 'LEARNING' }, USER1);

    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('PLAYLIST_EXISTS');
    expect(math.name).toBe('Math');
  });

  it('allows saving the same name for the same playlist', async () => {
    const math = seedPlaylist({ userId: USER1, name: 'Math' });
    const res = await patchJson(`/api/playlists/${math.id}`, { name: 'Math' }, USER1);
    expect(res.status).toBe(200);
  });

  it("returns 404 for another user's playlist, an unknown id, or a malformed id", async () => {
    const other = seedPlaylist({ userId: USER2, name: 'Math' });

    const foreign = await patchJson(`/api/playlists/${other.id}`, { name: 'Hacked' }, USER1);
    expect(foreign.status).toBe(404);
    expect((await foreign.json()).error.code).toBe('NOT_FOUND');
    expect(other.name).toBe('Math');

    expect((await patchJson(`/api/playlists/${oid(999)}`, { name: 'X' }, USER1)).status).toBe(404);
    expect((await patchJson('/api/playlists/not-an-id', { name: 'X' }, USER1)).status).toBe(404);
  });
});

describe('DELETE /api/playlists/:id', () => {
  it('deletes a playlist and moves its videos to Learning without duplicates', async () => {
    const v1 = seedVideo({ userId: USER1 });
    const v2 = seedVideo({ userId: USER1 });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [v1.id],
    });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [v1.id, v2.id] });

    const res = await remove(`/api/playlists/${math.id}`, USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(state.playlists.map((p) => p.id)).toEqual([learning.id]);
    expect(learning.videos).toEqual([v1.id, v2.id]);
    expect(v2.id).toBeTruthy();
  });

  it('creates Learning and moves the videos when the default playlist is missing', async () => {
    const v1 = seedVideo({ userId: USER1 });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [v1.id] });

    const res = await remove(`/api/playlists/${math.id}`, USER1);

    expect(res.status).toBe(200);
    expect(state.playlists).toHaveLength(1);
    expect(state.playlists[0]).toMatchObject({ userId: USER1, name: 'Learning', isDefault: true });
    expect(state.playlists[0].videos).toEqual([v1.id]);
  });

  it('rejects deleting Learning with 400 and keeps its videos', async () => {
    const v1 = seedVideo({ userId: USER1 });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [v1.id],
    });

    const res = await remove(`/api/playlists/${learning.id}`, USER1);

    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe('DEFAULT_PLAYLIST');
    expect(state.playlists.map((p) => p.id)).toEqual([learning.id]);
    expect(learning.videos).toEqual([v1.id]);
  });

  it("returns 404 for another user's playlist, an unknown id, or a malformed id", async () => {
    const other = seedPlaylist({ userId: USER2, name: 'Math' });
    expect((await remove(`/api/playlists/${other.id}`, USER1)).status).toBe(404);
    expect(state.playlists.map((p) => p.id)).toEqual([other.id]);
    expect((await remove(`/api/playlists/${oid(999)}`, USER1)).status).toBe(404);
    expect((await remove('/api/playlists/not-an-id', USER1)).status).toBe(404);
  });
});

describe('GET /api/playlists/:id', () => {
  it('returns the playlist and its videos in playlist order with playlist ids', async () => {
    const first = seedVideo({ userId: USER1, title: 'First' });
    const second = seedVideo({ userId: USER1, title: 'Second' });
    seedVideo({ userId: USER2, title: 'Other' });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [first.id],
    });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [second.id, first.id] });

    const res = await get(`/api/playlists/${math.id}`, USER1);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.playlist).toEqual({
      id: math.id,
      name: 'Math',
      isDefault: false,
      videoCount: 2,
    });
    expect(body.videos.map((v) => v.title)).toEqual(['Second', 'First']);
    expect(body.videos[1].playlistIds.sort()).toEqual([learning.id, math.id].sort());
    expect(body.videos[0].playlistIds).toEqual([math.id]);
  });

  it('returns an empty video list for a playlist with no videos', async () => {
    const empty = seedPlaylist({ userId: USER1, name: 'Empty' });
    const res = await get(`/api/playlists/${empty.id}`, USER1);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      playlist: { id: empty.id, name: 'Empty', isDefault: false, videoCount: 0 },
      videos: [],
    });
  });

  it("returns 404 for another user's playlist, an unknown id, or a malformed id", async () => {
    const other = seedPlaylist({ userId: USER2, name: 'Math' });
    expect((await get(`/api/playlists/${other.id}`, USER1)).status).toBe(404);
    expect((await get(`/api/playlists/${oid(999)}`, USER1)).status).toBe(404);
    expect((await get('/api/playlists/not-an-id', USER1)).status).toBe(404);
  });
});

describe('POST /api/playlists/:id/videos', () => {
  it('adds an own video to an own playlist while keeping its other playlist links', async () => {
    const video = seedVideo({ userId: USER1 });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [video.id],
    });
    const math = seedPlaylist({ userId: USER1, name: 'Math' });

    const res = await postJson(`/api/playlists/${math.id}/videos`, { videoId: video.id }, USER1);

    expect(res.status).toBe(200);
    expect((await res.json()).playlist).toEqual({
      id: math.id,
      name: 'Math',
      isDefault: false,
      videoCount: 1,
    });
    expect(math.videos).toEqual([video.id]);
    expect(learning.videos).toEqual([video.id]);
    expect(state.videos).toHaveLength(1);
  });

  it('does not add the same video twice', async () => {
    const video = seedVideo({ userId: USER1 });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [video.id] });

    const res = await postJson(`/api/playlists/${math.id}/videos`, { videoId: video.id }, USER1);

    expect(res.status).toBe(200);
    expect(math.videos).toEqual([video.id]);
  });

  it('rejects a missing or malformed videoId', async () => {
    const math = seedPlaylist({ userId: USER1, name: 'Math' });

    const missing = await postJson(`/api/playlists/${math.id}/videos`, {}, USER1);
    expect(missing.status).toBe(400);
    expect((await missing.json()).error.code).toBe('VALIDATION_ERROR');

    const malformed = await postJson(
      `/api/playlists/${math.id}/videos`,
      { videoId: 'nope' },
      USER1,
    );
    expect(malformed.status).toBe(404);
    expect((await malformed.json()).error.code).toBe('NOT_FOUND');
    expect(math.videos).toEqual([]);
  });

  it("returns 404 for another user's playlist or video and adds nothing", async () => {
    const ownVideo = seedVideo({ userId: USER1 });
    const otherVideo = seedVideo({ userId: USER2 });
    const otherPlaylist = seedPlaylist({ userId: USER2, name: 'Other' });
    const ownPlaylist = seedPlaylist({ userId: USER1, name: 'Math' });

    const foreign = await postJson(
      `/api/playlists/${otherPlaylist.id}/videos`,
      { videoId: ownVideo.id },
      USER1,
    );
    expect(foreign.status).toBe(404);
    expect(otherPlaylist.videos).toEqual([]);

    const notOwned = await postJson(
      `/api/playlists/${ownPlaylist.id}/videos`,
      { videoId: otherVideo.id },
      USER1,
    );
    expect(notOwned.status).toBe(404);
    expect((await notOwned.json()).error.code).toBe('NOT_FOUND');
    expect(ownPlaylist.videos).toEqual([]);
    expect(state.videos).toHaveLength(2);
  });
});

describe('DELETE /api/playlists/:id/videos/:videoId', () => {
  it('removes the video from a normal playlist and keeps it in the library', async () => {
    const video = seedVideo({ userId: USER1 });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [video.id],
    });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [video.id] });
    state.notes.push({ userId: USER1, videoId: video.id, text: 'keep note' });

    const res = await remove(`/api/playlists/${math.id}/videos/${video.id}`, USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(math.videos).toEqual([]);
    expect(learning.videos).toEqual([video.id]);
    expect(state.videos).toHaveLength(1);
    expect(state.notes).toHaveLength(1);
  });

  it('deletes the video, its notes, and all playlist links when removing from Learning', async () => {
    const video = seedVideo({ userId: USER1 });
    const keep = seedVideo({ userId: USER1, title: 'Keep' });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [video.id, keep.id],
    });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [video.id, keep.id] });
    state.notes.push(
      { userId: USER1, videoId: video.id, text: 'remove note' },
      { userId: USER1, videoId: keep.id, text: 'keep note' },
    );

    const res = await remove(`/api/playlists/${learning.id}/videos/${video.id}`, USER1);

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(state.videos.map((v) => v.id)).toEqual([keep.id]);
    expect(state.notes.map((n) => n.text)).toEqual(['keep note']);
    expect(learning.videos).toEqual([keep.id]);
    expect(math.videos).toEqual([keep.id]);
  });

  it("returns 404 for another user's playlist or video and deletes nothing", async () => {
    const ownVideo = seedVideo({ userId: USER1 });
    const otherVideo = seedVideo({ userId: USER2 });
    const otherPlaylist = seedPlaylist({
      userId: USER2,
      name: 'Other',
      videos: [ownVideo.id],
    });
    const learning = seedPlaylist({
      userId: USER1,
      name: 'Learning',
      isDefault: true,
      videos: [ownVideo.id],
    });
    const math = seedPlaylist({ userId: USER1, name: 'Math', videos: [ownVideo.id] });

    const foreign = await remove(`/api/playlists/${otherPlaylist.id}/videos/${ownVideo.id}`, USER1);
    expect(foreign.status).toBe(404);
    expect(otherPlaylist.videos).toEqual([ownVideo.id]);

    const notOwned = await remove(`/api/playlists/${math.id}/videos/${otherVideo.id}`, USER1);
    expect(notOwned.status).toBe(404);
    expect(math.videos).toEqual([ownVideo.id]);
    expect(state.videos).toHaveLength(2);
    expect(learning.videos).toEqual([ownVideo.id]);
  });

  it('returns 404 for unknown or malformed ids', async () => {
    const playlist = seedPlaylist({ userId: USER1, name: 'Learning', isDefault: true });

    expect((await remove(`/api/playlists/${oid(999)}/videos/${oid(998)}`, USER1)).status).toBe(404);
    expect((await remove(`/api/playlists/${playlist.id}/videos/not-an-id`, USER1)).status).toBe(404);
    expect((await remove(`/api/playlists/not-an-id/videos/${oid(998)}`, USER1)).status).toBe(404);
  });
});

describe('playlist route auth', () => {
  it('returns 401 without a login cookie', async () => {
    const playlistId = oid(1);
    const videoId = oid(2);
    const requests = [
      get('/api/playlists'),
      postJson('/api/playlists', { name: 'Math' }),
      patchJson(`/api/playlists/${playlistId}`, { name: 'Math' }),
      remove(`/api/playlists/${playlistId}`),
      get(`/api/playlists/${playlistId}`),
      postJson(`/api/playlists/${playlistId}/videos`, { videoId }),
      remove(`/api/playlists/${playlistId}/videos/${videoId}`),
    ];
    for (const res of await Promise.all(requests)) {
      expect(res.status).toBe(401);
      expect((await res.json()).error.code).toBe('UNAUTHORIZED');
    }
  });
});
