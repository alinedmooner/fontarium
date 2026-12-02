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

  test('manages collections with the right methods and paths', async () => {
    const fetcher = vi.fn<typeof fetch>((_url, init) =>
      init?.method === 'DELETE' || init?.method === 'PUT'
        ? Promise.resolve(new Response(null, { status: 204 }))
        : respond(200, init?.method === undefined ? [] : { id: 'c1', name: 'A', fontIds: [] }),
    );
    const api = createFetchApiClient(fetcher);
    await api.listCollections();
    await api.listFonts();
    await api.createCollection('A');
    await api.renameCollection('c1', 'B');
    await api.addToCollection('c1', 'f1');
    await api.removeFromCollection('c1', 'f1');
    await api.deleteCollection('c1');
    const calls = fetcher.mock.calls.map(
      ([url, init]) => `${init?.method ?? 'GET'} ${url as string}`,
    );
    expect(calls).toEqual([
      'GET /api/collections',
      'GET /api/fonts',
      'POST /api/collections',
      'PATCH /api/collections/c1',
      'PUT /api/collections/c1/fonts/f1',
      'DELETE /api/collections/c1/fonts/f1',
      'DELETE /api/collections/c1',
    ]);
    expect(fetcher.mock.calls[2]![1]?.body).toBe(JSON.stringify({ name: 'A' }));
  });

  test('publishes, unpublishes and reads the gallery', async () => {
    const fetcher = vi.fn<typeof fetch>(() => respond(200, []));
    const api = createFetchApiClient(fetcher);
    await api.publishFont('f1', true);
    await api.unpublishFont('f1');
    await api.listPublicFonts();
    const calls = fetcher.mock.calls.map(
      ([url, init]) => `${init?.method ?? 'GET'} ${url as string}`,
    );
    expect(calls).toEqual([
      'POST /api/fonts/f1/publish',
      'POST /api/fonts/f1/unpublish',
      'GET /api/public/fonts',
    ]);
    expect(fetcher.mock.calls[0]![1]?.body).toBe(JSON.stringify({ declareRights: true }));
  });

  test('downloads a subset as a file', async () => {
    const fetcher = vi.fn<typeof fetch>(() =>
      Promise.resolve(new Response(new Uint8Array([119, 79, 70, 50]), { status: 200 })),
    );
    const api = createFetchApiClient(fetcher);
    const file = await api.subsetFont('f1', { presets: ['latin'], text: 'ß' });
    expect(file.size).toBe(4);
    const [url, init] = fetcher.mock.calls[0]!;
    expect(url).toBe('/api/fonts/f1/subset');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify({ presets: ['latin'], text: 'ß' }));
  });

  test('turns subset errors into coded errors', async () => {
    const api = createFetchApiClient(() =>
      respond(422, { error: { code: 'empty-subset', message: 'Choose something.' } }),
    );
    await expect(api.subsetFont('f1', { presets: [], text: '' })).rejects.toMatchObject({
      code: 'empty-subset',
    });
  });

  test('reports an unreachable server plainly', async () => {
    const api = createFetchApiClient(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(api.getShare('s')).rejects.toMatchObject({
      code: 'offline',
      message: 'The Fontarium server could not be reached.',
    });
  });
});
