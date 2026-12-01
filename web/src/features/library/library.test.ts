import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { createMemoryWorkspaceStore } from '../../platform/workspace-store';
import { createFontEntry } from './font-entry';
import { META_VERSION, createFontLibrary, type StoredFont } from './library';
import { fakeHash, fakeLoader, fakeParser, file } from './fakes';
import { fontInfo } from './test-fonts';

function setup() {
  const loader = fakeLoader();
  const { library, dispose } = createRoot((dispose) => ({
    library: createFontLibrary({ parser: fakeParser(), loader, hash: fakeHash, now: () => 42 }),
    dispose,
  }));
  return { library, loader, dispose };
}

describe('createFontLibrary', () => {
  test('starts empty', () => {
    const { library, dispose } = setup();
    expect(library.fonts).toHaveLength(0);
    expect(library.pending()).toBe(0);
    dispose();
  });

  test('reads, loads and lists dropped fonts in order', async () => {
    const { library, loader, dispose } = setup();
    await library.add([file('a.ttf', 'Alpha'), file('b.ttf', 'Beta')]);
    flush();
    expect(library.fonts.map((font) => font.info.family)).toEqual(['Alpha', 'Beta']);
    expect(library.fonts[0]).toMatchObject({ id: 'id-Alpha', fileName: 'a.ttf', addedAt: 42 });
    expect(loader.loaded.has(library.fonts[0]!.cssFamily)).toBe(true);
    expect(library.pending()).toBe(0);
    dispose();
  });

  test('keeps the original bytes for later use', async () => {
    const { library, dispose } = setup();
    await library.add([file('a.ttf', 'Alpha')]);
    flush();
    const bytes = library.bytes('id-Alpha');
    expect(bytes && new TextDecoder().decode(bytes)).toBe('Alpha');
    dispose();
  });

  test('skips a font that is already in the library and says so', async () => {
    const { library, dispose } = setup();
    await library.add([file('a.ttf', 'Alpha')]);
    await library.add([file('copy.ttf', 'Alpha')]);
    flush();
    expect(library.fonts).toHaveLength(1);
    expect(library.notices).toEqual([
      { fileName: 'copy.ttf', message: 'Already in your library.', tone: 'neutral' },
    ]);
    dispose();
  });

  test('reports files it cannot read without stopping the others', async () => {
    const { library, dispose } = setup();
    await library.add([file('notes.pdf', 'bad'), file('b.ttf', 'Beta')]);
    flush();
    expect(library.fonts.map((font) => font.info.family)).toEqual(['Beta']);
    expect(library.notices).toEqual([
      {
        fileName: 'notes.pdf',
        message: 'This file is not a TrueType, OpenType, WOFF or WOFF2 font.',
        tone: 'danger',
      },
    ]);
    dispose();
  });

  test('dismisses notices', async () => {
    const { library, dispose } = setup();
    await library.add([file('notes.pdf', 'bad')]);
    flush();
    library.dismissNotice(0);
    flush();
    expect(library.notices).toHaveLength(0);
    dispose();
  });

  test('removes a font and unloads its face', async () => {
    const { library, loader, dispose } = setup();
    await library.add([file('a.ttf', 'Alpha')]);
    flush();
    const family = library.fonts[0]!.cssFamily;
    library.remove('id-Alpha');
    flush();
    expect(library.fonts).toHaveLength(0);
    expect(loader.loaded.has(family)).toBe(false);
    expect(library.bytes('id-Alpha')).toBeUndefined();
    dispose();
  });

  test('finds a font by id', async () => {
    const { library, dispose } = setup();
    await library.add([file('a.ttf', 'Alpha')]);
    flush();
    expect(library.find('id-Alpha')?.info.family).toBe('Alpha');
    expect(library.find('missing')).toBeUndefined();
    dispose();
  });
});

describe('createFontLibrary with a workspace store', () => {
  function stored(text: string, addedAt: number, metaVersion = META_VERSION): StoredFont {
    const id = `id-${text}`;
    return {
      id,
      metaVersion,
      bytes: new TextEncoder().encode(text).buffer,
      entry: createFontEntry({
        id,
        fileName: `${text}.ttf`,
        size: text.length,
        info: fontInfo({ family: text, fullName: `${text} Regular` }),
        addedAt,
      }),
    };
  }

  function setupWithStore(store = createMemoryWorkspaceStore<StoredFont>()) {
    const loader = fakeLoader();
    const parser = fakeParser();
    const { library, dispose } = createRoot((dispose) => ({
      library: createFontLibrary({ parser, loader, hash: fakeHash, now: () => 7, store }),
      dispose,
    }));
    return { library, loader, store, dispose };
  }

  test('restores saved fonts in the order they were added', async () => {
    const store = createMemoryWorkspaceStore<StoredFont>();
    await store.saveFont(stored('Beta', 2));
    await store.saveFont(stored('Alpha', 1));
    const { library, loader, dispose } = setupWithStore(store);
    expect(library.restoring()).toBe(true);
    await library.restored;
    flush();
    expect(library.restoring()).toBe(false);
    expect(library.fonts.map((font) => font.info.family)).toEqual(['Alpha', 'Beta']);
    expect(loader.loaded.size).toBe(2);
    expect(library.bytes('id-Alpha')).toBeDefined();
    dispose();
  });

  test('re-reads saved metadata written by an older version', async () => {
    const store = createMemoryWorkspaceStore<StoredFont>();
    await store.saveFont({ ...stored('Gamma', 1, META_VERSION - 1) });
    const { library, dispose } = setupWithStore(store);
    await library.restored;
    flush();
    expect(library.fonts[0]?.info.fullName).toBe('Gamma Regular');
    expect((await store.listFonts())[0]?.metaVersion).toBe(META_VERSION);
    dispose();
  });

  test('saves added fonts with their bytes', async () => {
    const { library, store, dispose } = setupWithStore();
    await library.add([file('a.ttf', 'Alpha')]);
    const saved = await store.listFonts();
    expect(saved.map((font) => font.id)).toEqual(['id-Alpha']);
    expect(new TextDecoder().decode(saved[0]?.bytes)).toBe('Alpha');
    expect(saved[0]?.entry.fileName).toBe('a.ttf');
    dispose();
  });

  test('does not add a saved font twice while restoring', async () => {
    const store = createMemoryWorkspaceStore<StoredFont>();
    await store.saveFont(stored('Alpha', 1));
    const { library, dispose } = setupWithStore(store);
    await library.add([file('again.ttf', 'Alpha')]);
    flush();
    expect(library.fonts).toHaveLength(1);
    expect(library.notices[0]?.message).toBe('Already in your library.');
    dispose();
  });

  test('forgets removed fonts', async () => {
    const { library, store, dispose } = setupWithStore();
    await library.add([file('a.ttf', 'Alpha')]);
    library.remove('id-Alpha');
    await library.settled();
    expect(await store.listFonts()).toEqual([]);
    dispose();
  });

  test('keeps a font for the session when the browser refuses to save it', async () => {
    const store = createMemoryWorkspaceStore<StoredFont>();
    store.saveFont = () => Promise.reject(new DOMException('Full', 'QuotaExceededError'));
    const { library, dispose } = setupWithStore(store);
    await library.add([file('a.ttf', 'Alpha')]);
    flush();
    expect(library.fonts).toHaveLength(1);
    expect(library.notices).toEqual([
      {
        fileName: 'a.ttf',
        message: 'Added for this session only. The browser did not allow saving it.',
        tone: 'neutral',
      },
    ]);
    dispose();
  });
});
