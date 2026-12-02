import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { Show } from 'solid-js';

import { createTypeSettings } from '../features/axes/type-settings';
import { libraryImageExport } from '../features/export-image/library-image';
import { useFontLibrary, useWorkspaceStore } from '../features/library/context';
import { createPairings, defaultPairing, type Pairing } from '../features/pairings/pairings';
import { PairingsWorkbench } from '../features/pairings/PairingsWorkbench';
import { CssExport } from '../features/export-css/CssExport';
import { exportCss } from '../features/export-css/css';
import { styleOf } from '../features/scenarios/font-style';
import { createSampleText } from '../features/scenarios/sample-text';
import { useApi } from '../features/share/context';
import { shareLink } from '../features/share/share';
import { Loader } from '../ui/Loader';
import { SectionHeader } from '../ui/SectionHeader';

/**
 * Pairings page. The current pairing and layout live in the URL; saved
 * pairings live in the workspace.
 */
export default function Pairings() {
  const library = useFontLibrary();
  const store = useWorkspaceStore();
  const text = createSampleText(store);
  const typeSettings = createTypeSettings(store);
  const pairings = createPairings(store);
  const api = useApi();

  /**
   * Each role of a pairing with its font and that font's own settings.
   *
   * @param current - The pairing.
   * @returns Roles in order: heading, body, then accent when set.
   */
  const rolesOf = (current: Pairing) => {
    const roles = [
      ['heading', current.heading],
      ['body', current.body],
      ...(current.accent ? [['accent', current.accent] as const] : []),
    ] as const;
    return roles.map(([role, id]) => {
      const entry = library.find(id);
      const style = entry ? styleOf(entry, typeSettings.of(entry.id, entry.info)) : undefined;
      return {
        role,
        id,
        entry,
        variation: style?.variation ?? 'normal',
        features: style?.features ?? 'normal',
      };
    });
  };

  /**
   * Shares the current pairing with each font's own settings.
   *
   * @param current - The pairing.
   * @returns The absolute private link.
   */
  const share = (current: Pairing) => {
    const fonts = rolesOf(current).map((font) => ({
      role: font.role,
      hash: font.id,
      variation: font.variation,
      features: font.features,
    }));
    return shareLink(
      api,
      { bytes: library.bytes, fileName: (id) => library.find(id)?.fileName },
      { kind: 'pairing', scenario: params.scenario ?? 'hero', text: text.value(), fonts },
      window.location.origin,
    );
  };
  const [params, setParams] = useSearchParams<{
    heading: string;
    body: string;
    accent: string;
    scenario: string;
  }>();

  const pairing = (): Pairing | undefined => {
    const ids = library.fonts.map((font) => font.id);
    const fallback = defaultPairing(ids);
    if (!fallback) return undefined;
    const known = (id: string | undefined) => (id && ids.includes(id) ? id : undefined);
    const accent = known(params.accent);
    return {
      heading: known(params.heading) ?? fallback.heading,
      body: known(params.body) ?? fallback.body,
      ...(accent ? { accent } : {}),
    };
  };

  /** The current pairing as CSS, once all its fonts are in the library. */
  const pairingCss = () => {
    const current = pairing();
    if (!current) return undefined;
    const fonts = rolesOf(current);
    if (fonts.some((font) => !font.entry)) return undefined;
    return exportCss(
      fonts.flatMap((font) =>
        font.entry
          ? [
              {
                role: font.role,
                info: font.entry.info,
                variation: font.variation,
                features: font.features,
              },
            ]
          : [],
      ),
    );
  };

  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Pair · Fontarium</Title>
      <header class="page-intro">
        <h1 class="page-intro__title">Pair fonts for a real page.</h1>
        <p class="page-intro__lead">
          Choose a font for headings, one for body text and, if you like, one for accents.
        </p>
      </header>
      <Show when={!library.restoring()} fallback={<Loader label="Restoring your library" />}>
        <PairingsWorkbench
          fonts={library.fonts}
          pairing={pairing()}
          scenarioId={params.scenario}
          text={text.value()}
          typeSettings={typeSettings}
          saved={pairings.list()}
          onPairingChange={(next) => {
            setParams({ heading: next.heading, body: next.body, accent: next.accent ?? null });
          }}
          onScenarioChange={(scenario) => {
            setParams({ scenario });
          }}
          onSave={(next) => {
            void pairings.save(next);
          }}
          onRemove={(id) => {
            void pairings.remove(id);
          }}
          onExportImage={(node) => {
            const current = pairing();
            const ids = current ? [current.heading, current.body, current.accent ?? ''] : [];
            return libraryImageExport(library, ids, params.scenario)(node);
          }}
          onShare={() => {
            const current = pairing();
            return current ? share(current) : Promise.reject(new Error('Choose fonts first.'));
          }}
        />
      </Show>
      <Show when={pairingCss()}>
        {(css) => (
          <div class="page-section">
            <SectionHeader
              label="Export"
              title="CSS."
              description="The pairing as a stylesheet: one class per role, with your axis and feature settings."
              hairline
            >
              <CssExport css={css()} />
            </SectionHeader>
          </div>
        )}
      </Show>
    </main>
  );
}
