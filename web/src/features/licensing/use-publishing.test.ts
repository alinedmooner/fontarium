import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { createFakeApi } from '../../platform/fake-api';
import { createPublishing } from './use-publishing';

describe('createPublishing', () => {
  test('uploads a library font, publishes it and makes it private again', async () => {
    const api = createFakeApi();
    const { publishing, dispose } = createRoot((dispose) => ({
      publishing: createPublishing(api, () => 'aaa'),
      dispose,
    }));
    await publishing.refresh();
    flush();
    expect(publishing.serverFont()).toBeUndefined();

    await publishing.publish(
      { hash: 'aaa', bytes: new ArrayBuffer(4), fileName: 'aaa.ttf' },
      false,
    );
    flush();
    expect(publishing.serverFont()?.visibility).toBe('public');
    expect((await api.listPublicFonts()).map((font) => font.family)).toEqual(['aaa']);

    await publishing.unpublish();
    flush();
    expect(publishing.serverFont()?.visibility).toBe('private');
    dispose();
  });
});
