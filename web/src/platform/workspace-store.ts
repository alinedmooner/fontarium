import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

/**
 * Port for keeping the workspace between visits: font records (with their
 * bytes) and small settings. Generic over the font record so this layer does
 * not depend on feature types.
 */
export interface WorkspaceStore<F extends { id: string }> {
  /** All saved font records, in no particular order. */
  listFonts: () => Promise<F[]>;
  /** Saves or replaces a font record by id. */
  saveFont: (font: F) => Promise<void>;
  /** Deletes a font record. Missing ids are ignored. */
  deleteFont: (id: string) => Promise<void>;
  /** Reads a setting, or `undefined` when unset. */
  getSetting: <T>(key: string) => Promise<T | undefined>;
  /** Writes a structured-cloneable setting. */
  setSetting: (key: string, value: unknown) => Promise<void>;
}

/** IndexedDB schema: one store per kind of record. */
interface WorkspaceSchema<F extends { id: string }> extends DBSchema {
  fonts: { key: string; value: F };
  settings: { key: string; value: unknown };
}

/** Schema version; bump with a migration in `upgrade` when stores change. */
const DB_VERSION = 1;

/**
 * {@link WorkspaceStore} on IndexedDB. Font bytes are stored as
 * `ArrayBuffer`s; IndexedDB is the only browser storage sized for them.
 *
 * The connection opens lazily on first use and is reused.
 *
 * @param name - Database name. Tests pass a unique one.
 * @returns The store.
 */
export function createIndexedDbWorkspaceStore<F extends { id: string }>(
  name = 'fontarium',
): WorkspaceStore<F> {
  let connection: Promise<IDBPDatabase<WorkspaceSchema<F>>> | undefined;
  const db = () =>
    (connection ??= openDB<WorkspaceSchema<F>>(name, DB_VERSION, {
      upgrade(database) {
        database.createObjectStore('fonts', { keyPath: 'id' });
        database.createObjectStore('settings');
      },
      // Another tab is upgrading or deleting the database: step aside and
      // reconnect on next use instead of blocking it.
      blocking() {
        const closing = connection;
        connection = undefined;
        void closing?.then((database) => {
          database.close();
        });
      },
    }));

  return {
    listFonts: async () => (await db()).getAll('fonts'),
    saveFont: async (font) => {
      await (await db()).put('fonts', font);
    },
    deleteFont: async (id) => {
      await (await db()).delete('fonts', id);
    },
    getSetting: async <T>(key: string) =>
      (await (await db()).get('settings', key)) as T | undefined,
    setSetting: async (key, value) => {
      await (await db()).put('settings', value, key);
    },
  };
}

/**
 * In-memory {@link WorkspaceStore}, for tests and for browsers that block
 * storage. Values are structured-cloned, like IndexedDB does.
 *
 * @returns The store.
 */
export function createMemoryWorkspaceStore<F extends { id: string }>(): WorkspaceStore<F> {
  const fonts = new Map<string, F>();
  const settings = new Map<string, unknown>();
  return {
    listFonts: () => Promise.resolve([...fonts.values()].map((font) => structuredClone(font))),
    saveFont: (font) => {
      fonts.set(font.id, structuredClone(font));
      return Promise.resolve();
    },
    deleteFont: (id) => {
      fonts.delete(id);
      return Promise.resolve();
    },
    getSetting: <T>(key: string) => Promise.resolve(structuredClone(settings.get(key)) as T),
    setSetting: (key, value) => {
      settings.set(key, structuredClone(value));
      return Promise.resolve();
    },
  };
}
