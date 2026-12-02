import { LogIn, Moon, Sun } from 'lucide';
import type { Element } from 'solid-js';
import { For, Show } from 'solid-js';

import { Wordmark } from '../brand/BrandMark';
import { Button, IconButton } from '../ui/Button';
import { Icon } from '../ui/Icon';
import type { AccountState } from './account';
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
  /** Who is signed in. */
  account: AccountState;
  /** Called when the user signs out. */
  onSignOut: () => void;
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
  const signedIn = () => (props.account.status === 'signed-in' ? props.account : undefined);
  return (
    <div class="app">
      <header class="app-bar">
        <a class="al-skip" href="#main">
          Skip to content
        </a>
        <div class="al-container app-bar__inner">
          <a class="app-brand" href="/" aria-label="Fontarium home">
            <Wordmark size={24} />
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
          <div class="app-bar__account">
            <Show
              when={signedIn()}
              fallback={
                <Show when={props.account.status === 'signed-out' && props.account.signInAvailable}>
                  <a
                    class="al-btn al-btn--secondary al-btn--sm"
                    href="/auth/github/login"
                    rel="external"
                    aria-label="Sign in with GitHub"
                  >
                    <Icon icon={LogIn} class="al-icon--lead" />
                    <span class="al-btn__label" aria-hidden="true">
                      Sign in<span class="app-bar__long"> with GitHub</span>
                    </span>
                  </a>
                </Show>
              }
            >
              {(account) => (
                <>
                  <span class="app-bar__user" title={account().login}>
                    {account().name ?? account().login}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      props.onSignOut();
                    }}
                  >
                    Sign out
                  </Button>
                </>
              )}
            </Show>
          </div>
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
          <span>Fonts stay in your browser unless you share them.</span>
        </div>
      </footer>
    </div>
  );
}
