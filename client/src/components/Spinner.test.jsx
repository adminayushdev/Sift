import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Spinner } from './Spinner.jsx';

describe('Spinner', () => {
  it('shows a status message', () => {
    render(<Spinner />);
    expect(screen.getByRole('status').textContent).toContain('Loading...');
  });

  it('shows a custom label', () => {
    render(<Spinner label="Loading notes..." />);
    expect(screen.getByRole('status').textContent).toContain('Loading notes...');
  });
});
