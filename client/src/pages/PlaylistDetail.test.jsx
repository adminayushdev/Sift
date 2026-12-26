import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import PlaylistDetail from './PlaylistDetail.jsx';
import { mockFetch } from '../test/fetch.js';

const THUMB = 'https://i.ytimg.com/vi/1/hqdefault.jpg';

const JS_VIDEO = {
  id: 'v1',
  title: 'JavaScript in 100 Seconds',
  thumbnail: THUMB,
  watched: false,
  progress: 0,
  playlistIds: ['p1'],
};
const CSS_VIDEO = {
  id: 'v2',
  title: 'CSS Grid Layout Crash Course for Beginners',
  thumbnail: THUMB,
  watched: false,
  progress: 0,
  playlistIds: ['p1', 'p3'],
};
const FOCUS_VIDEO = {
  id: 'v3',
  title: 'How to Focus While Studying',
  thumbnail: THUMB,
  watched: false,
  progress: 0,
  playlistIds: [],
};

const LEARNING = { id: 'p1', name: 'Learning', isDefault: true, videoCount: 1 };
const DESIGN = { id: 'p3', name: 'Design', isDefault: false, videoCount: 1 };

const LEARNING_BODY = { playlist: LEARNING, videos: [JS_VIDEO] };
const DESIGN_BODY = { playlist: DESIGN, videos: [CSS_VIDEO] };

function setup(id, routes) {
  const mocks = mockFetch(routes);
  render(
    <MemoryRouter initialEntries={[`/playlists/${id}`]}>
      <Routes>
        <Route path="/playlists/:id" element={<PlaylistDetail />} />
        <Route path="/playlists" element={<p>Playlists list page</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return mocks;
}

async function renderDetail(id, routes) {
  const mocks = setup(id, routes);
  await screen.findByRole('heading', { level: 1 });
  return mocks;
}

function cardFor(title) {
  return screen.getByRole('heading', { name: title }).closest('article');
}

describe('PlaylistDetail page', () => {
  it('shows loading skeletons, then the Learning playlist with rename, warning, and no delete action', async () => {
    let resolveDetail;
    const pending = new Promise((resolve) => {
      resolveDetail = resolve;
    });
    setup('p1', { 'GET /playlists/p1': () => pending });

    expect(screen.getByRole('status').textContent).toContain('Loading playlist...');

    await act(async () => {
      resolveDetail({ status: 200, body: LEARNING_BODY });
    });

    expect(screen.getByRole('heading', { level: 1, name: 'Learning' })).toBeTruthy();
    const back = screen.getByRole('link', { name: 'Back to playlists' });
    expect(back.getAttribute('href')).toBe('/playlists');
    expect(screen.getByRole('button', { name: 'Rename playlist' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add videos' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Delete playlist' })).toBeNull();
    expect(
      screen.getByText('Videos removed from Learning are deleted from your library.'),
    ).toBeTruthy();
    expect(screen.getByText('1 video')).toBeTruthy();
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.queryByRole('list', { name: 'Playlists' })).toBeNull();
  });

  it('shows rename, add, and delete for a normal playlist and only its videos', async () => {
    await renderDetail('p3', { 'GET /playlists/p3': { status: 200, body: DESIGN_BODY } });
    expect(screen.getByRole('heading', { level: 1, name: 'Design' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rename playlist' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add videos' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete playlist' })).toBeTruthy();
    expect(screen.queryByText(/Videos removed from/)).toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(
      screen.getByRole('heading', { name: 'CSS Grid Layout Crash Course for Beginners' }),
    ).toBeTruthy();
  });

  it('shows an error banner with Retry when the detail request fails and reloads on Retry', async () => {
    let shouldFail = true;
    const { calls } = setup('p3', {
      'GET /playlists/p3': () =>
        shouldFail
          ? {
              status: 500,
              body: { error: { code: 'SERVER_ERROR', message: 'Could not load this playlist.' } },
            }
          : { status: 200, body: DESIGN_BODY },
    });
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load this playlist.');
    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Design' })).toBeTruthy();
    expect(calls.filter((c) => c.method === 'GET' && c.path === '/playlists/p3')).toHaveLength(2);
  });

  it('shows a not found state for a missing playlist', async () => {
    setup('missing', {
      'GET /playlists/missing': {
        status: 404,
        body: { error: { code: 'NOT_FOUND', message: 'Playlist not found' } },
      },
    });
    expect(await screen.findByRole('heading', { name: 'Playlist not found' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to playlists' }).getAttribute('href')).toBe(
      '/playlists',
    );
  });

  it('removes a video from a normal playlist through DELETE /playlists/:id/videos/:videoId', async () => {
    const { calls } = await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'DELETE /playlists/p3/videos/v2': { status: 200, body: { ok: true } },
    });
    const card = cardFor('CSS Grid Layout Crash Course for Beginners');
    fireEvent.click(
      within(card).getByRole('button', {
        name: 'More actions for CSS Grid Layout Crash Course for Beginners',
      }),
    );
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Video actions' })).getByRole('button', {
        name: 'Remove from playlist',
      }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Remove from playlist?' });
    expect(dialog.textContent).toContain('The video stays in your library.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'CSS Grid Layout Crash Course for Beginners' }),
      ).toBeNull(),
    );
    expect(screen.getByRole('heading', { name: 'No videos yet' })).toBeTruthy();
    expect(screen.getByText('0 videos')).toBeTruthy();
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/playlists/p3/videos/v2')).toBe(
      true,
    );
  });

  it('warns that removing from Learning deletes the video and calls the remove route', async () => {
    const { calls } = await renderDetail('p1', {
      'GET /playlists/p1': { status: 200, body: LEARNING_BODY },
      'DELETE /playlists/p1/videos/v1': { status: 200, body: { ok: true } },
    });
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(
      within(card).getByRole('button', { name: 'More actions for JavaScript in 100 Seconds' }),
    );
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Video actions' })).getByRole('button', {
        name: 'Remove from playlist',
      }),
    );
    const dialog = screen.getByRole('dialog', { name: 'Remove from Learning?' });
    expect(dialog.textContent).toContain('deleted from your library');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeNull(),
    );
    expect(screen.getByRole('heading', { name: 'No videos yet' })).toBeTruthy();
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/playlists/p1/videos/v1')).toBe(
      true,
    );
  });

  it('keeps the video and shows an error when removing fails', async () => {
    await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'DELETE /playlists/p3/videos/v2': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not remove this video.' } },
      },
    });
    const card = cardFor('CSS Grid Layout Crash Course for Beginners');
    fireEvent.click(
      within(card).getByRole('button', {
        name: 'More actions for CSS Grid Layout Crash Course for Beginners',
      }),
    );
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Video actions' })).getByRole('button', {
        name: 'Remove from playlist',
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not remove this video.');
    expect(
      screen.getByRole('heading', { name: 'CSS Grid Layout Crash Course for Beginners' }),
    ).toBeTruthy();
  });

  it('opens the rename sheet with the current name and rejects a blank name', async () => {
    const { calls } = await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rename playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Rename playlist' });
    const input = within(dialog).getByLabelText('Name');
    expect(input.value).toBe('Design');
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(within(dialog).getByText('Playlist name is required')).toBeTruthy();
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false);
  });

  it('renames a playlist through PATCH /playlists/:id with a trimmed name', async () => {
    const { calls } = await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'PATCH /playlists/p3': {
        status: 200,
        body: { playlist: { ...DESIGN, name: 'UI Design' } },
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rename playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Rename playlist' });
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: '  UI Design  ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'UI Design' })).toBeTruthy(),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    const patch = calls.find((c) => c.method === 'PATCH' && c.path === '/playlists/p3');
    expect(patch.body).toEqual({ name: 'UI Design' });
  });

  it('shows the server error inline and keeps the rename sheet open when renaming fails', async () => {
    await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'PATCH /playlists/p3': {
        status: 400,
        body: {
          error: { code: 'PLAYLIST_EXISTS', message: 'A playlist with this name already exists' },
        },
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Rename playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Rename playlist' });
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Learning' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('A playlist with this name already exists');
    expect(screen.getByRole('heading', { level: 1, name: 'Design' })).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Rename playlist' })).toBeTruthy();
  });

  it('deletes a playlist after confirmation and goes back to the playlists page', async () => {
    const { calls } = await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'DELETE /playlists/p3': { status: 200, body: { ok: true } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Delete playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete playlist?' });
    expect(dialog.textContent).toContain('Videos in this playlist move to Learning.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Playlists list page')).toBeTruthy();
    expect(calls.some((c) => c.method === 'DELETE' && c.path === '/playlists/p3')).toBe(true);
  });

  it('keeps the playlist and shows an error when delete fails', async () => {
    await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'DELETE /playlists/p3': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not delete this playlist.' } },
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Delete playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete playlist?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('Could not delete this playlist.');
    expect(screen.getByRole('heading', { level: 1, name: 'Design' })).toBeTruthy();
  });

  it('adds a library video to the playlist from the Add videos sheet', async () => {
    const { calls } = await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'GET /videos': { status: 200, body: { videos: [CSS_VIDEO, JS_VIDEO, FOCUS_VIDEO] } },
      'POST /playlists/p3/videos': {
        status: 200,
        body: { playlist: { ...DESIGN, videoCount: 2 } },
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add videos' }));
    const dialog = screen.getByRole('dialog', { name: 'Add videos' });
    expect(within(dialog).queryByText('CSS Grid Layout Crash Course for Beginners')).toBeNull();
    const row = (await within(dialog).findByText('How to Focus While Studying')).closest('li');
    fireEvent.click(within(row).getByRole('button', { name: 'Add' }));

    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
    expect(screen.getByRole('heading', { name: 'How to Focus While Studying' })).toBeTruthy();
    expect(screen.getByText('2 videos')).toBeTruthy();
    const post = calls.find((c) => c.method === 'POST' && c.path === '/playlists/p3/videos');
    expect(post.body).toEqual({ videoId: 'v3' });
    await waitFor(() =>
      expect(within(dialog).queryByText('How to Focus While Studying')).toBeNull(),
    );
  });

  it('shows an empty message in the Add videos sheet when every library video is already in the playlist', async () => {
    await renderDetail('p3', {
      'GET /playlists/p3': { status: 200, body: DESIGN_BODY },
      'GET /videos': { status: 200, body: { videos: [CSS_VIDEO] } },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add videos' }));
    const dialog = screen.getByRole('dialog', { name: 'Add videos' });
    expect(await within(dialog).findByText('All your videos are in this playlist.')).toBeTruthy();
  });
});
