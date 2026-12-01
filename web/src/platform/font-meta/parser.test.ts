import { describe, expect, test, vi } from 'vitest';

import { FontParseError, createWasmFontParser, loadFontMetaModule } from './parser';

import quicksandUrl from '../../../../crates/font-meta/tests/fixtures/quicksand-regular.ttf?url';
import cantarellUrl from '../../../../crates/font-meta/tests/fixtures/cantarell-vf.otf?url';
import onestUrl from '../../../../crates/font-meta/tests/fixtures/onest-latin.woff2?url';

async function fixture(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  return response.arrayBuffer();
}

describe('createWasmFontParser', () => {
  test('reads a static TrueType font in the browser', async () => {
    const info = await createWasmFontParser().parse(await fixture(quicksandUrl));
    expect(info.format).toBe('ttf');
    expect(info.family).toBe('Quicksand');
    expect(info.glyphCount).toBe(731);
    expect(info.isVariable).toBe(false);
    expect(info.license.kind).toBe('ofl');
    expect(info.embedding.permission).toBe('installable');
  });

  test('reads variable axes and named instances as plain objects', async () => {
    const info = await createWasmFontParser().parse(await fixture(cantarellUrl));
    expect(info.axes[0]).toMatchObject({ tag: 'wght', min: 100, default: 400, max: 800 });
    expect(info.instances.map((instance) => instance.name)).toContain('Extra Bold');
    expect(info.instances[0]?.coordinates).toEqual({ wght: 100 });
  });

  test('reads WOFF2', async () => {
    const info = await createWasmFontParser().parse(await fixture(onestUrl));
    expect(info.format).toBe('woff2');
    expect(info.family).toBe('Onest');
  });

  test('rejects files that are not fonts with a coded, readable error', async () => {
    const bytes = new TextEncoder().encode('%PDF-1.7 not a font');
    const parsing = createWasmFontParser().parse(bytes);
    await expect(parsing).rejects.toBeInstanceOf(FontParseError);
    await expect(parsing).rejects.toMatchObject({
      code: 'unknown-format',
      message: 'This file is not a TrueType, OpenType, WOFF or WOFF2 font.',
    });
  });

  test('loads the WebAssembly module once, on first use', async () => {
    const load = vi.fn(loadFontMetaModule);
    const parser = createWasmFontParser(load);
    expect(load).not.toHaveBeenCalled();
    const bytes = await fixture(quicksandUrl);
    await Promise.all([parser.parse(bytes), parser.parse(bytes)]);
    expect(load).toHaveBeenCalledOnce();
  });
});
