import { createSignal } from 'solid-js';

import type { CollectionResource } from '../../platform/api/generated/CollectionResource';
import type { FontResource } from '../../platform/api/generated/FontResource';
import type { ApiClient } from '../../platform/api-client';

/** A library font to add to a collection. */
export interface CollectableFont {
  /** Library id, which is the content hash. */
  hash: string;
  /** Original bytes, uploaded if the server does not have them yet. */
  bytes: ArrayBuffer;
  /** File name for the upload. */
  fileName: string;
}

/** The account's collections as a reactive primitive. */
export interface CollectionsController {
  /** Collections, by name. */
  list: () => readonly CollectionResource[];
  /** The last error, for the user. */
  error: () => string | undefined;
  /** Whether the first load is still running. */
  loading: () => boolean;
  /** Server fonts of a collection, in order. */
  fontsOf: (id: string) => FontResource[];
  /** Whether a collection holds the font with this hash. */
  has: (id: string, hash: string) => boolean;
  /** Reloads from the server. */
  refresh: () => Promise<void>;
  /** Creates a collection; resolves to its id. */
  create: (name: string) => Promise<string>;
  /** Renames a collection. */
  rename: (id: string, name: string) => Promise<void>;
  /** Deletes a collection. */
  remove: (id: string) => Promise<void>;
  /** Uploads a library font if needed, then adds it. */
  addFont: (id: string, font: CollectableFont) => Promise<void>;
  /** Takes the font with this hash out of a collection. */
  removeFont: (id: string, hash: string) => Promise<void>;
}

/**
 * Collections of the signed-in account. Library fonts live in the browser and
 * are keyed by hash; collections hold server font ids, so adding a font
 * uploads it first (the server ignores repeats).
 *
 * Call the actions from event handlers, not while a component is created.
 *
 * @param api - The server API.
 * @returns The controller.
 */
export function createCollections(api: ApiClient): CollectionsController {
  const [list, setList] = createSignal<readonly CollectionResource[]>([]);
  const [fonts, setFonts] = createSignal<readonly FontResource[]>([]);
  const [error, setError] = createSignal<string>();
  const [loading, setLoading] = createSignal(true);

  const fontById = (id: string) => fonts().find((font) => font.id === id);
  const fontByHash = (hash: string) => fonts().find((font) => font.hash === hash);

  /**
   * Runs an action and reloads, keeping a readable error.
   *
   * @param action - Server calls.
   * @returns What the action resolves to.
   */
  const run = async <T>(action: () => Promise<T>): Promise<T> => {
    try {
      const result = await action();
      await refresh();
      return result;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong.');
      throw failure;
    }
  };

  const refresh = async () => {
    try {
      const [collections, serverFonts] = await Promise.all([
        api.listCollections(),
        api.listFonts(),
      ]);
      setList(collections);
      setFonts(serverFonts);
      setError(undefined);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Collections could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  return {
    list,
    error,
    loading,
    fontsOf: (id) =>
      (list().find((collection) => collection.id === id)?.fontIds ?? [])
        .map(fontById)
        .filter((font) => font !== undefined),
    has(id, hash) {
      const font = fontByHash(hash);
      return Boolean(
        font &&
        list().some((collection) => collection.id === id && collection.fontIds.includes(font.id)),
      );
    },
    refresh,
    create: (name) => run(async () => (await api.createCollection(name)).id),
    rename: (id, name) =>
      run(async () => {
        await api.renameCollection(id, name);
      }),
    remove: (id) => run(() => api.deleteCollection(id)),
    addFont(id, font) {
      const known = fontByHash(font.hash);
      return run(async () => {
        const stored = known ?? (await api.uploadFont(font.bytes, font.fileName));
        await api.addToCollection(id, stored.id);
      });
    },
    removeFont(id, hash) {
      const known = fontByHash(hash);
      return run(async () => {
        if (known) await api.removeFromCollection(id, known.id);
      });
    },
  };
}
