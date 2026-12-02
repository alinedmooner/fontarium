import { Title } from '@solidjs/meta';
import { Errored, Loading, createMemo } from 'solid-js';

import { GalleryView } from '../features/licensing/GalleryView';
import { useApi } from '../features/share/context';
import { createBrowserFontLoader } from '../platform/font-loader';
import { Loader } from '../ui/Loader';

/**
 * CSS family a gallery font is loaded under, from its WOFF2 URL.
 *
 * @param woff2Url - `/files/<hash>.woff2`.
 * @returns A family unique to the file.
 */
function familyOf(woff2Url: string): string {
  const hash = /\/files\/([0-9a-f]{12})/.exec(woff2Url)?.[1] ?? 'unknown';
  return `fx-gallery-${hash}`;
}

/**
 * Public gallery: fonts their owners published, set in themselves. Files are
 * fetched only to render them; the gallery offers no downloads.
 */
export default function GalleryPage() {
  const api = useApi();
  const loader = createBrowserFontLoader();
  const fonts = createMemo(async () => {
    const published = await api.listPublicFonts();
    await Promise.all(
      published.map(async (font) => {
        const bytes = await (await fetch(font.woff2Url)).arrayBuffer();
        await loader.load(familyOf(font.woff2Url), bytes, { weight: '1 1000' });
      }),
    );
    return published;
  });

  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Gallery · Fontarium</Title>
      <header class="page-intro">
        <h1 class="page-intro__title">Gallery.</h1>
        <p class="page-intro__lead">
          Fonts people published under a licence that allows it. Preview them here; get them from
          their designers.
        </p>
      </header>
      <div class="page-section">
        <Errored
          fallback={<p class="muted">The gallery could not be loaded. Try again in a moment.</p>}
        >
          <Loading fallback={<Loader label="Loading the gallery" />}>
            <GalleryView fonts={fonts()} familyOf={familyOf} />
          </Loading>
        </Errored>
      </div>
    </main>
  );
}
