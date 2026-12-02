import { createTheme, type Theme } from '@mui/material';
import type { FeedbackTheme } from '../types';

export type ResolvedThemeMode = 'light' | 'dark';

/**
 * Resolves a FeedbackTheme to a concrete palette mode.
 * 'auto' follows `prefers-color-scheme`; falls back to 'light' where
 * matchMedia is unavailable (SSR, jsdom).
 */
export const resolveThemeMode = (theme: FeedbackTheme | undefined): ResolvedThemeMode => {
  const pref = theme ?? 'auto';
  if (pref !== 'auto') return pref;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
};

export const createFeedbackTheme = (mode: ResolvedThemeMode, primaryColor: string): Theme =>
  createTheme({
    palette: {
      mode,
      primary: { main: primaryColor },
    },
  });
