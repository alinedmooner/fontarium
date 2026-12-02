import { describe, expect, test, vi } from 'vitest';

import type { ApiClient } from '../../platform/api-client';
import { createFakeApi } from '../../platform/fake-api';
import { shareLink } from './share';

function fakeApi(): ApiClient & { uploaded: string[] } {
  const uploaded: string[] = [];
  return {
    ...createFakeApi(),
    uploaded,
    uploadFont: vi.fn((_bytes: ArrayBuffer, name: string) => {
      uploaded.push(name);
      return Promise.resolve({} as never);
    }),
    createShare: vi.fn(() => Promise.resolve({ slug: 's1', url: '/p/s1' })),
    getShare: vi.fn(),
  };
}

const bytes = (id: string) => (id === 'missing' ? undefined : new TextEncoder().encode(id).buffer);
const fileName = (id: string) => `${id}.ttf`;

describe('shareLink', () => {
  test('uploads each font once, then creates the share and returns an absolute link', async () => {
    const api = fakeApi();
    const link = await shareLink(
      api,
      { bytes, fileName },
      {
        kind: 'pairing',
        scenario: 'hero',
        text: { headline: 'H', paragraph: 'P' },
        fonts: [
          { role: 'heading', hash: 'a', variation: 'normal', features: 'normal' },
          { role: 'body', hash: 'b', variation: 'normal', features: 'normal' },
          { role: 'accent', hash: 'a', variation: 'normal', features: 'normal' },
        ],
      },
      'https://fontarium.test',
    );
    expect(api.uploaded).toEqual(['a.ttf', 'b.ttf']);
    expect(api.createShare).toHaveBeenCalledOnce();
    expect(link).toBe('https://fontarium.test/p/s1');
  });

  test('fails clearly when a font is no longer in the library', async () => {
    await expect(
      shareLink(
        fakeApi(),
        { bytes, fileName },
        {
          kind: 'comparison',
          scenario: 'body',
          text: { headline: 'H', paragraph: 'P' },
          fonts: [
            { role: 'compared', hash: 'a', variation: 'normal', features: 'normal' },
            { role: 'compared', hash: 'missing', variation: 'normal', features: 'normal' },
          ],
        },
        'https://fontarium.test',
      ),
    ).rejects.toThrow('A font in this view is no longer in your library.');
  });
});
