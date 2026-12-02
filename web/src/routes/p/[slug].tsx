import { Title } from '@solidjs/meta';
import type { RouteProps } from '@solidjs/router';
import { Errored, Loading, createMemo } from 'solid-js';

import { createBrowserFontLoader } from '../../platform/font-loader';
import { scenarioById } from '../../features/scenarios/registry';
import { useApi } from '../../features/share/context';
import { SharedView } from '../../features/share/SharedView';
import { Loader } from '../../ui/Loader';

/**
 * CSS family a shared font is loaded under, from its WOFF2 URL
 * (`/files/<hash>.woff2`).
 *
 * @param woff2Url - The font's URL.
 * @returns A family unique to the file.
 */
function familyOf(woff2Url: string): string {
  const hash = /\/files\/([0-9a-f]{12})/.exec(woff2Url)?.[1] ?? 'unknown';
  return `fx-shared-${hash}`;
}

/**
 * Shared page: opens a private link, loads its fonts from the server and
 * shows the pairing or comparison read-only.
 *
 * @param props - Route props with the slug.
 */
export default function SharedPage(props: RouteProps<'/p/:slug'>) {
  const api = useApi();
  const loader = createBrowserFontLoader();
  const view = createMemo(async () => {
    const shared = await api.getShare(props.params.slug);
    await Promise.all(
      shared.fonts.map(async (font) => {
        const bytes = await (await fetch(font.woff2Url)).arrayBuffer();
        // Cover every weight: a variable font then follows `font-weight`
        // along its axis, and a static font is used as it is.
        await loader.load(familyOf(font.woff2Url), bytes, { weight: '1 1000' });
      }),
    );
    return shared;
  });

  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Errored
        fallback={() => (
          <>
            <Title>Link not found · Fontarium</Title>
            <h1>This link does not open anything.</h1>
            <p>
              It may have been mistyped, or its fonts were deleted. <a href="/">Go to Fontarium</a>
            </p>
          </>
        )}
      >
        <Loading fallback={<Loader label="Opening the shared fonts" />}>
          <Title>{`Shared ${view().kind} · Fontarium`}</Title>
          <header class="page-intro">
            <p class="al-eyebrow">{`Shared ${view().kind} · ${scenarioById(view().scenario).label}`}</p>
            <h1 class="page-intro__title">
              {view()
                .fonts.map((font) => font.family)
                .join(' + ') || 'Shared fonts'}
            </h1>
            <p class="page-intro__lead">
              A read-only view someone shared with you. <a href="/">Try your own fonts</a>
            </p>
          </header>
          <div class="shared">
            <SharedView view={view()} familyOf={familyOf} />
          </div>
        </Loading>
      </Errored>
    </main>
  );
}
