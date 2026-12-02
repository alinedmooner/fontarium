import { deleteDB } from 'idb';
import { afterEach, describe, expect, test } from 'vitest';

import {
  createIndexedDbWorkspaceStore,
  createMemoryWorkspaceStore,
  type WorkspaceStore,
} from './workspace-store';

interface Record {
  id: string;
  addedAt: number;
  bytes: ArrayBuffer;
}

const record = (id: string, addedAt: number, text = id): Record => ({
  id,
  addedAt,
  bytes: new TextEncoder().encode(text).buffer,
});

const names: string[] = [];
function indexedDbStore(): WorkspaceStore<Record> {
  const name = `fontarium-test-${crypto.randomUUID()}`;
  names.push(name);
  return createIndexedDbWorkspaceStore<Record>(name);
}

afterEach(async () => {
  await Promise.all(names.splice(0).map((name) => deleteDB(name)));
});

describe.each([
  ['IndexedDB', indexedDbStore],
  ['memory', () => createMemoryWorkspaceStore<Record>()],
])('%s workspace store', (_, create) => {
  test('starts empty', async () => {
    const store = create();
    expect(await store.listFonts()).toEqual([]);
    expect(await store.getSetting('sample')).toBeUndefined();
  });

  test('keeps fonts with their bytes', async () => {
    const store = create();
    await store.saveFont(record('b', 2));
    await store.saveFont(record('a', 1, 'Alpha'));
    const fonts = await store.listFonts();
    expect(fonts.map((font) => font.id).sort()).toEqual(['a', 'b']);
    const alpha = fonts.find((font) => font.id === 'a');
    expect(new TextDecoder().decode(alpha?.bytes)).toBe('Alpha');
  });

  test('replaces a font saved again under the same id', async () => {
    const store = create();
    await store.saveFont(record('a', 1));
    await store.saveFont(record('a', 5));
    expect(await store.listFonts()).toHaveLength(1);
    expect((await store.listFonts())[0]?.addedAt).toBe(5);
  });

  test('deletes fonts', async () => {
    const store = create();
    await store.saveFont(record('a', 1));
    await store.deleteFont('a');
    expect(await store.listFonts()).toEqual([]);
  });

  test('keeps settings as structured values', async () => {
    const store = create();
    await store.setSetting('sample', { heading: 'Hello', size: 48 });
    expect(await store.getSetting('sample')).toEqual({ heading: 'Hello', size: 48 });
  });
});

describe('IndexedDB workspace store', () => {
  test('survives reopening the database', async () => {
    const name = `fontarium-test-${crypto.randomUUID()}`;
    names.push(name);
    await createIndexedDbWorkspaceStore<Record>(name).saveFont(record('a', 1));
    const reopened = createIndexedDbWorkspaceStore<Record>(name);
    expect((await reopened.listFonts()).map((font) => font.id)).toEqual(['a']);
  });
});
