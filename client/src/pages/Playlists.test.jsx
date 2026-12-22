import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Playlists, { PlaylistsView } from './Playlists.jsx';
import { mockFetch } from '../test/fetch.js';

const PLAYLISTS = [
  { id: 'p1', name: 'Learning', isDefault: true, videoCount: 3 },
  { id: 'p2', name: 'JavaScript', isDefault: false, videoCount: 1 },
  { id: 'p3', name: 'Design', isDefault: false, videoCount: 2 },
];

const LIST_OK = { 'GET /playlists': { status: 200, body: { playlists: PLAYLISTS } } };

async function renderPlaylists(routes = LIST_OK) {
  const { calls } = mockFetch(routes);
  render(
    <MemoryRouter>
      <Playlists />
    </MemoryRouter>,
  );
  await screen.findByRole('link', { name: /Learning/ });
  return { calls };
}

describe('Playlists page', () => {
  it('shows loading skeletons, then playlists from GET /playlists with counts and lock badge', async () => {
    let resolveList;
    const pending = new Promise((resolve) => {
      resolveList = resolve;
    });
    mockFetch({ 'GET /playlists': () => pending });
    render(
      <MemoryRouter>
        <Playlists />
      </MemoryRouter>,
    );
    expect(screen.getByRole('status').textContent).toContain('Loading playlists...');

    await act(async () => {
      resolveList({ status: 200, body: { playlists: PLAYLISTS } });
    });

    expect(screen.getByRole('heading', { level: 1, name: 'Playlists' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New playlist' })).toBeTruthy();

    const learning = screen.getByRole('link', { name: /Learning/ });
    expect(learning.getAttribute('href')).toBe('/playlists/p1');
    expect(learning.textContent).toContain('3 videos');
    expect(learning.textContent).toContain('Locked');

    const javascript = screen.getByRole('link', { name: /JavaScript/ });
    expect(javascript.getAttribute('href')).toBe('/playlists/p2');
    expect(javascript.textContent).toContain('1 video');

    const design = screen.getByRole('link', { name: /Design/ });
    expect(design.getAttribute('href')).toBe('/playlists/p3');
    expect(design.textContent).toContain('2 videos');
    expect(design.textContent).not.toContain('Locked');
  });

  it('shows an error banner with Retry when GET /playlists fails and reloads on Retry', async () => {
    let shouldFail = true;
    const { calls } = mockFetch({
      'GET /playlists': () =>
        shouldFail
          ? { status: 500, body: { error: { code: 'SERVER_ERROR', message: 'Could not load your playlists.' } } }
          : { status: 200, body: { playlists: PLAYLISTS } },
    });
    render(
      <MemoryRouter>
        <Playlists />
      </MemoryRouter>,
    );
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not load your playlists.');
    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('link', { name: /Learning/ })).toBeTruthy();
    expect(calls.filter((c) => c.method === 'GET' && c.path === '/playlists')).toHaveLength(2);
  });

  it('opens the new playlist sheet with a name field and closes on Cancel', async () => {
    await renderPlaylists();
    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'New playlist' });
    expect(within(dialog).getByLabelText('Name')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Create playlist' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('rejects a blank playlist name inline and does not call POST', async () => {
    const { calls } = await renderPlaylists();
    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'New playlist' });
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: '   ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create playlist' }));
    expect(within(dialog).getByText('Playlist name is required')).toBeTruthy();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(screen.getByRole('dialog', { name: 'New playlist' })).toBeTruthy();
  });

  it('creates a playlist through POST /playlists with a trimmed name and shows a loading state', async () => {
    const NEW_PLAYLIST = { id: 'p4', name: 'Math', isDefault: false, videoCount: 0 };
    let resolvePost;
    const postPromise = new Promise((resolve) => {
      resolvePost = resolve;
    });
    const { calls } = mockFetch({
      'GET /playlists': { status: 200, body: { playlists: PLAYLISTS } },
      'POST /playlists': () => postPromise,
    });
    render(
      <MemoryRouter>
        <Playlists />
      </MemoryRouter>,
    );
    await screen.findByRole('link', { name: /Learning/ });
    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'New playlist' });
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: '  Math  ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create playlist' }));
    const pendingButton = await within(dialog).findByRole('button', { name: 'Creating...' });
    expect(pendingButton.disabled).toBe(true);

    await act(async () => {
      resolvePost({ status: 201, body: { playlist: NEW_PLAYLIST } });
    });

    expect(await screen.findByRole('link', { name: /Math/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Math/ }).getAttribute('href')).toBe('/playlists/p4');
    expect(screen.queryByRole('dialog')).toBeNull();
    const post = calls.find((c) => c.method === 'POST' && c.path === '/playlists');
    expect(post.body).toEqual({ name: 'Math' });
  });

  it('shows the server error inline and keeps the sheet open when creating fails', async () => {
    await renderPlaylists({
      'GET /playlists': { status: 200, body: { playlists: PLAYLISTS } },
      'POST /playlists': {
        status: 400,
        body: { error: { code: 'PLAYLIST_EXISTS', message: 'A playlist with this name already exists' } },
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'New playlist' });
    fireEvent.change(within(dialog).getByLabelText('Name'), { target: { value: 'Design' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create playlist' }));
    const alert = await within(dialog).findByRole('alert');
    expect(alert.textContent).toContain('A playlist with this name already exists');
    expect(screen.getByRole('dialog', { name: 'New playlist' })).toBeTruthy();
    expect(within(dialog).getByLabelText('Name').value).toBe('Design');
    expect(within(dialog).getByRole('button', { name: 'Create playlist' }).disabled).toBe(false);
  });
});

describe('PlaylistsView states', () => {
  it('shows a status message with three skeleton cards while loading', () => {
    render(<PlaylistsView status="loading" />);
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Loading playlists...');
    expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  });

  it('shows the empty state with a create button when there are no playlists', () => {
    render(
      <MemoryRouter>
        <PlaylistsView status="ready" playlists={[]} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'No playlists yet' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Create your first playlist' }));
    expect(screen.getByRole('dialog', { name: 'New playlist' })).toBeTruthy();
  });

  it('shows an error banner with Retry', () => {
    const onRetry = vi.fn();
    render(
      <MemoryRouter>
        <PlaylistsView status="error" error="Could not load your playlists." onRetry={onRetry} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('alert').textContent).toContain('Could not load your playlists.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
