import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ErrorBanner } from './ErrorBanner.jsx';

describe('ErrorBanner', () => {
  it('shows the message as an alert', () => {
    render(<ErrorBanner message="Could not load your videos." />);
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Could not load your videos.');
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('calls onRetry when Retry is tapped', () => {
    const onRetry = vi.fn();
    render(<ErrorBanner message="Could not load your videos." onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
