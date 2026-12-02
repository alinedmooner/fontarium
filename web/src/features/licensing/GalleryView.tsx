import { For, Show } from 'solid-js';

import type { PublicFont } from '../../platform/api/generated/PublicFont';
import { Badge } from '../../ui/Badge';
import { LICENSE_LABELS } from '../library/labels';
import './licensing.css';

/** Props for {@link GalleryView}. */
export interface GalleryViewProps {
  /** Published fonts. */
  fonts: readonly PublicFont[];
  /** CSS family a font was loaded under, by WOFF2 URL. */
  familyOf: (woff2Url: string) => string;
}

/** Sample shown for every font. */
const SPECIMEN = 'The quick brown fox jumps over the lazy dog.';

/**
 * The public gallery: each font set in itself, with its licence.
 * Presentational; the route loads the faces.
 *
 * @param props - See {@link GalleryViewProps}.
 */
export function GalleryView(props: GalleryViewProps) {
  return (
    <Show when={props.fonts.length > 0} fallback={<p class="muted">Nothing is published yet.</p>}>
      <ul class="gallery">
        <For each={props.fonts}>
          {(font) => (
            <li class="gallery__item">
              <div class="gallery__head">
                <h2 class="gallery__name">{`${font.family} ${font.style}`}</h2>
                <Badge tone={LICENSE_LABELS[font.license].tone}>
                  {LICENSE_LABELS[font.license].short}
                </Badge>
              </div>
              <p
                class="gallery__specimen"
                style={{ 'font-family': `"${props.familyOf(font.woff2Url)}", var(--font-sans)` }}
              >
                {SPECIMEN}
              </p>
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}
