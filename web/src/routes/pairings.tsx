import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { Show } from 'solid-js';

import { createTypeSettings } from '../features/axes/type-settings';
import { useFontLibrary, useWorkspaceStore } from '../features/library/context';
import { createPairings, defaultPairing, type Pairing } from '../features/pairings/pairings';
import { PairingsWorkbench } from '../features/pairings/PairingsWorkbench';
import { styleOf } from '../features/scenarios/font-style';
import { createSampleText } from '../features/scenarios/sample-text';
import { useApi } from '../features/share/context';
import { shareLink } from '../features/share/share';
import { Loader } from '../ui/Loader';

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
   * Shares the current pairing with each font's own settings.
   *
   * @param current - The pairing.
   * @returns The absolute private link.
   */
  const share = (current: Pairing) => {
    const roles = [
      ['heading', current.heading],
      ['body', current.body],
      ...(current.accent ? [['accent', current.accent] as const] : []),
    ] as const;
    const fonts = roles.map(([role, id]) => {
      const entry = library.find(id);
      const style = entry ? styleOf(entry, typeSettings.of(entry.id, entry.info)) : undefined;
      return {
        role,
        hash: id,
        variation: style?.variation ?? 'normal',
        features: style?.features ?? 'normal',
      };
    });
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
          onShare={() => {
            const current = pairing();
            return current ? share(current) : Promise.reject(new Error('Choose fonts first.'));
          }}
        />
      </Show>
    </main>
  );
}
