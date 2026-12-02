import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { createFakeApi } from '../../platform/fake-api';
import { createCollections } from './collections';

function setup() {
  const api = createFakeApi();
  const { collections, dispose } = createRoot((dispose) => ({
    collections: createCollections(api),
    dispose,
  }));
  return { api, collections, dispose };
}

const bytes = new ArrayBuffer(4);

describe('createCollections', () => {
  test('loads collections and the fonts they hold', async () => {
    const { api, collections, dispose } = setup();
    await api.uploadFont(bytes, 'aaa.ttf');
    const created = await api.createCollection('Display');
    await api.addToCollection(created.id, 'f1');
    await collections.refresh();
    flush();
    expect(collections.list().map((c) => c.name)).toEqual(['Display']);
    expect(collections.fontsOf(created.id).map((font) => font.hash)).toEqual(['aaa']);
    dispose();
  });

  test('creates, renames and deletes', async () => {
    const { collections, dispose } = setup();
    await collections.refresh();
    const id = await collections.create('Display');
    await collections.rename(id, 'Headlines');
    flush();
    expect(collections.list().map((c) => c.name)).toEqual(['Headlines']);
    await collections.remove(id);
    flush();
    expect(collections.list()).toEqual([]);
    dispose();
  });

  test('adds a library font by uploading it first, once', async () => {
    const { api, collections, dispose } = setup();
    await collections.refresh();
    const one = await collections.create('One');
    const two = await collections.create('Two');
    await collections.addFont(one, { hash: 'bbb', bytes, fileName: 'bbb.ttf' });
    await collections.addFont(two, { hash: 'bbb', bytes, fileName: 'bbb.ttf' });
    flush();
    expect(api.fonts.size).toBe(1);
    expect(collections.fontsOf(one).map((font) => font.hash)).toEqual(['bbb']);
    expect(collections.has(two, 'bbb')).toBe(true);
    await collections.removeFont(one, 'bbb');
    flush();
    expect(collections.has(one, 'bbb')).toBe(false);
    dispose();
  });

  test('keeps the error when the server refuses', async () => {
    const api = createFakeApi();
    api.listCollections = () => Promise.reject(new Error('Sign in to keep collections.'));
    const { collections, dispose } = createRoot((dispose) => ({
      collections: createCollections(api),
      dispose,
    }));
    await collections.refresh();
    flush();
    expect(collections.error()).toBe('Sign in to keep collections.');
    dispose();
  });
});
