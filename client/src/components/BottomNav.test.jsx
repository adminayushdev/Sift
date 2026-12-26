import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { BottomNav } from './BottomNav.jsx';

function renderNav(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <BottomNav />
    </MemoryRouter>,
  );
}

describe('BottomNav', () => {
  it('shows three tabs: Library, Playlists, Account', () => {
    renderNav('/');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    const links = screen.getAllByRole('link');
    expect(nav.contains(links[0])).toBe(true);
    expect(links.map((link) => link.textContent)).toEqual(['Library', 'Playlists', 'Account']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/playlists', '/account']);
  });

  it('marks the current tab as active', () => {
    renderNav('/');
    const current = screen.getAllByRole('link').map((link) => link.getAttribute('aria-current'));
    expect(current).toEqual(['page', null, null]);
  });

  it('keeps Playlists active on a playlist detail page', () => {
    renderNav('/playlists/abc');
    const current = screen.getAllByRole('link').map((link) => link.getAttribute('aria-current'));
    expect(current).toEqual([null, 'page', null]);
  });

  it('is hidden on the login page', () => {
    renderNav('/login');
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
  });

  it('is hidden on the player page', () => {
    renderNav('/watch/video-1');
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull();
  });
});
