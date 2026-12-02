import { Title } from '@solidjs/meta';
import type { RouteProps } from '@solidjs/router';
import { Show, createEffect, createSignal } from 'solid-js';

import { useAccount } from '../../app/account';
import { AddToCollection } from '../../features/collections/AddToCollection';
import { useCollections } from '../../features/collections/use-collections';
import { publishEligibility } from '../../features/licensing/eligibility';
import { PublishPanel } from '../../features/licensing/PublishPanel';
import { createPublishing } from '../../features/licensing/use-publishing';
import { useApi } from '../../features/share/context';
import { SubsetPanel } from '../../features/subset/SubsetPanel';
import { CssExport } from '../../features/export-css/CssExport';
import { exportCss } from '../../features/export-css/css';
import { createTypeSettings } from '../../features/axes/type-settings';
import { styleOf } from '../../features/scenarios/font-style';
import { useFontLibrary, useWorkspaceStore } from '../../features/library/context';
import { downloadSubset, saveFile } from '../../features/subset/subset';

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
  const api = useApi();
  const typeSettings = createTypeSettings(useWorkspaceStore());
  const publishing = createPublishing(api, () => props.params.id);
  const [subsetBusy, setSubsetBusy] = createSignal(false);
  const [subsetSize, setSubsetSize] = createSignal<number>();
  const [subsetError, setSubsetError] = createSignal<string>();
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
            <div class="account-sections">
              <SectionHeader
                label="Export"
                title="Subset."
                description="Keep only the characters your site uses, for a smaller file."
                hairline
              >
                <SubsetPanel
                  originalSize={entry().size}
                  lastSize={subsetSize()}
                  busy={subsetBusy()}
                  onSubset={(input) => {
                    const bytes = library.bytes(entry().id);
                    if (!bytes) return;
                    setSubsetBusy(true);
                    setSubsetError(undefined);
                    downloadSubset(
                      api,
                      saveFile,
                      { hash: entry().id, bytes, fileName: entry().fileName },
                      entry().name,
                      input,
                    )
                      .then(setSubsetSize)
                      .catch((failure: unknown) => {
                        setSubsetError(
                          failure instanceof Error ? failure.message : 'The subset failed.',
                        );
                      })
                      .finally(() => setSubsetBusy(false));
                  }}
                />
                <Show when={subsetError()}>
                  {(message) => (
                    <p class="share__error" role="alert">
                      {message()}
                    </p>
                  )}
                </Show>
              </SectionHeader>
              <SectionHeader
                label="Export"
                title="CSS."
                description="An @font-face rule and a class with your axis and feature settings."
                hairline
              >
                <CssExport
                  css={(() => {
                    const style = styleOf(entry(), typeSettings.of(entry().id, entry().info));
                    return exportCss([
                      {
                        role: 'text',
                        info: entry().info,
                        variation: style.variation,
                        features: style.features,
                      },
                    ]);
                  })()}
                />
              </SectionHeader>
            </div>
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
