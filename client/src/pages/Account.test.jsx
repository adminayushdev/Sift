import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../lib/auth.jsx';
import Account from './Account.jsx';
import { mockFetch } from '../test/fetch.js';

const USER = { id: 'u1', email: 'a@b.com' };

function renderAccount() {
  return render(
    <MemoryRouter initialEntries={['/account']}>
      <AuthProvider>
        <Routes>
          <Route path="/account" element={<Account />} />
          <Route path="/login" element={<p>Login form</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe('Account page', () => {
  it('shows the account email and logs out to the login page', async () => {
    const { calls } = mockFetch({
      'GET /auth/me': { status: 200, body: { user: USER } },
      'POST /auth/logout': { status: 200, body: { ok: true } },
    });
    renderAccount();
    expect(await screen.findByText('a@b.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(await screen.findByText('Login form')).toBeTruthy();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/auth/logout')).toBe(true);
  });

  it('shows an error when logout fails', async () => {
    mockFetch({
      'GET /auth/me': { status: 200, body: { user: USER } },
      'POST /auth/logout': {
        status: 500,
        body: { error: { code: 'SERVER_ERROR', message: 'Could not log out' } },
      },
    });
    renderAccount();
    expect(await screen.findByText('a@b.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Could not log out');
    expect(screen.getByText('a@b.com')).toBeTruthy();
  });

  it('sends a logged-out user to the login page', async () => {
    mockFetch({
      'GET /auth/me': {
        status: 401,
        body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } },
      },
    });
    renderAccount();
    await waitFor(() => expect(screen.getByText('Login form')).toBeTruthy());
  });
});
