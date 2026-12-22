import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import Video from '../src/models/Video.js';
import Playlist from '../src/models/Playlist.js';
import Note from '../src/models/Note.js';

const oid = () => new mongoose.Types.ObjectId();

async function invalidFields(doc) {
  try {
    await doc.validate();
    return new Set();
  } catch (err) {
    return new Set(Object.keys(err.errors));
  }
}

describe('collections', () => {
  it('uses the PRD collection names', () => {
    expect(User.collection.collectionName).toBe('users');
    expect(Video.collection.collectionName).toBe('videos');
    expect(Playlist.collection.collectionName).toBe('playlists');
    expect(Note.collection.collectionName).toBe('notes');
  });
});

describe('User model', () => {
  it('is valid with email and password hash', async () => {
    const user = new User({ email: 'a@b.com', passwordHash: 'hash' });
    await expect(user.validate()).resolves.toBeUndefined();
  });

  it('lowercases and trims email', () => {
    const user = new User({ email: '  Bob@Example.COM ', passwordHash: 'hash' });
    expect(user.email).toBe('bob@example.com');
  });

  it('rejects a missing or malformed email', async () => {
    expect(await invalidFields(new User({ passwordHash: 'hash' }))).toContain('email');
    expect(
      await invalidFields(new User({ email: 'not-an-email', passwordHash: 'hash' })),
    ).toContain('email');
  });

  it('rejects a missing password hash', async () => {
    expect(await invalidFields(new User({ email: 'a@b.com' }))).toContain('passwordHash');
  });

  it('hides passwordHash in JSON output', () => {
    const json = new User({ email: 'a@b.com', passwordHash: 'secret' }).toJSON();
    expect(json.passwordHash).toBeUndefined();
    expect(json.email).toBe('a@b.com');
    expect(json.id).toBeTruthy();
  });

  it('has a unique index on email', () => {
    const unique = User.schema.indexes().some(([keys, opts]) => keys.email === 1 && opts.unique);
    expect(unique).toBe(true);
  });

  it('has timestamps', () => {
    expect(User.schema.options.timestamps).toBe(true);
  });
});

describe('Video model', () => {
  const validVideo = () => ({
    userId: oid(),
    youtubeId: 'dQw4w9WgXcQ',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    title: 'Learn JS',
    thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
  });

  it('is valid with all required fields', async () => {
    await expect(new Video(validVideo()).validate()).resolves.toBeUndefined();
  });

  it('defaults watched to false, progress to 0, and duration to 0', () => {
    const video = new Video(validVideo());
    expect(video.watched).toBe(false);
    expect(video.progress).toBe(0);
    expect(video.duration).toBe(0);
  });

  it('rejects a missing userId, youtubeId, url, title, or thumbnail', async () => {
    for (const field of ['userId', 'youtubeId', 'url', 'title', 'thumbnail']) {
      const data = validVideo();
      delete data[field];
      expect(await invalidFields(new Video(data))).toContain(field);
    }
  });

  it('rejects negative progress or duration', async () => {
    expect(await invalidFields(new Video({ ...validVideo(), progress: -1 }))).toContain('progress');
    expect(await invalidFields(new Video({ ...validVideo(), duration: -1 }))).toContain('duration');
  });

  it('has timestamps', () => {
    expect(Video.schema.options.timestamps).toBe(true);
  });
});

describe('Playlist model', () => {
  it('is valid with userId and name', async () => {
    const playlist = new Playlist({ userId: oid(), name: 'Learning' });
    await expect(playlist.validate()).resolves.toBeUndefined();
  });

  it('trims the name and rejects a blank name', async () => {
    expect(new Playlist({ userId: oid(), name: '  Math  ' }).name).toBe('Math');
    expect(await invalidFields(new Playlist({ userId: oid(), name: '   ' }))).toContain('name');
  });

  it('rejects a missing userId', async () => {
    expect(await invalidFields(new Playlist({ name: 'Math' }))).toContain('userId');
  });

  it('defaults isDefault to false and videos to an empty list', () => {
    const playlist = new Playlist({ userId: oid(), name: 'Math' });
    expect(playlist.isDefault).toBe(false);
    expect(playlist.videos).toEqual([]);
  });

  it('has a unique index on userId + name', () => {
    const unique = Playlist.schema
      .indexes()
      .some(([keys, opts]) => keys.userId === 1 && keys.name === 1 && opts.unique);
    expect(unique).toBe(true);
  });

  it('has timestamps', () => {
    expect(Playlist.schema.options.timestamps).toBe(true);
  });
});

describe('Note model', () => {
  const validNote = () => ({ userId: oid(), videoId: oid(), time: 42, text: 'Key idea' });

  it('is valid with userId, videoId, time, and text', async () => {
    await expect(new Note(validNote()).validate()).resolves.toBeUndefined();
  });

  it('trims the text and rejects blank text', async () => {
    expect(new Note({ ...validNote(), text: '  hi  ' }).text).toBe('hi');
    expect(await invalidFields(new Note({ ...validNote(), text: '   ' }))).toContain('text');
  });

  it('rejects a missing userId or videoId', async () => {
    for (const field of ['userId', 'videoId']) {
      const data = validNote();
      delete data[field];
      expect(await invalidFields(new Note(data))).toContain(field);
    }
  });

  it('rejects missing or negative time', async () => {
    const noTime = validNote();
    delete noTime.time;
    expect(await invalidFields(new Note(noTime))).toContain('time');
    expect(await invalidFields(new Note({ ...validNote(), time: -1 }))).toContain('time');
  });

  it('has timestamps', () => {
    expect(Note.schema.options.timestamps).toBe(true);
  });
});
