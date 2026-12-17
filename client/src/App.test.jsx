import { describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from './App.jsx';
import { setMobile } from './test/matchMedia.js';

function renderApp() {
  return render(
    <MemoryRouter>
      <App />
    </MemoryRouter>,
  );
}

describe('App gate', () => {
  it('shows the app and no modal on phone width', () => {
    setMobile(true);
    renderApp();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Library' })).toBeTruthy();
    expect(screen.getByText('Sift')).toBeTruthy();
    expect(document.querySelector('[inert]')).toBeNull();
  });

  it('shows the modal and hides the app from screen readers on desktop width', () => {
    setMobile(false);
    renderApp();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Library' })).toBeNull();
    expect(document.querySelector('[inert]')).toBeTruthy();
  });

  it('switches live when the viewport width changes', () => {
    setMobile(false);
    renderApp();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Library' })).toBeNull();

    act(() => setMobile(true));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Library' })).toBeTruthy();

    act(() => setMobile(false));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Library' })).toBeNull();
  });
});
