import { Title } from '@solidjs/meta';
import { Match, Show, Switch } from 'solid-js';

import { useAccount } from '../app/account';
import { CollectionsView } from '../features/collections/CollectionsView';
import { useCollections } from '../features/collections/use-collections';
import { useFontLibrary } from '../features/library/context';
import { Loader } from '../ui/Loader';

/**
 * Collections page: the signed-in account's collections, or a way to sign in.
 */
export default function CollectionsPage() {
  const account = useAccount();
  const library = useFontLibrary();
  const collections = useCollections();

  const items = () =>
    collections.list().map((collection) => ({
      id: collection.id,
      name: collection.name,
      fonts: collections.fontsOf(collection.id).map((font) => ({
        id: font.id,
        hash: font.hash,
        name: `${font.family} ${font.style}`,
        inLibrary: library.find(font.hash) !== undefined,
      })),
    }));

  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Collections · Fontarium</Title>
      <header class="page-intro">
        <h1 class="page-intro__title">Collections.</h1>
        <p class="page-intro__lead">
          Group the fonts you use together. Collections belong to your account, so they follow you
          to any browser.
        </p>
      </header>
      <div class="page-section">
        <Switch>
          <Match when={account.state().status === 'unknown'}>
            <Loader label="Checking your account" />
          </Match>
          <Match when={account.state().status === 'signed-out'}>
            <p class="muted">
              Sign in to keep collections.{' '}
              <a href="/auth/github/login" rel="external">
                Sign in with GitHub
              </a>
            </p>
          </Match>
          <Match when={collections.loading()}>
            <Loader label="Loading collections" />
          </Match>
          <Match when={true}>
            <CollectionsView
              collections={items()}
              onCreate={(name) => {
                void collections.create(name);
              }}
              onRename={(id, name) => {
                void collections.rename(id, name);
              }}
              onDelete={(id) => {
                void collections.remove(id);
              }}
              onRemoveFont={(id, hash) => {
                void collections.removeFont(id, hash);
              }}
            />
          </Match>
        </Switch>
        <Show when={collections.error()}>
          {(message) => (
            <p class="share__error" role="alert">
              {message()}
            </p>
          )}
        </Show>
      </div>
    </main>
  );
}
