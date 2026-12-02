import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { Show } from 'solid-js';

import { createTypeSettings } from '../features/axes/type-settings';
import { parseSelection, serialiseSelection } from '../features/compare/compare';
import { CompareWorkbench } from '../features/compare/CompareWorkbench';
import { libraryImageExport } from '../features/export-image/library-image';
import { useFontLibrary, useWorkspaceStore } from '../features/library/context';
import { createSampleText } from '../features/scenarios/sample-text';
import { useApi } from '../features/share/context';
import { shareLink } from '../features/share/share';
import { Loader } from '../ui/Loader';

/**
 * Compare page. The compared fonts and the layout live in the URL; when the
 * URL names none, the first two fonts are compared.
 */
export default function Compare() {
  const library = useFontLibrary();
  const store = useWorkspaceStore();
  const text = createSampleText(store);
  const typeSettings = createTypeSettings(store);
  const [params, setParams] = useSearchParams<{ fonts: string; scenario: string }>();
  const api = useApi();
  const selected = () => {
    const ids = library.fonts.map((font) => font.id);
    return params.fonts === undefined ? ids.slice(0, 2) : parseSelection(params.fonts, ids);
  };

  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Compare · Fontarium</Title>
      <header class="page-intro">
        <h1 class="page-intro__title">Compare fonts side by side.</h1>
        <p class="page-intro__lead">
          Same layout, same words, same axes. Only the typeface changes.
        </p>
      </header>
      <Show when={!library.restoring()} fallback={<Loader label="Restoring your library" />}>
        <CompareWorkbench
          fonts={library.fonts}
          selected={selected()}
          scenarioId={params.scenario}
          text={text.value()}
          typeSettings={typeSettings}
          onSelectionChange={(ids) => {
            setParams({ fonts: serialiseSelection(ids) });
          }}
          onScenarioChange={(scenario) => {
            setParams({ scenario });
          }}
          onExportImage={(node) => libraryImageExport(library, selected(), params.scenario)(node)}
          onShare={(fonts) =>
            shareLink(
              api,
              { bytes: library.bytes, fileName: (id) => library.find(id)?.fileName },
              {
                kind: 'comparison',
                scenario: params.scenario ?? 'hero',
                text: text.value(),
                fonts: fonts.map((font) => ({
                  role: 'compared' as const,
                  hash: font.id,
                  variation: font.variation,
                  features: font.features,
                })),
              },
              window.location.origin,
            )
          }
        />
      </Show>
    </main>
  );
}
