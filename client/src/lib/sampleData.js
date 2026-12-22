export const SAMPLE_PLAYLISTS = [
  { id: 'learning', name: 'Learning', isDefault: true },
  { id: 'javascript', name: 'JavaScript' },
  { id: 'design', name: 'Design' },
];

export const SAMPLE_VIDEOS = [
  {
    id: 'video-1',
    title: 'JavaScript in 100 Seconds',
    thumbnail: 'https://i.ytimg.com/vi/DHjqpvDnNGE/hqdefault.jpg',
    watched: false,
    progress: 252,
    duration: 600,
    playlistIds: ['learning'],
  },
  {
    id: 'video-2',
    title: 'CSS Grid Layout Crash Course for Beginners',
    thumbnail: 'https://i.ytimg.com/vi/rg7Fvvl3taU/hqdefault.jpg',
    watched: true,
    progress: 600,
    duration: 600,
    playlistIds: ['learning', 'design'],
  },
  {
    id: 'video-3',
    title: 'How to Focus While Studying',
    thumbnail: 'https://i.ytimg.com/vi/yb6m0C0wJQ8/hqdefault.jpg',
    watched: false,
    progress: 0,
    duration: 300,
    playlistIds: ['learning', 'javascript'],
  },
];

export const SAMPLE_NOTES = [
  { id: 'note-1', time: 42, text: 'Variables hold values. Use const by default.' },
  { id: 'note-2', time: 95, text: 'Functions return a value. Check the return type.' },
];
