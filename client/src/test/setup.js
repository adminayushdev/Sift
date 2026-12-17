import { afterEach, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { installMatchMedia, resetMatchMedia } from './matchMedia.js';

installMatchMedia();

beforeEach(() => {
  resetMatchMedia();
});

afterEach(() => {
  cleanup();
});
