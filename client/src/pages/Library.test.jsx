import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import Library, { LibraryView } from './Library.jsx';
import { SAMPLE_PLAYLISTS } from '../lib/sampleData.js';
import { mockFetch } from '../test/fetch.js';

const VIDEOS = [
  {
    id: 'v1',
    title: 'JavaScript in 100 Seconds',
    thumbnail: 'https://i.ytimg.com/vi/1/hqdefault.jpg',
    watched: false,
    progress: 0,
    playlistIds: [],
  },
  {
    id: 'v2',
    title: 'CSS Grid Layout Crash Course for Beginners',
    thumbnail: 'https://i.ytimg.com/vi/2/hqdefault.jpg',
    watched: true,
    progress: 600,
    playlistIds: [],
  },
  {
    id: 'v3',
    title: 'How to Focus While Studying',
    thumbnail: 'https://i.ytimg.com/vi/3/hqdefault.jpg',
    watched: false,
    progress: 0,
    playlistIds: [],
  },
];

const LIST_OK = { 'GET /videos': { status: 200, body: { videos: VIDEOS } } };
const LIST_ERROR = {
  status: 500,
  body: { error: { code: 'SERVER_ERROR', message: 'Could not load your videos.' } },
};

function cardFor(title) {
  return screen.getByRole('heading', { name: title }).closest('article');
}

async function renderLibrary(routes = LIST_OK) {
  const { calls } = mockFetch(routes);
  const view = render(<Library />);
  await screen.findByRole('heading', { name: 'JavaScript in 100 Seconds' });
  return { ...view, calls };
}

describe('Library page', () => {
  it('shows loading skeletons, then the videos from GET /videos', async () => {
    let resolveList;
    const pending = new Promise((resolve) => {
      resolveList = resolve;
    });
    mockFetch({ 'GET /videos': () => pending });
    render(<Library />);
    expect(screen.getByRole('status').textContent).toContain('Loading videos...');

    await act(async () => {
      resolveList({ status: 200, body: { videos: VIDEOS } });
    });
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows the empty state when GET /videos returns no videos', async () => {
    mockFetch({ 'GET /videos': { status: 200, body: { videos: [] } } });
    render(<Library />);
    expect(await screen.findByRole('heading', { name: 'No videos yet' })).toBeTruthy();
  });

  it('shows an error banner with Retry when GET /videos fails and reloads on Retry', async () => {
    let shouldFail = true;
    const { calls } = mockFetch({
      'GET /videos': () =>
        shouldFail
          ? LIST_ERROR
          : { status: 200, body: { videos: VIDEOS } },
    });
    render(<Library />);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load your videos.');
    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(
      await screen.findByRole('heading', { name: 'JavaScript in 100 Seconds' }),
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === 'GET' && c.path === '/videos')).toHaveLength(2);
  });

  it('shows the title, search, Add video button, and video cards', async () => {
    await renderLibrary();
    expect(screen.getByRole('heading', { level: 1, name: 'Library' })).toBeTruthy();
    expect(screen.getByLabelText('Search videos')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add video' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeTruthy();
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });

  it('filters videos by title as the user types and shows no results state', async () => {
    await renderLibrary();
    const search = screen.getByLabelText('Search videos');

    fireEvent.change(search, { target: { value: 'css' } });
    expect(
      screen.getByRole('heading', { name: 'CSS Grid Layout Crash Course for Beginners' }),
    ).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeNull();

    fireEvent.change(search, { target: { value: 'zzzz' } });
    expect(screen.getByRole('heading', { name: 'No videos match' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Show all videos' }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(search.value).toBe('');
  });

  it('opens the add video sheet with a playlist picker that defaults to Learning', async () => {
    await renderLibrary();
    fireEvent.click(screen.getByRole('button', { name: 'Add video' }));
    const dialog = screen.getByRole('dialog', { name: 'Add video' });
    expect(within(dialog).getByLabelText('YouTube link')).toBeTruthy();
    expect(within(dialog).getByRole('radio', { name: 'Learning' }).checked).toBe(true);
    expect(within(dialog).queryByRole('radio', { name: 'Design' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('adds a video through POST /videos, shows a loading state, and puts it at the top', async () => {
    const NEW_VIDEO = {
      id: 'v9',
      title: 'New Video',
      thumbnail: 'https://i.ytimg.com/vi/9/hqdefault.jpg',
      watched: false,
      progress: 0,
      playlistIds: [],
    };
    let resolvePost;
    const postPromise = new Promise((resolve) => {
      resolvePost = resolve;
    });
    const { calls } = mockFetch({
      'GET /videos': { status: 200, body: { videos: VIDEOS } },
      'POST /videos': () => postPromise,
    });
    render(<Library />);
    await screen.findByRole('heading', { name: 'JavaScript in 100 Seconds' });
    fireEvent.click(screen.getByRole('button', { name: 'Add video' }));
    const dialog = screen.getByRole('dialog', { name: 'Add video' });
    const link = 'https://youtu.be/DHjqpvDnNGE';
    fireEvent.change(within(dialog).getByLabelText('YouTube link'), {
      target: { value: link },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const pending = await within(dialog).findByRole('button', { name: 'Adding...' });
    expect(pending.disabled).toBe(true);

    await act(async () => {
      resolvePost({ status: 201, body: { video: NEW_VIDEO } });
    });
    expect(await screen.findByRole('heading', { name: 'New Video' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    const articles = screen.getAllByRole('article');
    expect(within(articles[0]).getByRole('heading', { name: 'New Video' })).toBeTruthy();
    const post = calls.find((c) => c.method === 'POST' && c.path === '/videos');
    expect(post.body).toEqual({ url: link });
  });

  it('shows the server error inline and keeps the sheet open when adding fails', async () => {
    const link = 'https://youtu.be/DHjqpvDnNGE';
    mockFetch({
      'GET /videos': { status: 200, body: { videos: VIDEOS } },
      'POST /videos': {
        status: 400,
        body: {
          error: {
            code: 'VIDEO_UNAVAILABLE',
            message: 'Could not load this YouTube video. It may be private or unavailable.',
          },
        },
      },
    });
    render(<Library />);
    await screen.findByRole('heading', { name: 'JavaScript in 100 Seconds' });
    fireEvent.click(screen.getByRole('button', { name: 'Add video' }));
    const dialog = screen.getByRole('dialog', { name: 'Add video' });
    fireEvent.change(within(dialog).getByLabelText('YouTube link'), {
      target: { value: link },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('Could not load this YouTube video');
    expect(screen.getByRole('dialog', { name: 'Add video' })).toBeTruthy();
    expect(within(dialog).getByLabelText('YouTube link').value).toBe(link);
    expect(within(dialog).getByRole('button', { name: 'Save' }).disabled).toBe(false);
  });

  it('toggles watched through PATCH /videos/:id/watch', async () => {
    const { calls } = await renderLibrary({
      'GET /videos': { status: 200, body: { videos: VIDEOS } },
      'PATCH /videos/v1/watch': {
        status: 200,
        body: { video: { ...VIDEOS[0], watched: true } },
      },
    });
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(within(card).getByRole('button', { name: 'Mark watched' }));
    await waitFor(() =>
      expect(
        within(card).getByRole('button', { name: 'Mark unwatched' }).getAttribute('aria-pressed'),
      ).toBe('true'),
    );
    expect(within(card).getByText('Watched')).toBeTruthy();
    expect(
      calls.some((c) => c.method === 'PATCH' && c.path === '/videos/v1/watch'),
    ).toBe(true);
  });

  it('shows an error and keeps the old watched state when the toggle fails', async () => {
    await renderLibrary({
      'GET /videos': { status: 200, body: { videos: VIDEOS } },
      'PATCH /videos/v1/watch': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not update this video.' } },
      },
    });
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(within(card).getByRole('button', { name: 'Mark watched' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not update this video.');
    expect(within(card).getByRole('button', { name: 'Mark watched' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('deletes a video through DELETE /videos/:id after confirmation', async () => {
    const { calls } = await renderLibrary({
      'GET /videos': { status: 200, body: { videos: VIDEOS } },
      'DELETE /videos/v1': { status: 200, body: { ok: true } },
    });
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(
      within(card).getByRole('button', { name: 'More actions for JavaScript in 100 Seconds' }),
    );
    fireEvent.click(within(card).getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete video' }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeNull(),
    );
    expect(screen.getAllByRole('article')).toHaveLength(2);
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/videos/v1')).toBe(true);
  });

  it('keeps the video and shows an error when delete fails', async () => {
    await renderLibrary({
      'GET /videos': { status: 200, body: { videos: VIDEOS } },
      'DELETE /videos/v1': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not delete this video.' } },
      },
    });
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(
      within(card).getByRole('button', { name: 'More actions for JavaScript in 100 Seconds' }),
    );
    fireEvent.click(within(card).getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete video' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not delete this video.');
    expect(screen.getByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeTruthy();
  });
});

describe('LibraryView states', () => {
  it('shows a status message with three skeleton cards while loading', () => {
    render(<LibraryView status="loading" />);
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Loading videos...');
    expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it('shows the empty state with an add button when there are no videos', () => {
    render(<LibraryView videos={[]} playlists={SAMPLE_PLAYLISTS} />);
    expect(screen.getByRole('heading', { name: 'No videos yet' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add your first video' }));
    expect(screen.getByRole('dialog', { name: 'Add video' })).toBeTruthy();
  });

  it('shows an error banner with Retry', () => {
    const onRetry = vi.fn();
    render(
      <LibraryView status="error" error="Could not load your videos." onRetry={onRetry} />,
    );
    expect(screen.getByRole('alert').textContent).toContain('Could not load your videos.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('LibraryView action errors', () => {
  it('shows an action error banner above the videos', () => {
    render(
      <LibraryView
        status="ready"
        videos={VIDEOS}
        playlists={SAMPLE_PLAYLISTS}
        actionError="Could not delete this video."
      />,
    );
    expect(screen.getByRole('alert').textContent).toContain('Could not delete this video.');
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });
});
