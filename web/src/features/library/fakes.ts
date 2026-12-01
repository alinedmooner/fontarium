import type { FontLoader, LoadedFace } from '../../platform/font-loader';
import { FontParseError, type FontParser } from '../../platform/font-meta/parser';
import { fontInfo } from './test-fonts';

/**
 * Parser fake: files whose text starts with `bad` fail like a non-font; any
 * other text becomes the family name.
 *
 * @returns A fake parser.
 */
export function fakeParser(): FontParser {
  return {
    parse(bytes) {
      const text = new TextDecoder().decode(bytes);
      if (text.startsWith('bad')) {
        return Promise.reject(
          new FontParseError(
            'unknown-format',
            'This file is not a TrueType, OpenType, WOFF or WOFF2 font.',
          ),
        );
      }
      return Promise.resolve(fontInfo({ family: text, fullName: `${text} Regular` }));
    },
  };
}

/** A loader fake that records which families are loaded. */
export interface FakeLoader extends FontLoader {
  /** Families currently loaded. */
  loaded: Set<string>;
}

/**
 * Loader fake that keeps loaded families in memory.
 *
 * @returns A fake loader.
 */
export function fakeLoader(): FakeLoader {
  const loaded = new Set<string>();
  return {
    loaded,
    load(family) {
      loaded.add(family);
      const face: LoadedFace = {
        family,
        release: () => {
          loaded.delete(family);
        },
      };
      return Promise.resolve(face);
    },
  };
}

/**
 * Hasher fake: the id is the file text, so equal contents share an id.
 *
 * @param bytes - File contents.
 * @returns The text as a hex-like id.
 */
export function fakeHash(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  return Promise.resolve(`id-${new TextDecoder().decode(bytes)}`);
}

/**
 * Makes a `File` whose contents are the given text.
 *
 * @param name - File name.
 * @param text - Contents.
 * @returns The file.
 */
export function file(name: string, text: string): File {
  return new File([text], name, { type: 'font/ttf' });
}
