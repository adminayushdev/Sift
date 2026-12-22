import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import Playlists, { PlaylistsView } from './Playlists.jsx';
import { SAMPLE_PLAYLISTS } from '../lib/sampleData.js';

function renderPlaylists() {
  return render(
    <MemoryRouter>
      <Playlists />
    </MemoryRouter>,
  );
}

describe('Playlists page', () => {
  it('shows each playlist with its video count, chevron link, and Learning lock badge', () => {
    renderPlaylists();
    expect(screen.getByRole('heading', { level: 1, name: 'Playlists' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'New playlist' })).toBeTruthy();

    const learning = screen.getByRole('link', { name: /Learning/ });
    expect(learning.getAttribute('href')).toBe('/playlists/learning');
    expect(learning.textContent).toContain('3 videos');
    expect(learning.textContent).toContain('Locked');

    const javascript = screen.getByRole('link', { name: /JavaScript/ });
    expect(javascript.getAttribute('href')).toBe('/playlists/javascript');
    expect(javascript.textContent).toContain('1 video');

    const design = screen.getByRole('link', { name: /Design/ });
    expect(design.getAttribute('href')).toBe('/playlists/design');
    expect(design.textContent).toContain('1 video');
    expect(design.textContent).not.toContain('Locked');
  });

  it('opens the new playlist sheet with a name field and closes on Cancel', () => {
    renderPlaylists();
    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'New playlist' });
    expect(within(dialog).getByLabelText('Name')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Create playlist' })).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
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
    render(<PlaylistsView playlists={[]} />);
    expect(screen.getByRole('heading', { name: 'No playlists yet' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Create your first playlist' }));
    expect(screen.getByRole('dialog', { name: 'New playlist' })).toBeTruthy();
  });

  it('shows an error banner with Retry', () => {
    const onRetry = vi.fn();
    render(
      <PlaylistsView status="error" error="Could not load your playlists." onRetry={onRetry} />,
    );
    expect(screen.getByRole('alert').textContent).toContain('Could not load your playlists.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('PlaylistsView with sample data', () => {
  it('renders the default sample playlists', () => {
    render(
      <MemoryRouter>
        <PlaylistsView playlists={SAMPLE_PLAYLISTS} videos={[]} />
      </MemoryRouter>,
    );
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });
});
