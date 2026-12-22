import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import Player, { PlayerView } from './Player.jsx';
import { SAMPLE_NOTES, SAMPLE_VIDEOS } from '../lib/sampleData.js';

function renderPlayer(videoId = 'video-1') {
  return render(
    <MemoryRouter initialEntries={[`/watch/${videoId}`]}>
      <Routes>
        <Route path="/watch/:videoId" element={<Player />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Player page', () => {
  it('shows the back bar, player placeholder, progress, watched toggle, and notes', () => {
    renderPlayer();
    expect(screen.getByRole('heading', { level: 1, name: 'JavaScript in 100 Seconds' })).toBeTruthy();
    const back = screen.getByRole('link', { name: 'Back to library' });
    expect(back.getAttribute('href')).toBe('/');
    expect(screen.getByRole('img', { name: 'Video player' })).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Watch progress' }).getAttribute('aria-valuenow')).toBe('42');
    expect(screen.getByRole('button', { name: 'Mark watched' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('heading', { name: 'Notes' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add note' })).toBeTruthy();
    expect(screen.getByText('00:42')).toBeTruthy();
    expect(screen.getByText('01:35')).toBeTruthy();
    expect(screen.getByText('Variables hold values. Use const by default.')).toBeTruthy();
  });

  it('toggles watched locally', () => {
    renderPlayer();
    fireEvent.click(screen.getByRole('button', { name: 'Mark watched' }));
    const toggle = screen.getByRole('button', { name: 'Mark unwatched' });
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens the note composer with the current timestamp and saves a note', () => {
    renderPlayer();
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    expect(screen.getByText('04:12')).toBeTruthy();
    const textarea = screen.getByLabelText('Note');
    fireEvent.change(textarea, { target: { value: 'New idea for revision' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect(screen.getByText('New idea for revision')).toBeTruthy();
    expect(screen.queryByLabelText('Note')).toBeNull();
  });

  it('closes the note composer on Cancel without saving', () => {
    renderPlayer();
    fireEvent.click(screen.getByRole('button', { name: 'Add note' }));
    fireEvent.change(screen.getByLabelText('Note'), { target: { value: 'Draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Note')).toBeNull();
    expect(screen.queryByText('Draft')).toBeNull();
  });

  it('deletes a note locally', () => {
    renderPlayer();
    const noteItem = screen.getByText('Variables hold values. Use const by default.').closest('li');
    fireEvent.click(within(noteItem).getByRole('button', { name: 'Delete note at 00:42' }));
    expect(screen.queryByText('Variables hold values. Use const by default.')).toBeNull();
    expect(screen.getByText('Functions return a value. Check the return type.')).toBeTruthy();
  });

  it('shows an error state with a back link when the video is missing', () => {
    renderPlayer('missing');
    expect(screen.getByRole('alert').textContent).toContain('not found');
    expect(screen.getByRole('link', { name: 'Back to library' }).getAttribute('href')).toBe('/');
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
  const video = SAMPLE_VIDEOS[0];

  it('shows a loading skeleton for the video', () => {
    renderView({ status: 'loading' });
    const status = screen.getByRole('status');
    expect(status.textContent).toContain('Loading video...');
    expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(1);
  });

  it('shows the notes empty state when there are no notes', () => {
    renderView({
      status: 'ready',
      video,
      notes: [],
      currentTime: video.progress,
      onToggleWatched: () => {},
      onAddNote: () => {},
      onDeleteNote: () => {},
    });
    expect(screen.getByRole('heading', { name: 'No notes yet' })).toBeTruthy();
    expect(screen.getByText('Add one at the current time.')).toBeTruthy();
  });

  it('shows the sample notes with the sample player', () => {
    renderView({
      status: 'ready',
      video,
      notes: SAMPLE_NOTES,
      currentTime: video.progress,
      onToggleWatched: () => {},
      onAddNote: () => {},
      onDeleteNote: () => {},
    });
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
