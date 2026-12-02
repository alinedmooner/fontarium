import { describe, expect, test, vi } from 'vitest';

import { createFakeApi } from '../../platform/fake-api';
import { downloadSubset } from './subset';

describe('downloadSubset', () => {
  test('uploads the font, subsets it and saves it under the font name', async () => {
    const api = createFakeApi();
    const subsetFont = vi.fn(() => Promise.resolve(new Blob([new Uint8Array(1200)])));
    api.subsetFont = subsetFont;
    const save = vi.fn();
    const size = await downloadSubset(
      api,
      save,
      { hash: 'aaa', bytes: new ArrayBuffer(4), fileName: 'aaa.ttf' },
      'Alpha Bold',
      { presets: ['latin'], text: '' },
    );
    expect(size).toBe(1200);
    expect(api.fonts.size).toBe(1);
    expect(subsetFont).toHaveBeenCalledWith('f1', { presets: ['latin'], text: '' });
    expect(save).toHaveBeenCalledWith(expect.any(Blob), 'Alpha-Bold-subset.woff2');
  });
});
