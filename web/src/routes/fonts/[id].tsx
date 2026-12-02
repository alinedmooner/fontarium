import { Title } from '@solidjs/meta';
import type { RouteProps } from '@solidjs/router';
import { Show, createEffect } from 'solid-js';

import { useAccount } from '../../app/account';
import { AddToCollection } from '../../features/collections/AddToCollection';
import { useCollections } from '../../features/collections/use-collections';
import { publishEligibility } from '../../features/licensing/eligibility';
import { PublishPanel } from '../../features/licensing/PublishPanel';
import { createPublishing } from '../../features/licensing/use-publishing';
import { useApi } from '../../features/share/context';

import { useFontLibrary } from '../../features/library/context';
import { FontDetails } from '../../features/library/FontDetails';
import { Loader } from '../../ui/Loader';
import { SectionHeader } from '../../ui/SectionHeader';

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
  const publishing = createPublishing(useApi(), () => props.params.id);
  createEffect(
    () => account.state().status === 'signed-in' && props.params.id,
    (load) => {
      if (load) void publishing.refresh();
    },
  );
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
              <div class="account-sections">
                <SectionHeader
                  label="Account"
                  title="Collections."
                  description="Group the fonts you use together."
                  hairline
                >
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
                </SectionHeader>
                <SectionHeader
                  label="Account"
                  title="Publishing."
                  description="Fonts are private until you publish them."
                  hairline
                >
                  <PublishPanel
                    eligibility={publishEligibility(entry().info)}
                    visibility={
                      publishing.serverFont()?.visibility === 'public' ? 'public' : 'private'
                    }
                    busy={publishing.busy()}
                    onPublish={(declareRights) => {
                      const bytes = library.bytes(entry().id);
                      if (!bytes) return;
                      void publishing.publish(
                        { hash: entry().id, bytes, fileName: entry().fileName },
                        declareRights,
                      );
                    }}
                    onUnpublish={() => {
                      void publishing.unpublish();
                    }}
                  />
                  <Show when={publishing.error()}>
                    {(message) => (
                      <p class="share__error" role="alert">
                        {message()}
                      </p>
                    )}
                  </Show>
                </SectionHeader>
              </div>
            </Show>
          </>
        )}
      </Show>
    </main>
  );
}
