import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ProgressBar } from './ProgressBar.jsx';

describe('ProgressBar', () => {
  it('shows the rounded percent and label', () => {
    render(<ProgressBar value={42.6} label="Watch progress" />);
    const bar = screen.getByRole('progressbar', { name: 'Watch progress' });
    expect(bar.getAttribute('aria-valuenow')).toBe('43');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
  });

  it('clamps values outside 0 to 100', () => {
    const { rerender } = render(<ProgressBar value={-10} label="Progress" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('0');
    rerender(<ProgressBar value={180} label="Progress" />);
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
  });
});
