import type { CollectionResource } from './api/generated/CollectionResource';
import type { FontResource } from './api/generated/FontResource';
import type { ApiClient } from './api-client';

/** In-memory {@link ApiClient} for tests: one signed-in account. */
export interface FakeApi extends ApiClient {
  /** Server fonts by id. */
  fonts: Map<string, FontResource>;
  /** Collections by id. */
  collections: Map<string, CollectionResource>;
}

/**
 * Creates an in-memory API with no fonts and no collections.
 *
 * @returns The fake.
 */
export function createFakeApi(): FakeApi {
  const fonts = new Map<string, FontResource>();
  const collections = new Map<string, CollectionResource>();
  let next = 0;
  const id = (prefix: string) => `${prefix}${String((next += 1))}`;
  const collection = (key: string) => {
    const found = collections.get(key);
    if (!found) throw new Error('not found');
    return found;
  };

  return {
    fonts,
    collections,
    uploadFont(_bytes, fileName) {
      const hash = fileName.replace(/\.\w+$/, '');
      const existing = [...fonts.values()].find((font) => font.hash === hash);
      if (existing) return Promise.resolve(existing);
      const font = {
        id: id('f'),
        hash,
        family: hash,
        style: 'Regular',
        fileName,
        visibility: 'private',
      } as FontResource;
      fonts.set(font.id, font);
      return Promise.resolve(font);
    },
    createShare: () => Promise.reject(new Error('not supported')),
    getShare: () => Promise.reject(new Error('not supported')),
    getMe: () =>
      Promise.resolve({
        user: { login: 'ada', name: null, avatarUrl: null },
        signInAvailable: true,
      }),
    signOut: () => Promise.resolve(),
    listFonts: () => Promise.resolve([...fonts.values()]),
    listCollections: () =>
      Promise.resolve(
        [...collections.values()]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => ({ ...c })),
      ),
    createCollection(name) {
      const created = { id: id('c'), name, createdAt: '', fontIds: [] };
      collections.set(created.id, created);
      return Promise.resolve({ ...created });
    },
    renameCollection(key, name) {
      const found = collection(key);
      found.name = name;
      return Promise.resolve({ ...found });
    },
    deleteCollection(key) {
      collections.delete(key);
      return Promise.resolve();
    },
    addToCollection(key, fontId) {
      const found = collection(key);
      if (!found.fontIds.includes(fontId)) found.fontIds = [...found.fontIds, fontId];
      return Promise.resolve();
    },
    publishFont(key) {
      const font = fonts.get(key);
      if (!font) return Promise.reject(new Error('not found'));
      font.visibility = 'public';
      return Promise.resolve({ ...font });
    },
    unpublishFont(key) {
      const font = fonts.get(key);
      if (!font) return Promise.reject(new Error('not found'));
      font.visibility = 'private';
      return Promise.resolve({ ...font });
    },
    listPublicFonts: () =>
      Promise.resolve(
        [...fonts.values()]
          .filter((font) => font.visibility === 'public')
          .map((font) => ({
            id: font.id,
            family: font.family,
            style: font.style,
            license: 'ofl' as const,
            woff2Url: `/files/${font.hash}.woff2`,
          })),
      ),
    subsetFont: () => Promise.reject(new Error('not supported')),
    removeFromCollection(key, fontId) {
      const found = collection(key);
      found.fontIds = found.fontIds.filter((font) => font !== fontId);
      return Promise.resolve();
    },
  };
}
