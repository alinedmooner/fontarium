import { describe, expect, test } from 'vitest';

import { FontLoadError, createBrowserFontLoader } from './font-loader';

import quicksandUrl from '../../../crates/font-meta/tests/fixtures/quicksand-regular.ttf?url';

async function fixture(url: string): Promise<ArrayBuffer> {
  return (await fetch(url)).arrayBuffer();
}

/** Faces registered under a family, whether or not the browser quotes it. */
function registered(family: string): FontFace[] {
  return [...document.fonts].filter((face) => face.family.replaceAll('"', '') === family);
}

describe('createBrowserFontLoader', () => {
  test('registers the font with the document under the given family', async () => {
    const loader = createBrowserFontLoader();
    const face = await loader.load('fx-test-load', await fixture(quicksandUrl));
    expect(face.family).toBe('fx-test-load');
    expect(document.fonts.check('16px "fx-test-load"')).toBe(true);
    face.release();
  });

  test('declares variable ranges as face descriptors', async () => {
    const loader = createBrowserFontLoader();
    const face = await loader.load('fx-test-range', await fixture(quicksandUrl), {
      weight: '300 700',
    });
    expect(registered('fx-test-range')[0]?.weight).toBe('300 700');
    face.release();
  });

  test('removes the font from the document when released', async () => {
    const loader = createBrowserFontLoader();
    const face = await loader.load('fx-test-release', await fixture(quicksandUrl));
    face.release();
    expect(registered('fx-test-release')).toHaveLength(0);
  });

  test('rejects bytes the browser cannot use as a font', async () => {
    const loader = createBrowserFontLoader();
    await expect(
      loader.load('fx-test-broken', new Uint8Array([0, 1, 0, 0, 9, 9, 9]).buffer),
    ).rejects.toBeInstanceOf(FontLoadError);
  });
});
