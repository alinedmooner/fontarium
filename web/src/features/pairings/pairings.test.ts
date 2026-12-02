import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { createMemoryWorkspaceStore } from '../../platform/workspace-store';
import { PAIRINGS_KEY, createPairings, defaultPairing, pairingName, swap } from './pairings';

const names: Record<string, string> = { a: 'Alpha', b: 'Beta', c: 'Gamma' };
const nameOf = (id: string) => names[id];

describe('pairing rules', () => {
  test('defaults to the first font for headings and the second for body', () => {
    expect(defaultPairing(['a', 'b', 'c'])).toEqual({ heading: 'a', body: 'b' });
    expect(defaultPairing(['a'])).toEqual({ heading: 'a', body: 'a' });
    expect(defaultPairing([])).toBeUndefined();
  });

  test('swaps heading and body', () => {
    expect(swap({ heading: 'a', body: 'b', accent: 'c' })).toEqual({
      heading: 'b',
      body: 'a',
      accent: 'c',
    });
  });

  test('names a pairing after its fonts', () => {
    expect(pairingName({ heading: 'a', body: 'b' }, nameOf)).toBe('Alpha + Beta');
    expect(pairingName({ heading: 'a', body: 'b', accent: 'c' }, nameOf)).toBe(
      'Alpha + Beta + Gamma',
    );
  });
});

describe('createPairings', () => {
  function setup(store = createMemoryWorkspaceStore<{ id: string }>()) {
    let id = 0;
    const { pairings, dispose } = createRoot((dispose) => ({
      pairings: createPairings(store, () => `p${String(++id)}`),
      dispose,
    }));
    return { pairings, store, dispose };
  }

  test('saves pairings, newest first, and keeps them', async () => {
    const { pairings, store, dispose } = setup();
    await pairings.loaded;
    await pairings.save({ heading: 'a', body: 'b' });
    await pairings.save({ heading: 'b', body: 'c', accent: 'a' });
    flush();
    expect(pairings.list().map((pairing) => pairing.id)).toEqual(['p2', 'p1']);
    expect(await store.getSetting(PAIRINGS_KEY)).toHaveLength(2);
    dispose();

    const reopened = setup(store);
    await reopened.pairings.loaded;
    flush();
    expect(reopened.pairings.list()).toHaveLength(2);
    reopened.dispose();
  });

  test('does not save the same combination twice', async () => {
    const { pairings, dispose } = setup();
    await pairings.loaded;
    await pairings.save({ heading: 'a', body: 'b' });
    await pairings.save({ heading: 'a', body: 'b' });
    flush();
    expect(pairings.list()).toHaveLength(1);
    dispose();
  });

  test('removes a pairing', async () => {
    const { pairings, dispose } = setup();
    await pairings.loaded;
    await pairings.save({ heading: 'a', body: 'b' });
    await pairings.remove('p1');
    flush();
    expect(pairings.list()).toEqual([]);
    dispose();
  });
});
