import { AppError } from '../middleware/error.js';

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'];

export function parseYouTubeId(input) {
  if (typeof input !== 'string') {
    return null;
  }
  let url;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.includes(host)) {
    return null;
  }

  let id = null;
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    id = url.pathname.split('/').filter(Boolean)[0] || null;
  } else if (url.pathname === '/watch') {
    id = url.searchParams.get('v');
  } else {
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] === 'shorts' || parts[0] === 'embed') {
      id = parts[1] || null;
    }
  }

  return id && YOUTUBE_ID.test(id) ? id : null;
}

export async function fetchOEmbed(youtubeId) {
  const watchUrl = `https://www.youtube.com/watch?v=${youtubeId}`;
  const endpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  const unavailable = () =>
    new AppError(
      400,
      'VIDEO_UNAVAILABLE',
      'Could not load this YouTube video. It may be private or unavailable.',
    );

  let data;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) {
      throw unavailable();
    }
    data = await res.json();
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    throw unavailable();
  }

  if (!data || typeof data.title !== 'string' || typeof data.thumbnail_url !== 'string') {
    throw unavailable();
  }
  return { title: data.title, thumbnail: data.thumbnail_url };
}
