import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AppHeader } from './AppHeader.jsx';

function renderHeader() {
  return render(
    <MemoryRouter>
      <AppHeader />
    </MemoryRouter>,
  );
}

describe('AppHeader', () => {
  it('shows the Sift brand as a link to the library', () => {
    renderHeader();
    const brand = screen.getByRole('link', { name: 'Sift' });
    expect(brand.getAttribute('href')).toBe('/');
    expect(screen.getByRole('banner')).toBeTruthy();
  });

  it('shows an Account placeholder link', () => {
    renderHeader();
    const account = screen.getByRole('link', { name: 'Account' });
    expect(account.getAttribute('href')).toBe('/login');
  });
});
