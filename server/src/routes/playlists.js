import { Hono } from 'hono';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDb } from '../lib/db.js';
import { parseInput, readJson } from '../lib/validate.js';
import { toVideoJson, videoIdOf } from '../lib/videoJson.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';
import Note from '../models/Note.js';
import Playlist from '../models/Playlist.js';
import Video from '../models/Video.js';

const playlists = new Hono();
playlists.use('*', requireAuth);

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Playlist name is required')
    .max(60, 'Playlist name must be 60 characters or fewer'),
});

const addVideoSchema = z.object({
  videoId: z.string().trim().min(1, 'Video is required'),
});

function playlistIdOf(playlist) {
  return String(playlist.id ?? playlist._id);
}

function toPlaylistJson(playlist) {
  return {
    id: playlistIdOf(playlist),
    name: playlist.name,
    isDefault: Boolean(playlist.isDefault),
    videoCount: (playlist.videos || []).length,
  };
}

async function findOwnPlaylist(userId, id) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(404, 'NOT_FOUND', 'Playlist not found');
  }
  const playlist = await Playlist.findOne({ _id: id, userId });
  if (!playlist) {
    throw new AppError(404, 'NOT_FOUND', 'Playlist not found');
  }
  return playlist;
}

async function findDefaultPlaylist(userId) {
  let learning = await Playlist.findOne({ userId, isDefault: true });
  if (!learning) {
    learning = await Playlist.create({ userId, name: 'Learning', isDefault: true });
  }
  return learning;
}

async function hasDuplicateName(userId, name, excludeId) {
  const list = await Playlist.find({ userId });
  const lower = name.toLowerCase();
  return list.some(
    (playlist) =>
      String(playlist.name).toLowerCase() === lower && playlistIdOf(playlist) !== excludeId,
  );
}

playlists.get('/', async (c) => {
  await connectDb();
  const userId = c.get('userId');
  const list = await Playlist.find({ userId });
  const sorted = [...list].sort(
    (a, b) => Number(Boolean(b.isDefault)) - Number(Boolean(a.isDefault)),
  );
  return c.json({ playlists: sorted.map(toPlaylistJson) });
});

playlists.post('/', async (c) => {
  const input = parseInput(nameSchema, await readJson(c));
  await connectDb();
  const userId = c.get('userId');
  const existing = await hasDuplicateName(userId, input.name);
  if (existing) {
    throw new AppError(400, 'PLAYLIST_EXISTS', 'A playlist with this name already exists');
  }
  let playlist;
  try {
    playlist = await Playlist.create({ userId, name: input.name });
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(400, 'PLAYLIST_EXISTS', 'A playlist with this name already exists');
    }
    throw err;
  }
  return c.json({ playlist: toPlaylistJson(playlist) }, 201);
});

playlists.patch('/:id', async (c) => {
  const id = c.req.param('id');
  const input = parseInput(nameSchema, await readJson(c));
  await connectDb();
  const userId = c.get('userId');
  const playlist = await findOwnPlaylist(userId, id);
  const duplicate = await hasDuplicateName(userId, input.name, playlistIdOf(playlist));
  if (duplicate) {
    throw new AppError(400, 'PLAYLIST_EXISTS', 'A playlist with this name already exists');
  }
  playlist.name = input.name;
  try {
    await playlist.save();
  } catch (err) {
    if (err?.code === 11000) {
      throw new AppError(400, 'PLAYLIST_EXISTS', 'A playlist with this name already exists');
    }
    throw err;
  }
  return c.json({ playlist: toPlaylistJson(playlist) });
});

playlists.delete('/:id', async (c) => {
  const id = c.req.param('id');
  await connectDb();
  const userId = c.get('userId');
  const playlist = await findOwnPlaylist(userId, id);
  if (playlist.isDefault) {
    throw new AppError(400, 'DEFAULT_PLAYLIST', 'Learning cannot be deleted');
  }
  const learning = await findDefaultPlaylist(userId);
  const existing = new Set((learning.videos || []).map((videoId) => String(videoId)));
  for (const videoId of playlist.videos || []) {
    if (!existing.has(String(videoId))) {
      learning.videos.push(videoId);
      existing.add(String(videoId));
    }
  }
  await learning.save();
  await Playlist.deleteOne({ _id: id, userId });
  return c.json({ ok: true });
});

playlists.get('/:id', async (c) => {
  const id = c.req.param('id');
  await connectDb();
  const userId = c.get('userId');
  const playlist = await findOwnPlaylist(userId, id);
  const [allPlaylists, allVideos] = await Promise.all([
    Playlist.find({ userId }),
    Video.find({ userId }),
  ]);

  const playlistIdsByVideo = new Map();
  for (const item of allPlaylists) {
    const idOfPlaylist = playlistIdOf(item);
    for (const videoId of item.videos || []) {
      const key = String(videoId);
      if (!playlistIdsByVideo.has(key)) {
        playlistIdsByVideo.set(key, []);
      }
      playlistIdsByVideo.get(key).push(idOfPlaylist);
    }
  }

  const videosById = new Map(allVideos.map((video) => [videoIdOf(video), video]));
  const videos = (playlist.videos || [])
    .map((videoId) => videosById.get(String(videoId)))
    .filter(Boolean)
    .map((video) => toVideoJson(video, playlistIdsByVideo.get(videoIdOf(video)) || []));

  return c.json({
    playlist: { ...toPlaylistJson(playlist), videoCount: videos.length },
    videos,
  });
});

playlists.post('/:id/videos', async (c) => {
  const id = c.req.param('id');
  const input = parseInput(addVideoSchema, await readJson(c));
  await connectDb();
  const userId = c.get('userId');
  const playlist = await findOwnPlaylist(userId, id);
  if (!mongoose.isValidObjectId(input.videoId)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  const video = await Video.findOne({ _id: input.videoId, userId });
  if (!video) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  const videoId = videoIdOf(video);
  const alreadyLinked = (playlist.videos || []).some((item) => String(item) === videoId);
  if (!alreadyLinked) {
    playlist.videos.push(videoId);
    await playlist.save();
  }
  return c.json({ playlist: toPlaylistJson(playlist) });
});

playlists.delete('/:id/videos/:videoId', async (c) => {
  const id = c.req.param('id');
  const videoId = c.req.param('videoId');
  await connectDb();
  const userId = c.get('userId');
  const playlist = await findOwnPlaylist(userId, id);
  if (!mongoose.isValidObjectId(videoId)) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  const video = await Video.findOne({ _id: videoId, userId });
  if (!video) {
    throw new AppError(404, 'NOT_FOUND', 'Video not found');
  }
  if (playlist.isDefault) {
    await Video.findOneAndDelete({ _id: videoId, userId });
    await Promise.all([
      Note.deleteMany({ videoId, userId }),
      Playlist.updateMany({ userId }, { $pull: { videos: videoId } }),
    ]);
    return c.json({ ok: true });
  }
  playlist.videos = (playlist.videos || []).filter((item) => String(item) !== String(videoId));
  await playlist.save();
  return c.json({ ok: true });
});

export default playlists;
