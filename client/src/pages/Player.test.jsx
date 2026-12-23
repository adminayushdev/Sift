import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import Player, { PlayerView } from './Player.jsx';
import { mockFetch } from '../test/fetch.js';

const THUMB = 'https://i.ytimg.com/vi/DHjqpvDnNGE/hqdefault.jpg';

const VIDEO = {
  id: 'v1',
  youtubeId: 'DHjqpvDnNGE',
  url: 'https://youtu.be/DHjqpvDnNGE',
  title: 'JavaScript in 100 Seconds',
  thumbnail: THUMB,
  watched: false,
  progress: 252,
  duration: 600,
  playlistIds: ['p1'],
};

const NOTES = [
  { id: 'note-1', time: 42, text: 'Variables hold values. Use const by default.' },
  { id: 'note-2', time: 95, text: 'Functions return a value. Check the return type.' },
];

const players = [];

class FakePlayer {
  constructor(element, options) {
    this.element = element;
    this.options = options;
    this.time = 0;
    this.paused = false;
    this.destroyed = false;
    this.seeks = [];
    players.push(this);
  }
  getCurrentTime() {
    return this.time;
  }
  getDuration() {
    return 600;
  }
  pauseVideo() {
    this.paused = true;
  }
  playVideo() {}
  seekTo(time, allowSeekAhead) {
    this.time = time;
    this.seeks.push({ time, allowSeekAhead });
  }
  destroy() {
    this.destroyed = true;
  }
  emitReady() {
    this.options.events.onReady?.({ target: this });
  }
  emitState(state) {
    this.options.events.onStateChange?.({ data: state, target: this });
  }
}

const PLAYER_PLAYING = 1;
const PLAYER_PAUSED = 2;

function videoRoutes(overrides = {}, video = VIDEO) {
  return {
    'GET /videos/v1': { status: 200, body: { video } },
    'GET /videos/v1/notes': { status: 200, body: { notes: [] } },
    'POST /videos/v1/notes': (request) => ({
      status: 201,
      body: { note: { id: 'note-9', videoId: 'v1', ...request.body } },
    }),
    'DELETE /notes/note-1': { status: 200, body: { ok: true } },
    'DELETE /notes/note-2': { status: 200, body: { ok: true } },
    'PATCH /videos/v1/watch': { status: 200, body: { video: { ...video, watched: true } } },
    'PATCH /videos/v1/progress': (request) => ({
      status: 200,
      body: {
        video: {
          ...video,
          progress: request.body.progress,
          duration: request.body.duration ?? video.duration,
        },
      },
    }),
    ...overrides,
  };
}

function renderPlayerApp(videoId = 'v1', routes = videoRoutes(), state = undefined) {
  const mocks = mockFetch(routes);
  const view = render(
    <MemoryRouter initialEntries={[{ pathname: `/watch/${videoId}`, state }]}>
      <Routes>
        <Route path="/watch/:videoId" element={<Player />} />
        <Route path="/playlists/:id" element={<p>Playlist page</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return { ...view, ...mocks };
}

async function readyPlayer(routes = videoRoutes(), state = undefined) {
  const result = renderPlayerApp('v1', routes, state);
  await screen.findByRole('heading', { level: 1, name: 'JavaScript in 100 Seconds' });
  await waitFor(() => expect(players).toHaveLength(1));
  act(() => {
    players[0].emitReady();
  });
  return result;
}

beforeEach(() => {
  players.length = 0;
  window.YT = { Player: FakePlayer };
});

afterEach(() => {
  vi.useRealTimers();
  delete window.YT;
});

describe('Player page', () => {
  it('shows loading, then fetches the video and creates the YouTube player at the saved position', async () => {
    let resolveVideo;
    const pending = new Promise((resolve) => {
      resolveVideo = resolve;
    });
    renderPlayerApp('v1', { 'GET /videos/v1': () => pending });
    expect(screen.getByRole('status').textContent).toContain('Loading video...');

    await act(async () => {
      resolveVideo({ status: 200, body: { video: VIDEO } });
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'JavaScript in 100 Seconds' }),
    ).toBeTruthy();
    await waitFor(() => expect(players).toHaveLength(1));
    const player = players[0];
    expect(player.options.videoId).toBe('DHjqpvDnNGE');
    expect(player.options.playerVars.start).toBe(252);
    expect(player.options.playerVars.playsinline).toBe(1);
    expect(player.options.playerVars.rel).toBe(0);
    expect(screen.queryByRole('img', { name: 'Video player' })).toBeNull();
  });

  it('does not set a resume start when the video has no saved progress', async () => {
    const fresh = { ...VIDEO, progress: 0, duration: 0 };
    renderPlayerApp('v1', videoRoutes({}, fresh));
    await screen.findByRole('heading', { level: 1, name: 'JavaScript in 100 Seconds' });
    await waitFor(() => expect(players).toHaveLength(1));
    expect(players[0].options.playerVars.start ?? 0).toBe(0);
  });

  it('shows the back link to the library and a single-line title by default', async () => {
    await readyPlayer();
    const back = screen.getByRole('link', { name: 'Back to library' });
    expect(back.getAttribute('href')).toBe('/');
    expect(screen.getByRole('heading', { level: 1 }).className).toContain('truncate');
  });

  it('shows the back link to the playlist the user came from', async () => {
    await readyPlayer(videoRoutes(), { from: '/playlists/p3' });
    const back = screen.getByRole('link', { name: 'Back to playlist' });
    expect(back.getAttribute('href')).toBe('/playlists/p3');
  });

  it('shows an error state with a back link when the video is missing', async () => {
    renderPlayerApp('missing', {
      'GET /videos/missing': {
        status: 404,
        body: { error: { code: 'NOT_FOUND', message: 'Video not found' } },
      },
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('not found');
    expect(screen.getByRole('link', { name: 'Back to library' }).getAttribute('href')).toBe('/');
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('shows an error banner with Retry when loading the video fails and reloads on Retry', async () => {
    let shouldFail = true;
    const { calls } = renderPlayerApp('v1', {
      ...videoRoutes(),
      'GET /videos/v1': () =>
        shouldFail
          ? { status: 500, body: { error: { code: 'SERVER_ERROR', message: 'Could not load this video.' } } }
          : { status: 200, body: { video: VIDEO } },
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load this video.');
    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'JavaScript in 100 Seconds' }),
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === 'GET' && c.path === '/videos/v1')).toHaveLength(2);
  });

  it('shows an error when the YouTube player script fails to load', async () => {
    delete window.YT;
    renderPlayerApp('v1');
    await screen.findByRole('heading', { level: 1, name: 'JavaScript in 100 Seconds' });
    const script = document.querySelector('script[data-sift-youtube-api]');
    expect(script).toBeTruthy();
    act(() => {
      script.dispatchEvent(new Event('error'));
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load the YouTube player.');
    script.remove();
  });

  it('saves progress every 5 seconds while playing', async () => {
    const { calls } = await readyPlayer();
    vi.useFakeTimers();
    players[0].time = 12.7;
    act(() => {
      players[0].emitState(PLAYER_PLAYING);
    });
    await act(async () => {
      vi.advanceTimersByTime(5000);
      await Promise.resolve();
    });
    const saves = calls.filter((c) => c.method === 'PATCH' && c.path === '/videos/v1/progress');
    expect(saves.length).toBeGreaterThanOrEqual(1);
    expect(saves[saves.length - 1].body).toEqual({ progress: 12, duration: 600 });
    act(() => {
      players[0].emitState(PLAYER_PAUSED);
    });
    await act(async () => {
      await Promise.resolve();
    });
  });

  it('saves progress on pause with the current time', async () => {
    const { calls } = await readyPlayer();
    act(() => {
      players[0].emitState(PLAYER_PLAYING);
    });
    players[0].time = 130.8;
    act(() => {
      players[0].emitState(PLAYER_PAUSED);
    });
    await waitFor(() => {
      const saves = calls.filter((c) => c.method === 'PATCH' && c.path === '/videos/v1/progress');
      expect(saves.some((c) => c.body.progress === 130)).toBe(true);
    });
    const save = calls.find((c) => c.method === 'PATCH' && c.path === '/videos/v1/progress' && c.body.progress === 130);
    expect(save.body).toEqual({ progress: 130, duration: 600 });
  });

  it('saves progress when the player unmounts and destroys the player', async () => {
    const { calls, unmount } = await readyPlayer();
    players[0].time = 77.2;
    unmount();
    const save = calls.find((c) => c.method === 'PATCH' && c.path === '/videos/v1/progress');
    expect(save.body).toEqual({ progress: 77, duration: 600 });
    expect(save.options.keepalive).toBe(true);
    expect(players[0].destroyed).toBe(true);
  });

  it('pauses the video and saves progress when the tab becomes hidden', async () => {
    const { calls } = await readyPlayer();
    act(() => {
      players[0].emitState(PLAYER_PLAYING);
    });
    players[0].time = 45.6;
    const hiddenSpy = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(players[0].paused).toBe(true);
    await waitFor(() => {
      const saves = calls.filter((c) => c.method === 'PATCH' && c.path === '/videos/v1/progress');
      expect(saves.some((c) => c.body.progress === 45)).toBe(true);
    });
    hiddenSpy.mockRestore();
  });

  it('updates the progress bar while playing', async () => {
    await readyPlayer();
    expect(screen.getByRole('progressbar', { name: 'Watch progress' }).getAttribute('aria-valuenow')).toBe('42');
    vi.useFakeTimers();
    players[0].time = 300;
    act(() => {
      players[0].emitState(PLAYER_PLAYING);
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole('progressbar', { name: 'Watch progress' }).getAttribute('aria-valuenow')).toBe('50');
  });

  it('auto-marks the video watched when a save reaches 95%', async () => {
    const routes = videoRoutes({
      'PATCH /videos/v1/progress': (request) => ({
        status: 200,
        body: {
          video: {
            ...VIDEO,
            progress: request.body.progress,
            duration: 600,
            watched: request.body.progress >= 570,
          },
        },
      }),
    });
    await readyPlayer(routes);
    act(() => {
      players[0].emitState(PLAYER_PLAYING);
    });
    players[0].time = 570;
    act(() => {
      players[0].emitState(PLAYER_PAUSED);
    });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mark unwatched' }).getAttribute('aria-pressed')).toBe('true'),
    );
  });

  it('toggles watched through PATCH /videos/:id/watch', async () => {
    const { calls } = await readyPlayer();
    const toggle = screen.getByRole('button', { name: 'Mark watched' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Mark unwatched' }).getAttribute('aria-pressed')).toBe('true'),
    );
    expect(calls.some((c) => c.method === 'PATCH' && c.path === '/videos/v1/watch')).toBe(true);
  });

  it('keeps the watched state and shows an error when the toggle fails', async () => {
    await readyPlayer({
      ...videoRoutes(),
      'PATCH /videos/v1/watch': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not update this video.' } },
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Mark watched' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not update this video.');
    expect(screen.getByRole('button', { name: 'Mark watched' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('shows the notes empty state and saves a note at the current time through POST', async () => {
    const { calls } = await readyPlayer();
    expect(await screen.findByRole('heading', { name: 'No notes yet' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    expect(screen.getByText('04:12')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'New idea for revision' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect(await screen.findByText('New idea for revision')).toBeTruthy();
    const post = calls.find((c) => c.method === 'POST' && c.path === '/videos/v1/notes');
    expect(post.body).toEqual({ time: 252, text: 'New idea for revision' });
    expect(screen.queryByLabelText('Note')).toBeNull();
    expect(screen.getByRole('button', { name: 'Seek to 04:12' })).toBeTruthy();
  });

  it('loads notes from GET /videos/:id/notes', async () => {
    const { calls } = await readyPlayer({
      ...videoRoutes(),
      'GET /videos/v1/notes': { status: 200, body: { notes: NOTES } },
    });
    expect(await screen.findByText(NOTES[0].text)).toBeTruthy();
    expect(screen.getByText(NOTES[1].text)).toBeTruthy();
    expect(calls.some((c) => c.method === 'GET' && c.path === '/videos/v1/notes')).toBe(true);
  });

  it('shows a notes loading state, then an error with Retry', async () => {
    let resolveNotes;
    const pending = new Promise((resolve) => {
      resolveNotes = resolve;
    });
    renderPlayerApp('v1', {
      ...videoRoutes(),
      'GET /videos/v1/notes': () => pending,
    });
    await screen.findByRole('heading', { level: 1, name: 'JavaScript in 100 Seconds' });
    expect(await screen.findByText('Loading notes...')).toBeTruthy();
    await act(async () => {
      resolveNotes({
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not load notes.' } },
      });
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load notes.');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('reloads notes on Retry after a notes error', async () => {
    let shouldFail = true;
    const { calls } = await readyPlayer({
      ...videoRoutes(),
      'GET /videos/v1/notes': () =>
        shouldFail
          ? { status: 500, body: { error: { code: 'SERVER_ERROR', message: 'Could not load notes.' } } }
          : { status: 200, body: { notes: NOTES } },
    });
    expect(await screen.findByRole('alert')).toBeTruthy();
    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText(NOTES[0].text)).toBeTruthy();
    expect(calls.filter((c) => c.method === 'GET' && c.path === '/videos/v1/notes')).toHaveLength(2);
  });

  it('rejects a blank note inline and does not call POST', async () => {
    const { calls } = await readyPlayer();
    await screen.findByRole('heading', { name: 'No notes yet' });
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Write a note');
    expect(screen.getByLabelText('Note')).toBeTruthy();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/videos/v1/notes')).toBe(false);
  });

  it('keeps the composer open with the server error when saving a note fails', async () => {
    await readyPlayer({
      ...videoRoutes(),
      'POST /videos/v1/notes': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not save this note.' } },
      },
    });
    await screen.findByRole('heading', { name: 'No notes yet' });
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Keep this text' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not save this note.');
    expect(screen.getByLabelText('Note').value).toBe('Keep this text');
    expect(screen.getByRole('button', { name: 'Save note' })).toBeTruthy();
  });

  it('closes the note composer on Cancel without saving', async () => {
    const { calls } = await readyPlayer();
    await screen.findByRole('heading', { name: 'No notes yet' });
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Note')).toBeNull();
    expect(screen.queryByText('Draft')).toBeNull();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/videos/v1/notes')).toBe(false);
  });

  it('seeks the player when a note timestamp is tapped', async () => {
    await readyPlayer({
      ...videoRoutes(),
      'GET /videos/v1/notes': { status: 200, body: { notes: NOTES } },
    });
    fireEvent.click(await screen.findByRole('button', { name: 'Seek to 00:42' }));
    expect(players[0].seeks).toEqual([{ time: 42, allowSeekAhead: true }]);
    expect(screen.getByRole('progressbar', { name: 'Watch progress' }).getAttribute('aria-valuenow')).toBe('7');
  });

  it('deletes a note through DELETE /notes/:id', async () => {
    const { calls } = await readyPlayer({
      ...videoRoutes(),
      'GET /videos/v1/notes': { status: 200, body: { notes: NOTES } },
    });
    await screen.findByText(NOTES[0].text);
    const item = screen.getByText(NOTES[0].text).closest('li');
    fireEvent.click(within(item).getByRole('button', { name: 'Delete note at 00:42' }));
    await waitFor(() => expect(screen.queryByText(NOTES[0].text)).toBeNull());
    expect(screen.getByText(NOTES[1].text)).toBeTruthy();
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/notes/note-1')).toBe(true);
  });

  it('keeps the note and shows an error when delete fails', async () => {
    await readyPlayer({
      ...videoRoutes(),
      'GET /videos/v1/notes': { status: 200, body: { notes: NOTES } },
      'DELETE /notes/note-1': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not delete this note.' } },
      },
    });
    await screen.findByText(NOTES[0].text);
    const item = screen.getByText(NOTES[0].text).closest('li');
    fireEvent.click(within(item).getByRole('button', { name: 'Delete note at 00:42' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not delete this note.');
    expect(screen.getByText(NOTES[0].text)).toBeTruthy();
  });
});

function renderView(props) {
  return render(
    <MemoryRouter>
      <PlayerView {...props} />
    </MemoryRouter>,
  );
}

describe('PlayerView states', () => {
  it('shows a loading skeleton for the video', () => {
    renderView({ status: 'loading' });
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Loading video...');
    expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });

  it('shows the player placeholder, progress, watched toggle, and notes', () => {
    renderView({
      status: 'ready',
      video: VIDEO,
      notes: NOTES,
      currentTime: VIDEO.progress,
      duration: VIDEO.duration,
      onToggleWatched: () => {},
      onAddNote: () => {},
      onDeleteNote: () => {},
    });
    expect(screen.getByRole('img', { name: 'Video player' })).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Watch progress' }).getAttribute('aria-valuenow')).toBe('42');
    expect(screen.getByText('00:42')).toBeTruthy();
    expect(screen.getByText('01:35')).toBeTruthy();
    expect(screen.getByText('Variables hold values. Use const by default.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mark watched' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('shows the notes empty state when there are no notes', () => {
    renderView({
      status: 'ready',
      video: VIDEO,
      notes: [],
      currentTime: VIDEO.progress,
      duration: VIDEO.duration,
      onToggleWatched: () => {},
      onAddNote: () => {},
      onDeleteNote: () => {},
    });
    expect(screen.getByRole('heading', { name: 'No notes yet' })).toBeTruthy();
    expect(screen.getByText('Add one at the current time.')).toBeTruthy();
  });
});
