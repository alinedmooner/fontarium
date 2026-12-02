import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { Show } from 'solid-js';

import { createTypeSettings } from '../features/axes/type-settings';
import { libraryImageExport } from '../features/export-image/library-image';
import { useFontLibrary, useWorkspaceStore } from '../features/library/context';
import { PreviewWorkbench } from '../features/scenarios/PreviewWorkbench';
import { createSampleText } from '../features/scenarios/sample-text';
import { Loader } from '../ui/Loader';

/**
 * Preview page. Keeps the chosen font and scenario in the URL, so the view
 * survives reloads and can be bookmarked, and the sample text in the workspace.
 */
export default function Preview() {
  const library = useFontLibrary();
  const store = useWorkspaceStore();
  const text = createSampleText(store);
  const typeSettings = createTypeSettings(store);
  const [params, setParams] = useSearchParams<{ font: string; scenario: string }>();

  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Preview · Fontarium</Title>
      <header class="page-intro">
        <h1 class="page-intro__title">See your fonts in real layouts.</h1>
        <p class="page-intro__lead">
          Pick a font and a layout, then write your own text. Every layout uses the same words.
        </p>
      </header>
      <Show when={!library.restoring()} fallback={<Loader label="Restoring your library" />}>
        <PreviewWorkbench
          fonts={library.fonts}
          typeSettings={typeSettings}
          fontId={params.font}
          scenarioId={params.scenario}
          text={text.value()}
          onFontChange={(font) => {
            setParams({ font });
          }}
          onScenarioChange={(scenario) => {
            setParams({ scenario });
          }}
          onTextChange={(changes) => {
            void text.update(changes);
          }}
          onExportImage={(node) =>
            libraryImageExport(
              library,
              [params.font ?? library.fonts[0]?.id ?? ''],
              params.scenario,
            )(node)
          }
          onTextReset={() => {
            void text.reset();
          }}
        />
      </Show>
    </main>
  );
}
