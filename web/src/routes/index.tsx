import { Title } from '@solidjs/meta';
import { For, Show } from 'solid-js';

import { useFontLibrary } from '../features/library/context';
import { DropZone } from '../features/library/DropZone';
import { FontCard } from '../features/library/FontCard';
import { Notices } from '../features/library/Notices';
import { plural } from '../lib/format';
import { Loader } from '../ui/Loader';
import { SectionHeader } from '../ui/SectionHeader';

/**
 * Library page: drop fonts, see what was read, and open a font's details.
 */
export default function Library() {
  const library = useFontLibrary();
  return (
    <main id="main" tabindex="-1" class="al-container page">
      <Title>Library · Fontarium</Title>
      <header class="page-intro">
        <h1 class="page-intro__title">Preview your own fonts.</h1>
        <p class="page-intro__lead">
          Drop TTF, OTF, WOFF or WOFF2 files and see them in real layouts. They stay in your
          browser.
        </p>
      </header>
      <DropZone
        pending={library.pending()}
        onFiles={(files) => {
          void library.add(files);
        }}
      />
      <Notices notices={library.notices} onDismiss={library.dismissNotice} />
      <SectionHeader
        index="01"
        label="Library"
        title="Your fonts."
        description={`${plural(library.fonts.length, 'font', 'fonts')} in this browser.`}
      >
        <Show
          when={library.fonts.length > 0}
          fallback={
            <Show
              when={library.restoring()}
              fallback={<p class="muted library__empty">No fonts yet.</p>}
            >
              <p class="muted library__empty">
                <Loader label="Restoring your library" />
              </p>
            </Show>
          }
        >
          <ul class="font-grid">
            <For each={library.fonts}>
              {(font) => (
                <li>
                  <FontCard
                    font={font}
                    onRemove={() => {
                      library.remove(font.id);
                    }}
                  />
                </li>
              )}
            </For>
          </ul>
        </Show>
      </SectionHeader>
    </main>
  );
}
