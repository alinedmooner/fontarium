import type { Element } from 'solid-js';
import { createContext, useContext } from 'solid-js';

import { createBrowserFontLoader } from '../../platform/font-loader';
import { createWasmFontParser } from '../../platform/font-meta/parser';
import { createFontLibrary, type FontLibrary } from './library';

/** Shares one {@link FontLibrary} with every route. Tests provide a fake-backed one. */
export const FontLibraryContext = createContext<FontLibrary>();

/**
 * Reads the library from context. Throws if no provider is mounted.
 *
 * @returns The library.
 */
export function useFontLibrary(): FontLibrary {
  return useContext(FontLibraryContext);
}

/**
 * Provides the browser library: WebAssembly metadata, the CSS Font Loading
 * API and SHA-256 ids.
 *
 * @param props - The app.
 * @param props.children - Everything that uses the library.
 */
export function FontLibraryProvider(props: { children?: Element }) {
  const library = createFontLibrary({
    parser: createWasmFontParser(),
    loader: createBrowserFontLoader(),
  });
  return <FontLibraryContext value={library}>{props.children}</FontLibraryContext>;
}
