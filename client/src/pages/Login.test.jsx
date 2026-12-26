import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AuthProvider } from '../lib/auth.jsx';
import Login from './Login.jsx';
import { mockFetch } from '../test/fetch.js';

const USER = { id: 'u1', email: 'a@b.com' };
const UNAUTHORIZED = {
  status: 401,
  body: { error: { code: 'UNAUTHORIZED', message: 'Please log in' } },
};

function renderLogin(initial = '/login') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<p>Library home</p>} />
          <Route path="/playlists" element={<p>Playlist home</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function showForm() {
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Log in' })).toBeTruthy());
}

describe('Login page', () => {
  it('shows login/signup tabs and email and password fields', async () => {
    mockFetch({ 'GET /auth/me': UNAUTHORIZED });
    renderLogin();
    await showForm();
    expect(screen.getByRole('tab', { name: 'Sign up' })).toBeTruthy();
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Log in' })).toBeTruthy();
  });

  it('shows field errors for empty email and password without calling the API', async () => {
    const { calls } = mockFetch({ 'GET /auth/me': UNAUTHORIZED });
    renderLogin();
    await showForm();
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Email is required')).toBeTruthy();
    expect(screen.getByText('Password is required')).toBeTruthy();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('rejects a short password on signup', async () => {
    const { calls } = mockFetch({ 'GET /auth/me': UNAUTHORIZED });
    renderLogin();
    await showForm();
    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'short' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
    expect(await screen.findByText('Password must be at least 8 characters')).toBeTruthy();
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('logs in, shows a loading state, and goes to the library', async () => {
    let resolveLogin;
    const loginPromise = new Promise((resolve) => {
      resolveLogin = resolve;
    });
    const { calls } = mockFetch({
      'GET /auth/me': UNAUTHORIZED,
      'POST /auth/login': () => loginPromise,
    });
    renderLogin();
    await showForm();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    const pending = await screen.findByRole('button', { name: 'Logging in...' });
    expect(pending.disabled).toBe(true);
    resolveLogin({ status: 200, body: { user: USER } });
    expect(await screen.findByText('Library home')).toBeTruthy();
    const call = calls.find((c) => c.path === '/auth/login');
    expect(call.body).toEqual({ email: 'a@b.com', password: 'password123' });
  });

  it('returns to the page the user came from after login', async () => {
    mockFetch({
      'GET /auth/me': UNAUTHORIZED,
      'POST /auth/login': { status: 200, body: { user: USER } },
    });
    renderLogin({ pathname: '/login', state: { from: { pathname: '/playlists' } } });
    await showForm();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Playlist home')).toBeTruthy();
  });

  it('shows the server error banner on a wrong password and stays on the page', async () => {
    mockFetch({
      'GET /auth/me': UNAUTHORIZED,
      'POST /auth/login': {
        status: 401,
        body: { error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect' } },
      },
    });
    renderLogin();
    await showForm();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Email or password is incorrect');
    expect(screen.getByRole('tab', { name: 'Log in' })).toBeTruthy();
  });

  it('signs up through the Sign up tab and goes to the library', async () => {
    const { calls } = mockFetch({
      'GET /auth/me': UNAUTHORIZED,
      'POST /auth/signup': { status: 201, body: { user: USER } },
    });
    renderLogin();
    await showForm();
    fireEvent.click(screen.getByRole('tab', { name: 'Sign up' }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign up' }));
    expect(await screen.findByText('Library home')).toBeTruthy();
    const call = calls.find((c) => c.path === '/auth/signup');
    expect(call.body).toEqual({ email: 'a@b.com', password: 'password123' });
  });

  it('shows the account and logs out for a logged-in user', async () => {
    const { calls } = mockFetch({
      'GET /auth/me': { status: 200, body: { user: USER } },
      'POST /auth/logout': { status: 200, body: { ok: true } },
    });
    renderLogin();
    expect(await screen.findByText('a@b.com')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    await showForm();
    expect(calls.some((c) => c.method === 'POST' && c.path === '/auth/logout')).toBe(true);
  });
});
