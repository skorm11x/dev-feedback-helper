import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFeedbackTheme, resolveThemeMode } from '../../src/utils/theme';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('resolveThemeMode', () => {
  it('returns explicit modes unchanged', () => {
    expect(resolveThemeMode('light')).toBe('light');
    expect(resolveThemeMode('dark')).toBe('dark');
  });

  it('falls back to light for auto when matchMedia is unavailable', () => {
    // jsdom does not implement window.matchMedia
    expect(resolveThemeMode('auto')).toBe('light');
    expect(resolveThemeMode(undefined)).toBe('light');
  });

  it('follows prefers-color-scheme when set to auto', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: true, media: query }));
    expect(resolveThemeMode('auto')).toBe('dark');
  });
});

describe('createFeedbackTheme', () => {
  it('builds a palette with the resolved mode and primary color', () => {
    const theme = createFeedbackTheme('dark', '#7c3aed');
    expect(theme.palette.mode).toBe('dark');
    expect(theme.palette.primary.main).toBe('#7c3aed');
    expect(theme.palette.background.paper).toBe('#121212');
  });

  it('builds a light palette', () => {
    const theme = createFeedbackTheme('light', '#10b981');
    expect(theme.palette.mode).toBe('light');
    expect(theme.palette.primary.main).toBe('#10b981');
  });
});
