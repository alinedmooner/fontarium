import { Title } from '@solidjs/meta';
import { useSearchParams } from '@solidjs/router';
import { Show } from 'solid-js';

import { useFontLibrary } from '../features/library/context';
import { TypeScaleView } from '../features/typescale/TypeScaleView';
import { Loader } from '../ui/Loader';

/** Base size when the URL names none, in pixels. */
const DEFAULT_BASE = 16;

/**
 * Type scale page. Font, base size and ratio live in the URL, so a scale can
 * be bookmarked and shared.
 */
export default function ScalePage() {
  const library = useFontLibrary();
  const [params, setParams] = useSearchParams<{ font: string; base: string; ratio: string }>();
  const base = () => {
    const value = Number(params.base);
    return Number.isFinite(value) && value >= 8 && value <= 32 ? value : DEFAULT_BASE;
  };

  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Type scale · Fontarium</Title>
      <header class="page-intro">
        <h1 class="page-intro__title">Build a type scale.</h1>
        <p class="page-intro__lead">
          Pick a base size and a ratio, see every step in your font, then copy the sizes as CSS.
        </p>
      </header>
      <div class="page-section">
        <Show when={!library.restoring()} fallback={<Loader label="Restoring your library" />}>
          <TypeScaleView
            fonts={library.fonts.map((entry) => ({
              id: entry.id,
              name: entry.name,
              cssFamily: entry.cssFamily,
            }))}
            fontId={params.font}
            base={base()}
            ratioId={params.ratio}
            onFontChange={(font) => {
              setParams({ font });
            }}
            onBaseChange={(value) => {
              setParams({ base: String(value) });
            }}
            onRatioChange={(ratio) => {
              setParams({ ratio });
            }}
          />
        </Show>
      </div>
    </main>
  );
}
