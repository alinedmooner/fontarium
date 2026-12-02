import type { Accessor } from 'solid-js';
import { createSignal } from 'solid-js';

import type { WorkspaceStore } from '../../platform/workspace-store';

/** The editable text every scenario sets. */
export interface SampleText {
  /** A short line for headlines. */
  headline: string;
  /** A paragraph for body text. */
  paragraph: string;
}

/** Settings key the sample text is saved under. */
export const SAMPLE_TEXT_KEY = 'sample-text';

/** Text used until the user writes their own. Plain English, no lorem ipsum. */
export const DEFAULT_SAMPLE_TEXT: SampleText = {
  headline: 'Type that carries the page.',
  paragraph:
    'Good body text disappears. The reader follows the argument, not the letters, and only notices the type when a word trips them up. Set a paragraph at the size people will read it, then look for the gaps: uneven colour, crowded punctuation, numbers that jump out of the line.',
};

/** The sample text as a reactive primitive. */
export interface SampleTextState {
  /** Current text. */
  value: Accessor<SampleText>;
  /** Resolves once the saved text has been read. */
  loaded: Promise<void>;
  /** Changes some fields and saves the result. */
  update: (changes: Partial<SampleText>) => Promise<void>;
  /** Goes back to {@link DEFAULT_SAMPLE_TEXT}. */
  reset: () => Promise<void>;
}

/**
 * Sample text shared by every scenario, saved in the workspace so it survives
 * reloads. Call `update` and `reset` from event handlers.
 *
 * @param store - Where to save it. Without one the text lives in memory.
 * @returns The state.
 */
export function createSampleText(
  store?: Pick<WorkspaceStore<{ id: string }>, 'getSetting' | 'setSetting'>,
): SampleTextState {
  const [value, setValue] = createSignal<SampleText>(DEFAULT_SAMPLE_TEXT);
  let current = DEFAULT_SAMPLE_TEXT;

  const save = async (next: SampleText) => {
    current = next;
    setValue(next);
    await store?.setSetting(SAMPLE_TEXT_KEY, next).catch(() => undefined);
  };

  const loaded = (async () => {
    // Leave the creating scope before writing.
    await Promise.resolve();
    const saved = await store?.getSetting<SampleText>(SAMPLE_TEXT_KEY).catch(() => undefined);
    if (saved) {
      current = { ...DEFAULT_SAMPLE_TEXT, ...saved };
      setValue(current);
    }
  })();

  return {
    value,
    loaded,
    update: (changes) => save({ ...current, ...changes }),
    reset: () => save(DEFAULT_SAMPLE_TEXT),
  };
}
