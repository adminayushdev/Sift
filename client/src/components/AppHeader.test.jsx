import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AppHeader } from './AppHeader.jsx';
import { AuthProvider } from '../lib/auth.jsx';
import { mockFetch } from '../test/fetch.js';

const USER = { id: 'u1', email: 'ana@example.com' };
const UNAUTHORIZED = {
  status: 401,
  body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } },
};

function renderHeader(routes) {
  const { calls } = mockFetch(routes);
  const view = render(
    <MemoryRouter>
      <AuthProvider>
        <AppHeader />
      </AuthProvider>
    </MemoryRouter>,
  );
  return { ...view, calls };
}

describe('AppHeader', () => {
  it('shows the Sift brand as a link to the library', async () => {
    renderHeader({ 'GET /auth/me': UNAUTHORIZED });
    const brand = screen.getByRole('link', { name: 'Sift' });
    expect(brand.getAttribute('href')).toBe('/');
    expect(screen.getByRole('banner')).toBeTruthy();
    await screen.findByRole('link', { name: 'Account' });
  });

  it('shows an Account link to /login for logged-out users', async () => {
    renderHeader({ 'GET /auth/me': UNAUTHORIZED });
    const account = await screen.findByRole('link', { name: 'Account' });
    expect(account.getAttribute('href')).toBe('/login');
  });

  it('shows the user initial and a logout button for logged-in users', async () => {
    const { calls } = renderHeader({
      'GET /auth/me': { status: 200, body: { user: USER } },
      'POST /auth/logout': { status: 200, body: { ok: true } },
    });
    const logout = await screen.findByRole('button', { name: 'Log out' });
    expect(screen.queryByRole('link', { name: 'Account' })).toBeNull();
    expect(screen.getByTitle('ana@example.com').textContent).toBe('A');
    fireEvent.click(logout);
    await waitFor(() => expect(screen.getByRole('link', { name: 'Account' })).toBeTruthy());
    expect(calls.some((c) => c.method === 'POST' && c.path === '/auth/logout')).toBe(true);
  });
});
