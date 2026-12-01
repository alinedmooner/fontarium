import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { THEME_STORAGE_KEY, createThemeController, type ThemeEnvironment } from './theme';

/** Builds an in-memory environment so tests never touch the real page. */
function fakeEnvironment(stored: string | null, prefersDark = false) {
  const values = new Map<string, string>();
  if (stored !== null) values.set(THEME_STORAGE_KEY, stored);
  const root = document.createElement('html');
  const env: ThemeEnvironment = {
    storage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => {
        values.set(key, value);
      },
    },
    prefersDark: () => prefersDark,
    root,
  };
  return { env, values, root };
}

describe('createThemeController', () => {
  test('starts from the stored theme', () => {
    const { env, root } = fakeEnvironment('dark', false);
    createRoot((dispose) => {
      const theme = createThemeController(env);
      flush();
      expect(theme.theme()).toBe('dark');
      expect(root.dataset.theme).toBe('dark');
      dispose();
    });
  });

  test('falls back to the operating system preference', () => {
    const { env } = fakeEnvironment(null, true);
    createRoot((dispose) => {
      expect(createThemeController(env).theme()).toBe('dark');
      dispose();
    });
  });

  test('ignores unknown stored values', () => {
    const { env } = fakeEnvironment('sepia', false);
    createRoot((dispose) => {
      expect(createThemeController(env).theme()).toBe('light');
      dispose();
    });
  });

  test('toggles, persists the choice and updates the document root', () => {
    const { env, values, root } = fakeEnvironment('light');
    const { theme, dispose } = createRoot((dispose) => ({
      theme: createThemeController(env),
      dispose,
    }));
    // Toggle from outside the owner, as an event handler would.
    theme.toggle();
    flush();
    expect(theme.theme()).toBe('dark');
    expect(values.get(THEME_STORAGE_KEY)).toBe('dark');
    expect(root.dataset.theme).toBe('dark');
    dispose();
  });
});
