import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from './App.jsx';
import { setMobile } from './test/matchMedia.js';
import { mockFetch } from './test/fetch.js';

const USER = { id: 'u1', email: 'ana@example.com' };
const LOGGED_IN = {
  'GET /auth/me': { status: 200, body: { user: USER } },
  'GET /videos': { status: 200, body: { videos: [] } },
  'GET /playlists': {
    status: 200,
    body: { playlists: [{ id: 'p1', name: 'Learning', isDefault: true, videoCount: 0 }] },
  },
};
const LOGGED_OUT = {
  'GET /auth/me': {
    status: 401,
    body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } },
  },
};

function renderApp(initial = '/') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <App />
    </MemoryRouter>,
  );
}

describe('App gate', () => {
  it('shows the app and no modal on phone width', async () => {
    setMobile(true);
    mockFetch(LOGGED_IN);
    renderApp();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('heading', { name: 'Library' })).toBeTruthy();
    expect(screen.getByText('Sift')).toBeTruthy();
    expect(document.querySelector('[inert]')).toBeNull();
  });

  it('shows the modal and hides the app from screen readers on desktop width', async () => {
    setMobile(false);
    mockFetch(LOGGED_IN);
    renderApp();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Library' })).toBeNull();
    expect(document.querySelector('[inert]')).toBeTruthy();
    await act(async () => {});
  });

  it('switches live when the viewport width changes', async () => {
    setMobile(false);
    mockFetch(LOGGED_IN);
    renderApp();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Library' })).toBeNull();

    act(() => setMobile(true));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await screen.findByRole('heading', { name: 'Library' })).toBeTruthy();

    act(() => setMobile(false));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Library' })).toBeNull();
    await act(async () => {});
  });

  it('sends logged-out users from a protected page to the login form', async () => {
    setMobile(true);
    mockFetch(LOGGED_OUT);
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Welcome to Sift' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Library' })).toBeNull();
  });

  it('shows a playlist detail page for a logged-in user', async () => {
    setMobile(true);
    mockFetch({
      ...LOGGED_IN,
      'GET /playlists/learning': {
        status: 200,
        body: {
          playlist: { id: 'learning', name: 'Learning', isDefault: true, videoCount: 0 },
          videos: [],
        },
      },
    });
    renderApp('/playlists/learning');
    expect(await screen.findByRole('heading', { level: 1, name: 'Learning' })).toBeTruthy();
    expect(
      screen.getByText('Videos removed from Learning are deleted from your library.'),
    ).toBeTruthy();
  });

  it('redirects a logged-in user from /login to the library', async () => {
    setMobile(true);
    mockFetch(LOGGED_IN);
    renderApp('/login');
    expect(await screen.findByRole('heading', { name: 'Library' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Welcome to Sift' })).toBeNull();
  });

  it('shows the account page at /account for a logged-in user', async () => {
    setMobile(true);
    mockFetch(LOGGED_IN);
    renderApp('/account');
    expect(await screen.findByText('ana@example.com')).toBeTruthy();
    const accountLink = screen.getAllByRole('link').find((link) => link.textContent === 'Account');
    expect(accountLink.getAttribute('aria-current')).toBe('page');
  });
});
