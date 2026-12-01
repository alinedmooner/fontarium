import type { Accessor } from 'solid-js';
import { createEffect, createSignal } from 'solid-js';

/** The two themes of the design system. */
export type Theme = 'light' | 'dark';

/** `localStorage` key holding the user's explicit choice. */
export const THEME_STORAGE_KEY = 'fontarium:theme';

/**
 * What the theme controller needs from the outside world. Injected so tests
 * can run without touching the real page, storage or media queries.
 */
export interface ThemeEnvironment {
  /** Where the explicit choice is persisted. */
  storage: Pick<Storage, 'getItem' | 'setItem'>;
  /** Whether the operating system asks for a dark theme. */
  prefersDark: () => boolean;
  /** Element that receives `data-theme` (the `<html>` element in the app). */
  root: HTMLElement;
}

/** Public API of {@link createThemeController}. */
export interface ThemeController {
  /** The active theme. */
  theme: Accessor<Theme>;
  /** Sets and persists a theme. Call from event handlers. */
  setTheme: (theme: Theme) => void;
  /** Switches to the other theme. Call from event handlers. */
  toggle: () => void;
}

/**
 * The real browser environment: `localStorage`, `prefers-color-scheme` and
 * `<html>`.
 *
 * @returns The environment for {@link createThemeController}.
 */
export function browserThemeEnvironment(): ThemeEnvironment {
  return {
    storage: window.localStorage,
    prefersDark: () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    root: document.documentElement,
  };
}

/**
 * Reads a stored theme, ignoring anything that is not a known theme.
 *
 * @param storage - The storage to read.
 * @returns The stored theme, or `undefined`.
 */
function readStoredTheme(storage: ThemeEnvironment['storage']): Theme | undefined {
  const value = storage.getItem(THEME_STORAGE_KEY);
  return value === 'light' || value === 'dark' ? value : undefined;
}

/**
 * Light/dark theme state as a reactive primitive.
 *
 * Starts from the stored choice, else the operating system preference, keeps
 * `data-theme` on the root element in sync, and persists explicit changes.
 * Must run inside a reactive owner (a component or `createRoot`).
 *
 * @param environment - Storage, media query and root element. Defaults to the browser.
 * @returns The current theme and setters.
 */
export function createThemeController(
  environment: ThemeEnvironment = browserThemeEnvironment(),
): ThemeController {
  const initial =
    readStoredTheme(environment.storage) ?? (environment.prefersDark() ? 'dark' : 'light');
  const [theme, setThemeSignal] = createSignal<Theme>(initial);

  createEffect(
    () => theme(),
    (value) => {
      environment.root.dataset.theme = value;
    },
  );

  const setTheme = (next: Theme) => {
    setThemeSignal(next);
    environment.storage.setItem(THEME_STORAGE_KEY, next);
  };

  return {
    theme,
    setTheme,
    toggle: () => {
      setTheme(theme() === 'dark' ? 'light' : 'dark');
    },
  };
}

/**
 * Inline script for the document head. It applies the theme before the first
 * paint so a dark-theme user never sees a light flash.
 */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;
