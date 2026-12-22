import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import PlaylistDetail from './PlaylistDetail.jsx';

function renderDetail(id) {
  return render(
    <MemoryRouter initialEntries={[`/playlists/${id}`]}>
      <Routes>
        <Route path="/playlists/:id" element={<PlaylistDetail />} />
      </Routes>
    </MemoryRouter>,
  );
}

function cardFor(title) {
  return screen.getByRole('heading', { name: title }).closest('article');
}

describe('PlaylistDetail page', () => {
  it('shows the Learning playlist with back link, rename, warning, and videos without chips', () => {
    renderDetail('learning');
    expect(screen.getByRole('heading', { level: 1, name: 'Learning' })).toBeTruthy();
    const back = screen.getByRole('link', { name: 'Back to playlists' });
    expect(back.getAttribute('href')).toBe('/playlists');
    expect(screen.getByRole('button', { name: 'Rename playlist' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Delete playlist' })).toBeNull();
    expect(
      screen.getByText('Videos removed from Learning are deleted from your library.'),
    ).toBeTruthy();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.queryByRole('list', { name: 'Playlists' })).toBeNull();
  });

  it('shows rename and delete for a normal playlist and only its videos', () => {
    renderDetail('design');
    expect(screen.getByRole('heading', { level: 1, name: 'Design' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Rename playlist' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete playlist' })).toBeTruthy();
    expect(screen.queryByText(/Videos removed from/)).toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'CSS Grid Layout Crash Course for Beginners' })).toBeTruthy();
  });

  it('removes a video from a normal playlist after confirmation', () => {
    renderDetail('design');
    const card = cardFor('CSS Grid Layout Crash Course for Beginners');
    fireEvent.click(
      within(card).getByRole('button', {
        name: 'More actions for CSS Grid Layout Crash Course for Beginners',
      }),
    );
    fireEvent.click(within(card).getByRole('menuitem', { name: 'Remove from playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove from playlist?' });
    expect(dialog.textContent).toContain('The video stays in your library.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    expect(
      screen.queryByRole('heading', { name: 'CSS Grid Layout Crash Course for Beginners' }),
    ).toBeNull();
    expect(screen.getByRole('heading', { name: 'No videos yet' })).toBeTruthy();
  });

  it('warns that removing from Learning deletes the video from the library', () => {
    renderDetail('learning');
    const card = cardFor('JavaScript in 100 Seconds');
    fireEvent.click(
      within(card).getByRole('button', { name: 'More actions for JavaScript in 100 Seconds' }),
    );
    fireEvent.click(within(card).getByRole('menuitem', { name: 'Remove from playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Remove from Learning?' });
    expect(dialog.textContent).toContain('deleted from your library');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove' }));
    expect(screen.queryByRole('heading', { name: 'JavaScript in 100 Seconds' })).toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it('opens the rename sheet with the current name', () => {
    renderDetail('learning');
    fireEvent.click(screen.getByRole('button', { name: 'Rename playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Rename playlist' });
    expect(within(dialog).getByLabelText('Name').value).toBe('Learning');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens the delete sheet and explains that videos move to Learning', () => {
    renderDetail('design');
    fireEvent.click(screen.getByRole('button', { name: 'Delete playlist' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete playlist?' });
    expect(dialog.textContent).toContain('move to Learning');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a not found state for an unknown playlist', () => {
    renderDetail('missing');
    expect(screen.getByRole('heading', { name: 'Playlist not found' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to playlists' }).getAttribute('href')).toBe(
      '/playlists',
    );
  });
});
