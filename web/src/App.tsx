import { Title } from '@solidjs/meta';
import { useLocation } from '@solidjs/router';
import type { Element } from 'solid-js';
import { Loading } from 'solid-js';

import './design-system/alined-labs.css';
import './brand/brand.css';
import './app/app.css';
import { AppShell } from './app/AppShell';
import { NAV_LINKS } from './app/navigation';
import { AccountContext, createAccount } from './app/account';
import { createThemeController } from './app/theme';
import { useApi } from './features/share/context';
import { FontLibraryProvider } from './features/library/context';
import { Router } from './router';
import { Loader } from './ui/Loader';

/**
 * Container for the application chrome: wires the router location and the
 * theme controller into the presentational {@link AppShell}.
 *
 * @param props - The routed page.
 * @param props.children - The page for the current route.
 */
function Shell(props: { children?: Element }) {
  const location = useLocation();
  const theme = createThemeController();
  const account = createAccount(useApi());
  return (
    <AppShell
      links={NAV_LINKS}
      currentPath={location.pathname}
      theme={theme.theme()}
      onToggleTheme={theme.toggle}
      account={account.state()}
      onSignOut={() => {
        void account.signOut();
      }}
    >
      <AccountContext value={account}>
        <FontLibraryProvider>{props.children}</FontLibraryProvider>
      </AccountContext>
    </AppShell>
  );
}

/**
 * Application root: mounts the router, the chrome and a loading boundary for
 * code-split routes.
 */
export default function App() {
  return (
    <Router>
      {(props) => (
        <Shell>
          <Title>Fontarium</Title>
          <Loading
            fallback={
              <main id="main" class="al-container page">
                <Loader label="Loading page" />
              </main>
            }
          >
            {props.children}
          </Loading>
        </Shell>
      )}
    </Router>
  );
}
