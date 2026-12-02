import { Title } from '@solidjs/meta';
import type { RouteProps } from '@solidjs/router';
import { Show } from 'solid-js';

import { useAccount } from '../../app/account';
import { AddToCollection } from '../../features/collections/AddToCollection';
import { useCollections } from '../../features/collections/use-collections';

import { useFontLibrary } from '../../features/library/context';
import { FontDetails } from '../../features/library/FontDetails';
import { Loader } from '../../ui/Loader';

/**
 * Font details page. Waits for the library to restore, then shows the font
 * or, for an unknown id, a way back to the library.
 *
 * @param props - Route props with the font id.
 */
export default function FontPage(props: RouteProps<'/fonts/:id'>) {
  const library = useFontLibrary();
  const font = () => library.find(props.params.id);
  const account = useAccount();
  const collections = useCollections();
  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Show
        when={font()}
        fallback={
          <Show when={!library.restoring()} fallback={<Loader label="Restoring your library" />}>
            <Title>Font not found · Fontarium</Title>
            <h1>Font not found.</h1>
            <p>
              It is not in this browser's library. <a href="/">Back to the library</a>
            </p>
          </Show>
        }
      >
        {(entry) => (
          <>
            <Title>{`${entry().name} · Fontarium`}</Title>
            <FontDetails font={entry()} />
            <Show when={account.state().status === 'signed-in' && !collections.loading()}>
              <section class="page-section" aria-labelledby="collections-title">
                <h2 id="collections-title">Collections</h2>
                <AddToCollection
                  collections={collections.list().map((collection) => ({
                    id: collection.id,
                    name: collection.name,
                    contains: collections.has(collection.id, entry().id),
                  }))}
                  onAdd={(id) => {
                    const bytes = library.bytes(entry().id);
                    if (!bytes) return;
                    void collections.addFont(id, {
                      hash: entry().id,
                      bytes,
                      fileName: entry().fileName,
                    });
                  }}
                />
                <Show when={collections.error()}>
                  {(message) => (
                    <p class="share__error" role="alert">
                      {message()}
                    </p>
                  )}
                </Show>
              </section>
            </Show>
          </>
        )}
      </Show>
    </main>
  );
}
