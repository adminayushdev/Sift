import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ComingSoonModal } from './ComingSoonModal.jsx';

describe('ComingSoonModal', () => {
  it('shows an accessible dialog with the coming soon message', () => {
    render(<ComingSoonModal />);
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    const labelId = dialog.getAttribute('aria-labelledby');
    expect(labelId).toBeTruthy();
    expect(document.getElementById(labelId)?.textContent).toMatch(/Sift is built for mobile/);

    expect(dialog.textContent).toMatch(
      /Sift is built for mobile\. The desktop version is coming soon\./,
    );
    expect(dialog.textContent).toMatch(/phone/i);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('moves focus into the dialog on mount', () => {
    render(<ComingSoonModal />);
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('keeps Tab focus inside the dialog', () => {
    render(
      <>
        <button type="button">Outside</button>
        <ComingSoonModal />
      </>,
    );
    const dialog = screen.getByRole('dialog');
    const outside = screen.getByRole('button', { name: 'Outside' });

    outside.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('blocks page scroll while open and restores it on unmount', () => {
    document.body.style.overflow = 'auto';
    const { unmount } = render(<ComingSoonModal />);
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('auto');
    document.body.style.overflow = '';
  });
});
