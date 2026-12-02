import type { Accessor } from 'solid-js';
import { createSignal, createStore } from 'solid-js';

import type { FontLoader, LoadedFace } from '../../platform/font-loader';
import { FontLoadError } from '../../platform/font-loader';
import { FontParseError, type FontParser } from '../../platform/font-meta/parser';
import { sha256Hex } from '../../platform/hash';
import type { WorkspaceStore } from '../../platform/workspace-store';
import { createFontEntry, faceDescriptors, type FontEntry } from './font-entry';

/** A message about one file, shown above the library. */
export interface Notice {
  /** The file it is about. */
  fileName: string;
  /** What happened, as a sentence. */
  message: string;
  /** `danger` when the file could not be added. */
  tone: 'neutral' | 'danger';
}

/**
 * Version of the metadata stored with each font. Bump it when `FontInfo`
 * changes shape: saved fonts with another version are read again on restore.
 */
export const META_VERSION = 1;

/** A font as kept between visits: its entry, its bytes and the metadata version. */
export interface StoredFont {
  /** Content id; the record key. */
  id: string;
  /** The library entry, including metadata. */
  entry: FontEntry;
  /** The original file. */
  bytes: ArrayBuffer;
  /** {@link META_VERSION} when the entry was written. */
  metaVersion: number;
}

/** Collaborators of the library, injected so tests can use fakes. */
export interface FontLibraryDependencies {
  /** Reads metadata. */
  parser: FontParser;
  /** Registers fonts with the document. */
  loader: FontLoader;
  /** Content hash used as the font id. Defaults to SHA-256. */
  hash?: (bytes: ArrayBuffer) => Promise<string>;
  /** Clock. Defaults to `Date.now`. */
  now?: () => number;
  /** Keeps fonts between visits. Without it the library lives in memory. */
  store?: WorkspaceStore<StoredFont>;
}

/** The library of fonts the user has dropped in this browser. */
export interface FontLibrary {
  /** Fonts in the order they were added. */
  readonly fonts: readonly FontEntry[];
  /** Messages about files that were skipped or failed. */
  readonly notices: readonly Notice[];
  /** Number of files still being read. */
  pending: Accessor<number>;
  /** True until saved fonts have been restored. */
  restoring: Accessor<boolean>;
  /** Resolves once saved fonts have been restored. */
  restored: Promise<void>;
  /** Resolves once every pending write to the store has finished. */
  settled: () => Promise<void>;
  /**
   * Reads, registers and lists files, one after another. Never rejects:
   * failures become notices.
   */
  add: (files: readonly File[]) => Promise<void>;
  /** Removes a font and unregisters it from the document. */
  remove: (id: string) => void;
  /** Looks a font up by id. */
  find: (id: string) => FontEntry | undefined;
  /** The original file bytes of a font, for saving or uploading. */
  bytes: (id: string) => ArrayBuffer | undefined;
  /** Removes the notice at an index. */
  dismissNotice: (index: number) => void;
}

/**
 * Turns any failure into a sentence for the user.
 *
 * @param error - What was thrown.
 * @returns A readable message.
 */
function messageOf(error: unknown): string {
  if (error instanceof FontParseError || error instanceof FontLoadError) return error.message;
  return 'Something went wrong while reading this file.';
}

/**
 * The font library as a reactive primitive (Solid's equivalent of a hook).
 *
 * State lives in a store; file bytes and registered faces live outside it,
 * keyed by id, because they are large, non-reactive resources. Must run
 * inside a reactive owner; call `add` and `remove` from event handlers.
 *
 * @param dependencies - Parser, loader, hash and clock.
 * @returns The library.
 */
export function createFontLibrary(dependencies: FontLibraryDependencies): FontLibrary {
  const { parser, loader, store, hash = sha256Hex, now = Date.now } = dependencies;
  const [state, setState] = createStore<{ fonts: FontEntry[]; notices: Notice[] }>({
    fonts: [],
    notices: [],
  });
  const [pending, setPending] = createSignal(0);
  const faces = new Map<string, LoadedFace>();
  const stored = new Map<string, ArrayBuffer>();
  const inFlight = new Set<string>();
  const [restoring, setRestoring] = createSignal(store !== undefined);
  const writes = new Set<Promise<unknown>>();

  /**
   * Tracks a store write so `settled()` can wait for it.
   *
   * @param write - The pending write.
   * @returns The same promise.
   */
  const track = (write: Promise<unknown>) => {
    writes.add(write);
    void write.finally(() => writes.delete(write)).catch(() => undefined);
    return write;
  };

  const notify = (notice: Notice) => {
    setState((draft) => {
      draft.notices.push(notice);
    });
  };

  /**
   * Registers a font with the document and lists it.
   *
   * @param entry - The library entry.
   * @param bytes - The font file.
   */
  const admit = async (entry: FontEntry, bytes: ArrayBuffer) => {
    const face = await loader.load(entry.cssFamily, bytes, faceDescriptors(entry.info));
    faces.set(entry.id, face);
    stored.set(entry.id, bytes);
    setState((draft) => {
      draft.fonts.push(entry);
    });
  };

  /**
   * Restores one saved font, re-reading metadata written by another version.
   *
   * @param record - The saved record.
   */
  const restoreOne = async (record: StoredFont) => {
    let { entry } = record;
    if (record.metaVersion !== META_VERSION) {
      entry = createFontEntry({ ...entry, info: await parser.parse(record.bytes) });
      await track(
        store?.saveFont({ ...record, entry, metaVersion: META_VERSION }) ?? Promise.resolve(),
      );
    }
    await admit(entry, record.bytes);
  };

  const restore = async () => {
    // Leave the creating scope before any write.
    await Promise.resolve();
    try {
      const records = (await store?.listFonts()) ?? [];
      records.sort((a, b) => a.entry.addedAt - b.entry.addedAt);
      for (const record of records) {
        try {
          await restoreOne(record);
        } catch {
          notify({
            fileName: record.entry.fileName,
            message: 'Could not restore this font. It was removed.',
            tone: 'danger',
          });
          await track(store?.deleteFont(record.id) ?? Promise.resolve());
        }
      }
    } catch {
      // Storage unavailable (private mode, blocked): start empty.
    } finally {
      setRestoring(false);
    }
  };
  const restored = restore();

  /**
   * Saves a newly added font; on failure keeps it for this session only.
   *
   * @param entry - The library entry.
   * @param bytes - The font file.
   */
  const persist = async (entry: FontEntry, bytes: ArrayBuffer) => {
    if (!store) return;
    try {
      await track(store.saveFont({ id: entry.id, entry, bytes, metaVersion: META_VERSION }));
    } catch {
      notify({
        fileName: entry.fileName,
        message: 'Added for this session only. The browser did not allow saving it.',
        tone: 'neutral',
      });
    }
  };

  const addFile = async (file: File) => {
    try {
      const bytes = await file.arrayBuffer();
      const id = await hash(bytes);
      if (faces.has(id) || inFlight.has(id)) {
        notify({ fileName: file.name, message: 'Already in your library.', tone: 'neutral' });
        return;
      }
      inFlight.add(id);
      try {
        const info = await parser.parse(bytes);
        const entry = createFontEntry({
          id,
          fileName: file.name,
          size: file.size,
          info,
          addedAt: now(),
        });
        await admit(entry, bytes);
        await persist(entry, bytes);
      } finally {
        inFlight.delete(id);
      }
    } catch (error) {
      notify({ fileName: file.name, message: messageOf(error), tone: 'danger' });
    }
  };

  return {
    get fonts() {
      return state.fonts;
    },
    get notices() {
      return state.notices;
    },
    pending,
    restoring,
    restored,
    settled: async () => {
      await Promise.allSettled([...writes]);
    },
    async add(files) {
      setPending((count) => count + files.length);
      await restored;
      for (const file of files) {
        await addFile(file);
        setPending((count) => count - 1);
      }
    },
    remove(id) {
      faces.get(id)?.release();
      faces.delete(id);
      stored.delete(id);
      if (store) void track(store.deleteFont(id)).catch(() => undefined);
      setState((draft) => {
        const index = draft.fonts.findIndex((font) => font.id === id);
        if (index >= 0) draft.fonts.splice(index, 1);
      });
    },
    find: (id) => state.fonts.find((font) => font.id === id),
    bytes: (id) => stored.get(id),
    dismissNotice(index) {
      setState((draft) => {
        draft.notices.splice(index, 1);
      });
    },
  };
}
