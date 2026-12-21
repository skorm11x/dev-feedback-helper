import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom has no matchMedia; components use it for mobile breakpoint checks.
// Backed by a plain flag so vi.restoreAllMocks() can't wipe the stub.
let mediaMatches = false;

/** Makes every matchMedia query report `matches = value` until reset. */
export const stubMatchMedia = (value: boolean) => {
  mediaMatches = value;
};

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  configurable: true,
  value: (query: string) => ({
    matches: mediaMatches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

afterEach(() => {
  mediaMatches = false;
  cleanup();
});
