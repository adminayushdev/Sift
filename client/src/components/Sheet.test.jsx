import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { Sheet } from './Sheet.jsx';

describe('Sheet', () => {
  it('renders nothing when closed', () => {
    render(
      <Sheet open={false} onClose={() => {}} title="Add video">
        <p>Sheet body</p>
      </Sheet>,
    );
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows a labelled dialog with the content when open', () => {
    render(
      <Sheet open onClose={() => {}} title="Add video">
        <p>Sheet body</p>
      </Sheet>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Add video' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByText('Sheet body')).toBeTruthy();
  });

  it('closes from the close button, the backdrop, and Escape', () => {
    const onClose = vi.fn();
    render(
      <Sheet open onClose={onClose} title="Add video">
        <p>Sheet body</p>
      </Sheet>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByLabelText('Close sheet'));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('locks page scroll while open and restores it when closed', () => {
    document.body.style.overflow = 'auto';
    const { rerender } = render(
      <Sheet open onClose={() => {}} title="Add video">
        <p>Sheet body</p>
      </Sheet>,
    );
    expect(document.body.style.overflow).toBe('hidden');
    rerender(
      <Sheet open={false} onClose={() => {}} title="Add video">
        <p>Sheet body</p>
      </Sheet>,
    );
    expect(document.body.style.overflow).toBe('auto');
  });
});
