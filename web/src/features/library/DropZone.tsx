import { Upload } from 'lucide';
import { Show, createSignal } from 'solid-js';

import { plural } from '../../lib/format';
import { Icon } from '../../ui/Icon';
import { Loader } from '../../ui/Loader';
import './library.css';

/** File types offered by the picker. */
const ACCEPT = '.ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2';

/** Props for {@link DropZone}. */
export interface DropZoneProps {
  /** Receives the dropped or chosen files. */
  onFiles: (files: File[]) => void;
  /** Files still being read; shows progress when above zero. */
  pending?: number;
}

/**
 * Drag-and-drop target with a file picker, for keyboard and touch users.
 *
 * Counts nested `dragenter`/`dragleave` events so moving over child elements
 * does not flicker the highlight.
 *
 * @param props - See {@link DropZoneProps}.
 */
export function DropZone(props: DropZoneProps) {
  const [dragging, setDragging] = createSignal(false);
  let depth = 0;

  const take = (list: FileList | null | undefined) => {
    const files = list ? [...list] : [];
    if (files.length > 0) props.onFiles(files);
  };

  return (
    <div
      data-testid="drop-zone"
      class={['drop-zone', { 'is-dragging': dragging() }]}
      onDragEnter={(event) => {
        event.preventDefault();
        depth += 1;
        setDragging(true);
      }}
      onDragOver={(event) => {
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      }}
      onDragLeave={() => {
        depth = Math.max(0, depth - 1);
        if (depth === 0) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        depth = 0;
        setDragging(false);
        take(event.dataTransfer?.files);
      }}
    >
      <Icon icon={Upload} size={24} class="drop-zone__icon" />
      <p class="drop-zone__title">Drop font files here</p>
      <p class="drop-zone__hint">TTF, OTF, WOFF or WOFF2, up to 20 MB each. Nothing is uploaded.</p>
      <label class="al-btn al-btn--secondary drop-zone__pick">
        <input
          type="file"
          class="al-visually-hidden"
          multiple
          accept={ACCEPT}
          onChange={(event) => {
            take(event.currentTarget.files);
            // Let the same file be chosen again after removing it.
            event.currentTarget.value = '';
          }}
        />
        <span class="al-btn__label">Choose fonts</span>
      </label>
      <Show when={(props.pending ?? 0) > 0}>
        <p class="drop-zone__status">
          <Loader label={`Reading ${plural(props.pending ?? 0, 'font', 'fonts')}`} />
          <span aria-hidden="true">Reading…</span>
        </p>
      </Show>
    </div>
  );
}
