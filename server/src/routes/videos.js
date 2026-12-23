import { Hono } from 'hono';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDb } from '../lib/db.js';
import { parseInput, readJson } from '../lib/validate.js';
import { toNoteJson } from '../lib/noteJson.js';
import { toVideoJson, videoIdOf } from '../lib/videoJson.js';
import { fetchOEmbed, parseYouTubeId } from '../lib/youtube.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import Video from '../models/Video.js';
import Playlist from '../models/Playlist.js';
import Note from '../models/Note.js';

const videos = new Hono();
videos.use('*', requireAuth);

const createSchema = z.object({
  url: z.string().trim().min(1, 'Paste a YouTube link'),
  playlistId: z.string().optional(),
});

const noteSchema = z.object({
  time: z
    .number()
    .finite()
    .min(0, 'Time must be 0 or more')
    .max(86400, 'Time is too large'),
  text: z
    .string()
    .trim()
    .min(1, 'Write a note')
    .max(2000, 'Note is too long'),
});

const progressSchema = z.object({
  progress: z
    .number()
    .finite()
    .min(0, 'Progress must be 0 or more')
    .max(86400, 'Progress is too large'),
  duration: z
    .number()
    .finite()
    .min(0, 'Duration must be 0 or more')
    .max(86400, 'Duration is too large')
    .optional(),
});

async function playlistIdsForVideo(userId, videoId) {
  const playlists = await Playlist.find({ userId });
  return playlists
    .filter((playlist) => (playlist.videos || []).some((id) => String(id) === String(videoId)))
    .map((playlist) => String(playlist.id ?? playlist._id));
}

videos.get('/', async (c) => {
  await connectDb();
  const userId = c.get('userId');
  const [list, playlists] = await Promise.all([
    Video.find({ userId }).sort({ createdAt: -1 }),
    Playlist.find({ userId }),
  ]);

  const playlistIdsByVideo = new Map();
  for (const playlist of playlists) {
    const playlistId = String(playlist.id ?? playlist._id);
    for (const videoId of playlist.videos || []) {
      const key = String(videoId);
      if (!playlistIdsByVideo.has(key)) {
        playlistIdsByVideo.set(key, []);
      }
      playlistIdsByVideo.get(key).push(playlistId);
    }
  }

  return c.json({
    videos: list.map((video) =>
      toVideoJson(video, playlistIdsByVideo.get(videoIdOf(video)) || []),
    ),
  });
});

videos.post('/', async (c) => {
  const input = parseInput(createSchema, await readJson(c));
  const youtubeId = parseYouTubeId(input.url);
  if (!youtubeId) {
    throw new AppError(400, 'INVALID_YOUTUBE_URL', 'Enter a valid YouTube link');
  }
  const meta = await fetchOEmbed(youtubeId);

  await connectDb();
  const userId = c.get('userId');

  let playlist;
  if (input.playlistId) {
    if (!mongoose.isValidObjectId(input.playlistId)) {
      throw new AppError(404, 'NOT_FOUND', 'Playlist not found');
    }
    playlist = await Playlist.findOne({ _id: input.playlistId, userId });
    if (!playlist) {
      throw new AppError(404, 'NOT_FOUND', 'Playlist not found');
    }
  } else {
    playlist = await Playlist.findOne({ userId, isDefault: true });
    if (!playlist) {
      playlist = await Playlist.create({ userId, name: 'Learning', isDefault: true });
    }
  }

  const video = await Video.create({
    userId,
    youtubeId,
    url: input.url,
    title: meta.title,
    thumbnail: meta.thumbnail,
  });
  playlist.videos.push(video.id);
  await playlist.save();

  return c.json(
    { video: toVideoJson(video, [String(playlist.id ?? playlist._id)]) },
    201,
  );
});

videos.get('/:id', async (c) => {
  const id = c.req.param('id');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  await connectDb();
  const userId = c.get('userId');
  const video = await Video.findOne({ _id: id, userId });
  if (!video) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  const playlistIds = await playlistIdsForVideo(userId, id);
  return c.json({ video: toVideoJson(video, playlistIds) });
});

async function findOwnVideo(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  const video = await Video.findOne({ _id: id, userId });
  if (!video) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  return video;
}

videos.get('/:id/notes', async (c) => {
  const id = c.req.param('id');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  await connectDb();
  const userId = c.get('userId');
  await findOwnVideo(userId, id);
  const list = await Note.find({ userId, videoId: id }).sort({ time: 1, createdAt: 1 });
  return c.json({ notes: list.map((note) => toNoteJson(note)) });
});

videos.post('/:id/notes', async (c) => {
  const id = c.req.param('id');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  const input = parseInput(noteSchema, await readJson(c));
  await connectDb();
  const userId = c.get('userId');
  await findOwnVideo(userId, id);
  const note = await Note.create({ userId, videoId: id, time: input.time, text: input.text });
  return c.json({ note: toNoteJson(note) }, 201);
});

videos.patch('/:id/progress', async (c) => {
  const id = c.req.param('id');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  const input = parseInput(progressSchema, await readJson(c));
  await connectDb();
  const userId = c.get('userId');
  const video = await Video.findOne({ _id: id, userId });
  if (!video) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  if (input.duration !== undefined && input.duration > 0) {
    video.duration = input.duration;
  }
  const knownDuration = video.duration || 0;
  let progress = input.progress;
  if (knownDuration > 0 && progress > knownDuration) {
    progress = knownDuration;
  }
  video.progress = progress;
  if (knownDuration > 0 && progress / knownDuration >= 0.95) {
    video.watched = true;
  }
  await video.save();
  const playlistIds = await playlistIdsForVideo(userId, id);
  return c.json({ video: toVideoJson(video, playlistIds) });
});

videos.patch('/:id/watch', async (c) => {
  const id = c.req.param('id');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  await connectDb();
  const userId = c.get('userId');
  const video = await Video.findOne({ _id: id, userId });
  if (!video) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  video.watched = !video.watched;
  await video.save();
  const playlistIds = await playlistIdsForVideo(userId, id);
  return c.json({ video: toVideoJson(video, playlistIds) });
});

videos.delete('/:id', async (c) => {
  const id = c.req.param('id');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  await connectDb();
  const userId = c.get('userId');
  const video = await Video.findOneAndDelete({ _id: id, userId });
  if (!video) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  await Promise.all([
    Note.deleteMany({ videoId: id, userId }),
    Playlist.updateMany({ userId }, { $pull: { videos: id } }),
  ]);
  return c.json({ ok: true });
});

export default videos;
