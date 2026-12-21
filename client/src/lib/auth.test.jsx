import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from './auth.jsx';
import { mockFetch } from '../test/fetch.js';

function Probe() {
  const { user, loading } = useAuth();
  return <p>{loading ? 'loading' : user ? `user:${user.email}` : 'anon'}</p>;
}

function Actions() {
  const { user, login, signup, logout } = useAuth();
  return (
    <>
      <p>{user ? `user:${user.email}` : 'anon'}</p>
      <button onClick={() => login('a@b.com', 'password123')}>login</button>
      <button onClick={() => signup('a@b.com', 'password123')}>signup</button>
      <button onClick={() => logout()}>logout</button>
    </>
  );
}

const USER = { id: 'u1', email: 'a@b.com' };
const UNAUTHORIZED = { status: 401, body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } } };

describe('AuthProvider', () => {
  it('restores the session from GET /api/auth/me on load', async () => {
    const { calls } = mockFetch({ 'GET /auth/me': { status: 200, body: { user: USER } } });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect(screen.getByText('loading')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('user:a@b.com')).toBeTruthy());
    expect(calls[0].path).toBe('/auth/me');
    expect(calls[0].options.credentials).toBe('include');
  });

  it('treats a 401 from /me as logged out', async () => {
    mockFetch({ 'GET /auth/me': UNAUTHORIZED });
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText('anon')).toBeTruthy());
  });

  it('logs in through POST /api/auth/login and stores the user', async () => {
    const { calls } = mockFetch({
      'GET /auth/me': UNAUTHORIZED,
      'POST /auth/login': { status: 200, body: { user: USER } },
    });
    render(
      <AuthProvider>
        <Actions />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText('anon')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'login' }));
    await waitFor(() => expect(screen.getByText('user:a@b.com')).toBeTruthy());
    const call = calls.find((c) => c.path === '/auth/login');
    expect(call.method).toBe('POST');
    expect(call.body).toEqual({ email: 'a@b.com', password: 'password123' });
  });

  it('signs up through POST /api/auth/signup and stores the user', async () => {
    const { calls } = mockFetch({
      'GET /auth/me': UNAUTHORIZED,
      'POST /auth/signup': { status: 201, body: { user: USER } },
    });
    render(
      <AuthProvider>
        <Actions />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText('anon')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'signup' }));
    await waitFor(() => expect(screen.getByText('user:a@b.com')).toBeTruthy());
    expect(calls.some((c) => c.method === 'POST' && c.path === '/auth/signup')).toBe(true);
  });

  it('logs out through POST /api/auth/logout and clears the user', async () => {
    const { calls } = mockFetch({
      'GET /auth/me': { status: 200, body: { user: USER } },
      'POST /auth/logout': { status: 200, body: { ok: true } },
    });
    render(
      <AuthProvider>
        <Actions />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText('user:a@b.com')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'logout' }));
    await waitFor(() => expect(screen.getByText('anon')).toBeTruthy());
    expect(calls.some((c) => c.method === 'POST' && c.path === '/auth/logout')).toBe(true);
  });

  it('throws when useAuth is used outside AuthProvider', () => {
    const originalError = console.error;
    console.error = () => {};
    try {
      expect(() => render(<Probe />)).toThrow('useAuth must be used inside AuthProvider');
    } finally {
      console.error = originalError;
    }
  });
});
