import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

  it('opens the actions menu with Add to playlist and Delete', () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    expect(screen.getByRole('menu', { name: 'Video actions' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Add to playlist' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeTruthy();
  });

  it('asks to confirm before deleting', () => {
    const { props } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(screen.getByRole('dialog', { name: 'Delete video?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(props.onDelete).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('deletes the video after confirmation', () => {
    const { props } = renderCard();
    fireEvent.click(screen.getByRole('button', { name: `More actions for ${VIDEO.title}` }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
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
    expect(screen.queryByRole('menuitem', { name: 'Delete' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Add to playlist' })).toBeNull();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove from playlist' }));
    expect(screen.getByRole('dialog', { name: 'Remove from playlist?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    expect(onRemove).toHaveBeenCalledWith('v1');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
