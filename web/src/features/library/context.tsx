import type { Element } from 'solid-js';
import { createContext, useContext } from 'solid-js';

import { createBrowserFontLoader } from '../../platform/font-loader';
import { createWasmFontParser } from '../../platform/font-meta/parser';
import {
  createIndexedDbWorkspaceStore,
  createMemoryWorkspaceStore,
  type WorkspaceStore,
} from '../../platform/workspace-store';
import { createFontLibrary, type FontLibrary, type StoredFont } from './library';

/** Shares one {@link FontLibrary} with every route. Tests provide a fake-backed one. */
export const FontLibraryContext = createContext<FontLibrary>();

/**
 * Shares the workspace store, for settings such as the sample text. Outside
 * a provider it falls back to memory, so features work in isolation.
 */
export const WorkspaceStoreContext = createContext<WorkspaceStore<StoredFont>>(
  createMemoryWorkspaceStore<StoredFont>(),
);

/**
 * Reads the workspace store from context.
 *
 * @returns The store.
 */
export function useWorkspaceStore(): WorkspaceStore<StoredFont> {
  return useContext(WorkspaceStoreContext);
}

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
 * API, SHA-256 ids and IndexedDB, so fonts survive reloads.
 *
 * @param props - The app.
 * @param props.children - Everything that uses the library.
 */
export function FontLibraryProvider(props: { children?: Element }) {
  const store = createIndexedDbWorkspaceStore<StoredFont>();
  const library = createFontLibrary({
    parser: createWasmFontParser(),
    loader: createBrowserFontLoader(),
    store,
  });
  return (
    <WorkspaceStoreContext value={store}>
      <FontLibraryContext value={library}>{props.children}</FontLibraryContext>
    </WorkspaceStoreContext>
  );
}
