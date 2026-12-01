import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { createFontLibrary } from './library';
import { fakeHash, fakeLoader, fakeParser, file } from './fakes';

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
