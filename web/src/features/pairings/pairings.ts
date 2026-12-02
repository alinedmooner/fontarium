import type { Accessor } from 'solid-js';
import { createSignal } from 'solid-js';

import type { WorkspaceStore } from '../../platform/workspace-store';

/** Which font plays which role. Values are font ids. */
export interface Pairing {
  /** Headlines and titles. */
  heading: string;
  /** Paragraphs and small print. */
  body: string;
  /** Eyebrows, buttons, meta lines and numerals; the body font when absent. */
  accent?: string;
}

/** A pairing the user kept. */
export interface SavedPairing extends Pairing {
  /** Random id. */
  id: string;
  /** When it was saved, in milliseconds. */
  savedAt: number;
}

/** Settings key the saved pairings live under. */
export const PAIRINGS_KEY = 'pairings';

/**
 * The pairing to start from: the first font for headings and the second for
 * body (or the same font when there is only one).
 *
 * @param ids - Library font ids, in library order.
 * @returns A pairing, or `undefined` for an empty library.
 */
export function defaultPairing(ids: readonly string[]): Pairing | undefined {
  const [first, second] = ids;
  if (first === undefined) return undefined;
  return { heading: first, body: second ?? first };
}

/**
 * Swaps the heading and body fonts.
 *
 * @param pairing - A pairing.
 * @returns The swapped pairing; the accent is kept.
 */
export function swap(pairing: Pairing): Pairing {
  return { ...pairing, heading: pairing.body, body: pairing.heading };
}

/**
 * Names a pairing after its fonts, e.g. `Inter + Lora`.
 *
 * @param pairing - A pairing.
 * @param nameOf - Display name of a font id.
 * @returns The name.
 */
export function pairingName(pairing: Pairing, nameOf: (id: string) => string | undefined): string {
  return [pairing.heading, pairing.body, pairing.accent]
    .filter((id): id is string => id !== undefined)
    .map((id) => nameOf(id) ?? 'Missing font')
    .join(' + ');
}

/**
 * Whether two pairings use the same fonts in the same roles.
 *
 * @param a - A pairing.
 * @param b - Another pairing.
 * @returns True when equal.
 */
function samePairing(a: Pairing, b: Pairing): boolean {
  return a.heading === b.heading && a.body === b.body && a.accent === b.accent;
}

/** Saved pairings, as a reactive primitive. */
export interface PairingsState {
  /** Saved pairings, newest first. */
  list: Accessor<readonly SavedPairing[]>;
  /** Resolves once saved pairings have been read. */
  loaded: Promise<void>;
  /** Saves a pairing unless the same combination is already saved. */
  save: (pairing: Pairing) => Promise<void>;
  /** Removes a saved pairing. */
  remove: (id: string) => Promise<void>;
}

/**
 * Keeps the pairings the user saved, in the workspace. Call `save` and
 * `remove` from event handlers.
 *
 * @param store - Where to save. Without one pairings live in memory.
 * @param newId - Id generator; injectable for tests.
 * @param now - Clock; injectable for tests.
 * @returns The state.
 */
export function createPairings(
  store?: Pick<WorkspaceStore<{ id: string }>, 'getSetting' | 'setSetting'>,
  newId: () => string = () => crypto.randomUUID(),
  now: () => number = Date.now,
): PairingsState {
  const [list, setList] = createSignal<readonly SavedPairing[]>([]);
  let current: readonly SavedPairing[] = [];

  const commit = async (next: readonly SavedPairing[]) => {
    current = next;
    setList(next);
    await store?.setSetting(PAIRINGS_KEY, structuredClone(next)).catch(() => undefined);
  };

  const loaded = (async () => {
    // Leave the creating scope before writing.
    await Promise.resolve();
    const saved = await store?.getSetting<SavedPairing[]>(PAIRINGS_KEY).catch(() => undefined);
    if (saved) {
      current = saved;
      setList(saved);
    }
  })();

  return {
    list,
    loaded,
    async save(pairing) {
      if (current.some((saved) => samePairing(saved, pairing))) return;
      await commit([{ ...pairing, id: newId(), savedAt: now() }, ...current]);
    },
    async remove(id) {
      await commit(current.filter((saved) => saved.id !== id));
    },
  };
}
