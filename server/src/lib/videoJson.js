export function videoIdOf(video) {
  return String(video.id ?? video._id);
}

export function toVideoJson(video, playlistIds = []) {
  const json = typeof video.toJSON === 'function' ? video.toJSON() : video;
  return {
    id: videoIdOf(video),
    youtubeId: json.youtubeId,
    url: json.url,
    title: json.title,
    thumbnail: json.thumbnail,
    watched: Boolean(json.watched),
    progress: json.progress ?? 0,
    duration: json.duration ?? 0,
    playlistIds,
  };
}
