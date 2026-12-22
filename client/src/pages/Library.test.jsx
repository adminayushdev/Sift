import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Library, { LibraryView } from './Library.jsx';
import { SAMPLE_PLAYLISTS } from '../lib/sampleData.js';

function cardFor(title) {
  return screen.getByRole('heading', { name: title }).closest('article');
}

describe('Library page', () => {
  it('shows the title, search, Add video button, and video cards', () => {
    render(<Library />);
    expect(screen.getByRole('heading', { level: 1, name: 'Library' })).toBeTruthy();
    expect(screen.getByLabelText('Search videos')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add video' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeTruthy();
    expect(screen.getAllByRole('article')).toHaveLength(3);
  });

  it('opens the add video sheet with a playlist picker that defaults to Learning', () => {
    render(<Library />);
    fireEvent.click(screen.getByRole('button', { name: 'Add video' }));
    const dialog = screen.getByRole('dialog', { name: 'Add video' });
    expect(within(dialog).getByLabelText('YouTube link')).toBeTruthy();
    expect(within(dialog).getByRole('radio', { name: 'Learning' }).checked).toBe(true);
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole('radio', { name: 'Design' }));
    expect(within(dialog).getByRole('radio', { name: 'Design' }).checked).toBe(true);
    expect(within(dialog).getByRole('radio', { name: 'Learning' }).checked).toBe(false);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('filters videos by title as the user types and shows no results state', () => {
    render(<Library />);
    const search = screen.getByLabelText('Search videos');

    fireEvent.change(search, { target: { value: 'css' } });
    expect(screen.getByRole('heading', { name: 'CSS Grid Layout Crash Course for Beginners' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeNull();

    fireEvent.change(search, { target: { value: 'zzzz' } });
    expect(screen.getByRole('heading', { name: 'No videos match' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Show all videos' }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(search.value).toBe('');
  });

  it('toggles watched locally', () => {
    render(<Library />);
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(within(card).getByRole('button', { name: 'Mark watched' }));
    const toggle = within(card).getByRole('button', { name: 'Mark unwatched' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(within(card).getByText('Watched')).toBeTruthy();
  });

  it('removes a video locally after delete confirmation', () => {
    render(<Library />);
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(within(card).getByRole('button', { name: 'More actions for JavaScript in 100 Seconds' }));
    fireEvent.click(within(card).getByRole('menuitem', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete video' }));
    expect(screen.queryByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(2);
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
