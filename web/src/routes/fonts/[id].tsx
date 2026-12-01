import { Title } from '@solidjs/meta';
import type { RouteProps } from '@solidjs/router';
import { Show } from 'solid-js';

import { useFontLibrary } from '../../features/library/context';
import { FontDetails } from '../../features/library/FontDetails';

/**
 * Font details page. Fonts live in memory, so an unknown id (or a reload
 * before persistence lands) shows a way back to the library.
 *
 * @param props - Route props with the font id.
 */
export default function FontPage(props: RouteProps<'/fonts/:id'>) {
  const library = useFontLibrary();
  const font = () => library.find(props.params.id);
  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Show
        when={font()}
        fallback={
          <>
            <Title>Font not found · Fontarium</Title>
            <h1>Font not found.</h1>
            <p>
              It is not in this browser's library. <a href="/">Back to the library</a>
            </p>
          </>
        }
      >
        {(entry) => (
          <>
            <Title>{`${entry().name} · Fontarium`}</Title>
            <FontDetails font={entry()} />
          </>
        )}
      </Show>
    </main>
  );
}
