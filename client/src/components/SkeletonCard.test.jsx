import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { SkeletonCard } from './SkeletonCard.jsx';

describe('SkeletonCard', () => {
  it('is hidden from screen readers', () => {
    const { container } = render(<SkeletonCard />);
    expect(container.firstChild.getAttribute('aria-hidden')).toBe('true');
  });
});
