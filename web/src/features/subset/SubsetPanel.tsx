import { Check, Download } from 'lucide';
import { For, Show, createSignal } from 'solid-js';

import { formatBytes } from '../../lib/format';
import type { SubsetInput } from '../../platform/api/generated/SubsetInput';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { Icon } from '../../ui/Icon';
import './subset.css';

/** Character sets offered, in the server's ids. */
const PRESETS = [
  { id: 'latin', label: 'Latin' },
  { id: 'latin-ext', label: 'Latin Extended' },
  { id: 'cyrillic', label: 'Cyrillic' },
  { id: 'greek', label: 'Greek' },
  { id: 'vietnamese', label: 'Vietnamese' },
] as const;

/** Props for {@link SubsetPanel}. */
export interface SubsetPanelProps {
  /** Size of the full WOFF2, for comparison. */
  originalSize: number;
  /** Size of the last subset, once made. */
  lastSize?: number;
  /** A subset is being made. */
  busy: boolean;
  /** Makes and downloads a subset. */
  onSubset: (input: SubsetInput) => void;
}

/**
 * Choose character sets and extra characters, then download a WOFF2 with
 * only those. Presentational.
 *
 * @param props - See {@link SubsetPanelProps}.
 */
export function SubsetPanel(props: SubsetPanelProps) {
  const [chosen, setChosen] = createSignal<readonly string[]>(['latin']);
  const [text, setText] = createSignal('');
  const toggle = (id: string, on: boolean) => {
    setChosen((current) =>
      PRESETS.map((preset) => preset.id).filter((preset) =>
        preset === id ? on : current.includes(preset),
      ),
    );
  };

  return (
    <div class="subset">
      <fieldset class="subset__sets">
        <legend class="al-field__label">Character sets</legend>
        <For each={PRESETS}>
          {(preset) => (
            <label class="al-check">
              <input
                type="checkbox"
                checked={chosen().includes(preset.id)}
                onChange={(event) => {
                  toggle(preset.id, event.currentTarget.checked);
                }}
              />
              <span class="al-check__box" aria-hidden="true">
                <Icon icon={Check} />
              </span>
              <span>{preset.label}</span>
            </label>
          )}
        </For>
      </fieldset>
      <TextField
        class="subset__text"
        label="Extra characters"
        help="Symbols or letters outside the sets, such as → or ✓."
        value={text()}
        onInput={setText}
      />
      <div class="subset__actions">
        <Button
          variant="secondary"
          icon={Download}
          loading={props.busy}
          disabled={chosen().length === 0 && text().length === 0}
          onClick={() => {
            props.onSubset({ presets: [...chosen()], text: text() });
          }}
        >
          Download subset
        </Button>
        <Show when={props.lastSize}>
          {(size) => (
            <p class="muted subset__result">
              {`Last subset: ${formatBytes(size())}, from ${formatBytes(props.originalSize)}.`}
            </p>
          )}
        </Show>
      </div>
    </div>
  );
}
