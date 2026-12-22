import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PageHeader } from './PageHeader.jsx';

describe('PageHeader', () => {
  it('shows the title as the page heading', () => {
    render(<PageHeader title="Library" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Library' })).toBeTruthy();
  });

  it('shows the action next to the title', () => {
    render(<PageHeader title="Playlists" action={<button type="button">New playlist</button>} />);
    expect(screen.getByRole('button', { name: 'New playlist' })).toBeTruthy();
  });
});
