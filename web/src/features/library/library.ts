import type { Accessor } from 'solid-js';
import { createSignal, createStore } from 'solid-js';

import type { FontLoader, LoadedFace } from '../../platform/font-loader';
import { FontLoadError } from '../../platform/font-loader';
import { FontParseError, type FontParser } from '../../platform/font-meta/parser';
import { sha256Hex } from '../../platform/hash';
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
}

/** The library of fonts the user has dropped in this browser. */
export interface FontLibrary {
  /** Fonts in the order they were added. */
  readonly fonts: readonly FontEntry[];
  /** Messages about files that were skipped or failed. */
  readonly notices: readonly Notice[];
  /** Number of files still being read. */
  pending: Accessor<number>;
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
  const { parser, loader, hash = sha256Hex, now = Date.now } = dependencies;
  const [state, setState] = createStore<{ fonts: FontEntry[]; notices: Notice[] }>({
    fonts: [],
    notices: [],
  });
  const [pending, setPending] = createSignal(0);
  const faces = new Map<string, LoadedFace>();
  const stored = new Map<string, ArrayBuffer>();
  const inFlight = new Set<string>();

  const notify = (notice: Notice) => {
    setState((draft) => {
      draft.notices.push(notice);
    });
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
        const face = await loader.load(entry.cssFamily, bytes, faceDescriptors(info));
        faces.set(id, face);
        stored.set(id, bytes);
        setState((draft) => {
          draft.fonts.push(entry);
        });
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
    async add(files) {
      setPending((count) => count + files.length);
      for (const file of files) {
        await addFile(file);
        setPending((count) => count - 1);
      }
    },
    remove(id) {
      faces.get(id)?.release();
      faces.delete(id);
      stored.delete(id);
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
