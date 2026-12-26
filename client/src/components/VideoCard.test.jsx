import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { VideoCard } from './VideoCard.jsx';

const PLAYLISTS = [
  { id: 'learning', name: 'Learning', isDefault: true },
  { id: 'javascript', name: 'JavaScript', isDefault: false },
  { id: 'design', name: 'Design', isDefault: false },
];

const VIDEO = {
  id: 'v1',
  title: 'Learn JavaScript in 100 Seconds',
  thumbnail: 'https://i.ytimg.com/vi/DHjqpvDnNGE/hqdefault.jpg',
  watched: false,
  playlistIds: ['learning', 'design'],
  progress: 0,
};

function renderCard(overrides = {}) {
  const props = {
    video: VIDEO,
    playlists: PLAYLISTS,
    onToggleWatched: vi.fn(),
    onDelete: vi.fn(),
    ...overrides,
  };
  return {
    ...render(
      <MemoryRouter>
        <VideoCard {...props} />
      </MemoryRouter>,
    ),
    props,
  };
}

describe('VideoCard', () => {
  it('shows the thumbnail, title, and playlist chips for the video', () => {
    const { container } = renderCard();
    expect(container.querySelector('img').getAttribute('src')).toBe(VIDEO.thumbnail);
    expect(screen.getByRole('heading', { name: VIDEO.title })).toBeTruthy();
    expect(screen.getByText('Learning')).toBeTruthy();
    expect(screen.getByText('Design')).toBeTruthy();
    expect(screen.queryByText('JavaScript')).toBeNull();
  });

  it('links the thumbnail and title to the player page', () => {
    renderCard();
    const titleLink = screen.getByRole('link', { name: VIDEO.title });
    expect(titleLink.getAttribute('href')).toBe('/watch/v1');
    const thumbLink = screen.getByRole('link', { name: `Watch ${VIDEO.title}` });
    expect(thumbLink.getAttribute('href')).toBe('/watch/v1');
  });

  it('gives the title link a 44px minimum touch height and still clamps to two lines', () => {
    renderCard();
    const titleLink = screen.getByRole('link', { name: VIDEO.title });
    expect(titleLink.className).toContain('min-h-11');
    expect(titleLink.className).toContain('items-center');
    expect(titleLink.querySelector('.line-clamp-2')).toBeTruthy();
  });

  it('toggles watched through the watched button', () => {
    const { props } = renderCard();
    const toggle = screen.getByRole('button', { name: 'Mark watched' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggle);
    expect(props.onToggleWatched).toHaveBeenCalledWith('v1');
  });

  it('shows the watched badge and pressed state for a watched video', () => {
    renderCard({ video: { ...VIDEO, watched: true } });
    expect(screen.getByText('Watched')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: 'Mark unwatched' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the video actions sheet with Add to playlist and Delete', () => {
    renderCard({ onAddToPlaylist: vi.fn() });
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    const actions = screen.getByRole('dialog', { name: 'Video actions' });
    expect(within(actions).getByRole('button', { name: 'Add to playlist' })).toBeTruthy();
    expect(within(actions).getByRole('button', { name: 'Delete' })).toBeTruthy();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes the video actions sheet on Escape and backdrop click', () => {
    renderCard();
    const more = screen.getByRole('button', { name: `More actions for ${VIDEO.title}` });
    fireEvent.click(more);
    expect(screen.getByRole('dialog', { name: 'Video actions' })).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(more);
    fireEvent.click(screen.getByLabelText('Close sheet'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('calls onAddToPlaylist and closes the sheet when Add to playlist is tapped', () => {
    const onAddToPlaylist = vi.fn();
    renderCard({ onAddToPlaylist });
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    const actions = screen.getByRole('dialog', { name: 'Video actions' });
    fireEvent.click(within(actions).getByRole('button', { name: 'Add to playlist' }));
    expect(onAddToPlaylist).toHaveBeenCalledWith(VIDEO);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('asks to confirm before deleting', () => {
    const { props } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    const actions = screen.getByRole('dialog', { name: 'Video actions' });
    fireEvent.click(within(actions).getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('dialog', { name: 'Delete video?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onDelete).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('deletes the video after confirmation', () => {
    const { props } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    const actions = screen.getByRole('dialog', { name: 'Video actions' });
    fireEvent.click(within(actions).getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete video' }));
    expect(props.onDelete).toHaveBeenCalledWith('v1');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('offers Remove from playlist with confirmation when onRemove is given', () => {
    const onRemove = vi.fn();
    render(
      <MemoryRouter>
        <VideoCard video={VIDEO} onRemove={onRemove} />
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    const actions = screen.getByRole('dialog', { name: 'Video actions' });
    expect(within(actions).queryByRole('button', { name: 'Add to playlist' })).toBeNull();
    expect(within(actions).queryByRole('button', { name: 'Delete' })).toBeNull();
    fireEvent.click(within(actions).getByRole('button', { name: 'Remove from playlist' }));
    expect(screen.getByRole('dialog', { name: 'Remove from playlist?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onRemove).toHaveBeenCalledWith('v1');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
