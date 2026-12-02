import type { Accessor } from 'solid-js';
import { createContext, createSignal, useContext } from 'solid-js';

import type { ApiClient } from '../platform/api-client';

/** Who is using the app, as far as the server knows. */
export type AccountState =
  | { status: 'unknown' }
  | { status: 'signed-out'; signInAvailable: boolean }
  | { status: 'signed-in'; login: string; name: string | null; avatarUrl: string | null };

/** The account as a reactive primitive. */
export interface AccountController {
  /** Current state. */
  state: Accessor<AccountState>;
  /** Resolves once the server has answered (or failed to). */
  loaded: Promise<void>;
  /** Ends the session. Call from event handlers. */
  signOut: () => Promise<void>;
}

/**
 * Asks the server who is signed in. Without a server (plain `pnpm dev`) the
 * app still works: it is simply signed out with no sign-in on offer.
 *
 * @param api - The server API.
 * @returns The controller.
 */
export function createAccount(api: ApiClient): AccountController {
  const [state, setState] = createSignal<AccountState>({ status: 'unknown' });
  let signInAvailable = false;

  const loaded = (async () => {
    // Leave the creating scope before writing.
    await Promise.resolve();
    try {
      const me = await api.getMe();
      signInAvailable = me.signInAvailable;
      setState(
        me.user
          ? {
              status: 'signed-in',
              login: me.user.login,
              name: me.user.name,
              avatarUrl: me.user.avatarUrl,
            }
          : { status: 'signed-out', signInAvailable },
      );
    } catch {
      setState({ status: 'signed-out', signInAvailable: false });
    }
  })();

  return {
    state,
    loaded,
    async signOut() {
      await api.signOut();
      setState({ status: 'signed-out', signInAvailable });
    },
  };
}

/** The account, shared with routes. */
export const AccountContext = createContext<AccountController>({
  state: () => ({ status: 'signed-out', signInAvailable: false }),
  loaded: Promise.resolve(),
  signOut: () => Promise.resolve(),
});

/**
 * Reads the account from context.
 *
 * @returns The account controller.
 */
export function useAccount(): AccountController {
  return useContext(AccountContext);
}
