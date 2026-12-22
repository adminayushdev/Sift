import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Inbox } from 'lucide-react';
import { EmptyState } from './EmptyState.jsx';

describe('EmptyState', () => {
  it('shows the title, message, and action', () => {
    render(
      <EmptyState
        icon={Inbox}
        title="No videos yet"
        message="Paste a YouTube link to save your first video."
        action={<button type="button">Add your first video</button>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No videos yet' })).toBeTruthy();
    expect(screen.getByText('Paste a YouTube link to save your first video.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add your first video' })).toBeTruthy();
  });
});
