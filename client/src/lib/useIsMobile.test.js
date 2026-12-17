import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useIsMobile } from './useIsMobile.js';
import { listenerCount, MOBILE_QUERY, setMobile } from '../test/matchMedia.js';

describe('useIsMobile', () => {
  it('returns true on a phone-width screen', () => {
    setMobile(true);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
  });

  it('returns false on a tablet or desktop screen', () => {
    setMobile(false);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);
  });

  it('updates when the viewport width crosses the breakpoint', () => {
    setMobile(false);
    const { result } = renderHook(() => useIsMobile());
    expect(result.current).toBe(false);

    act(() => setMobile(true));
    expect(result.current).toBe(true);

    act(() => setMobile(false));
    expect(result.current).toBe(false);
  });

  it('removes its matchMedia listener on unmount', () => {
    const { unmount } = renderHook(() => useIsMobile());
    expect(listenerCount(MOBILE_QUERY)).toBe(1);
    unmount();
    expect(listenerCount(MOBILE_QUERY)).toBe(0);
  });
});
