import { describe, expect, test, vi } from 'vitest';

import { ApiRequestError, createFetchApiClient } from './api-client';

function respond(status: number, body: unknown) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    }),
  );
}

describe('createFetchApiClient', () => {
  test('uploads a font as multipart form data', async () => {
    const fetcher = vi.fn<typeof fetch>(() => respond(201, { id: 'f1', hash: 'abc' }));
    const api = createFetchApiClient(fetcher);
    const font = await api.uploadFont(new TextEncoder().encode('font').buffer, 'a.ttf');
    expect(font).toEqual({ id: 'f1', hash: 'abc' });
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe('/api/fonts');
    expect(init?.method).toBe('POST');
    const body = init?.body as FormData;
    expect((body.get('file') as File).name).toBe('a.ttf');
  });

  test('creates and reads shares as JSON', async () => {
    const fetcher = vi.fn<typeof fetch>((url) =>
      url === '/api/shares'
        ? respond(201, { slug: 's', url: '/p/s' })
        : respond(200, { kind: 'pairing', fonts: [] }),
    );
    const api = createFetchApiClient(fetcher);
    const created = await api.createShare({
      kind: 'pairing',
      scenario: 'hero',
      text: { headline: 'H', paragraph: 'P' },
      fonts: [],
    });
    expect(created.url).toBe('/p/s');
    expect(fetcher.mock.calls[0]![1]?.headers).toMatchObject({
      'content-type': 'application/json',
    });
    const view = await api.getShare('s');
    expect(view.kind).toBe('pairing');
    expect(fetcher.mock.calls[1]![0]).toBe('/api/shares/s');
  });

  test('turns error envelopes into coded errors', async () => {
    const api = createFetchApiClient(() =>
      respond(422, { error: { code: 'unsafe', message: 'Did not pass.' } }),
    );
    const failure = api.uploadFont(new ArrayBuffer(1), 'x.ttf');
    await expect(failure).rejects.toBeInstanceOf(ApiRequestError);
    await expect(failure).rejects.toMatchObject({
      code: 'unsafe',
      status: 422,
      message: 'Did not pass.',
    });
  });

  test('reads the account and signs out', async () => {
    const fetcher = vi.fn<typeof fetch>((url) =>
      url === '/api/me'
        ? respond(200, {
            user: { login: 'dev', name: null, avatarUrl: null },
            signInAvailable: true,
          })
        : Promise.resolve(new Response(null, { status: 204 })),
    );
    const api = createFetchApiClient(fetcher);
    expect((await api.getMe()).user?.login).toBe('dev');
    await api.signOut();
    expect(fetcher.mock.calls[1]![0]).toBe('/auth/logout');
    expect(fetcher.mock.calls[1]![1]?.method).toBe('POST');
  });

  test('reports an unreachable server plainly', async () => {
    const api = createFetchApiClient(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(api.getShare('s')).rejects.toMatchObject({
      code: 'offline',
      message: 'The Fontarium server could not be reached.',
    });
  });
});
