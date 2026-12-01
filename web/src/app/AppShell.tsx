import { Moon, Sun } from 'lucide';
import type { Element } from 'solid-js';
import { For } from 'solid-js';

import { IconButton } from '../ui/Button';
import { LogoMark } from '../ui/LogoMark';
import type { Theme } from './theme';

/** One entry of the primary navigation. */
export interface NavLink {
  /** Route path. */
  href: string;
  /** Visible label, sentence case. */
  label: string;
}

/** Props for {@link AppShell}. */
export interface AppShellProps {
  /** Primary navigation entries, in order. */
  links: readonly NavLink[];
  /** Path of the current route, used for `aria-current`. */
  currentPath: string;
  /** Active theme; the toggle offers the other one. */
  theme: Theme;
  /** Called when the user asks for the other theme. */
  onToggleTheme: () => void;
  /** The page. It must render `<main id="main">` for the skip link. */
  children?: Element;
}

/**
 * Application chrome: skip link, sticky top bar with the brand, the primary
 * navigation and the theme toggle, the page, and the footer.
 *
 * Presentational: routing and theme state are passed in by the container in
 * `App.tsx`, so the shell renders the same in tests and in the app.
 *
 * @param props - See {@link AppShellProps}.
 */
export function AppShell(props: AppShellProps) {
  return (
    <div class="app">
      <header class="app-bar">
        <a class="al-skip" href="#main">
          Skip to content
        </a>
        <div class="al-container app-bar__inner">
          <a class="app-brand" href="/" aria-label="Fontarium home">
            <LogoMark size={24} />
            <span class="app-brand__name">Fontarium</span>
          </a>
          <nav class="app-bar__nav" aria-label="Primary">
            <For each={props.links}>
              {(link) => (
                <a
                  class="al-navlink"
                  href={link.href}
                  aria-current={props.currentPath === link.href ? 'page' : undefined}
                >
                  {link.label}
                </a>
              )}
            </For>
          </nav>
          <IconButton
            icon={props.theme === 'dark' ? Sun : Moon}
            label={props.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            size="sm"
            onClick={() => {
              props.onToggleTheme();
            }}
          />
        </div>
      </header>
      {props.children}
      <footer class="app-footer">
        <div class="al-container app-footer__inner">
          <span>Fontarium · a tool by Alined Labs.</span>
          <span>Fonts you preview never leave your browser.</span>
        </div>
      </footer>
    </div>
  );
}
