import type { FontInfo } from './generated/FontInfo';

export type { FontInfo } from './generated/FontInfo';
export type { Axis } from './generated/Axis';
export type { NamedInstance } from './generated/NamedInstance';
export type { FontFormat } from './generated/FontFormat';
export type { LicenseKind } from './generated/LicenseKind';
export type { EmbeddingPermission } from './generated/EmbeddingPermission';

/** Stable codes of the errors raised by `font-meta`. */
export type FontErrorCode = 'too-large' | 'unknown-format' | 'collection' | 'malformed';

/**
 * A file could not be read as a font. `message` is written for end users;
 * `code` lets the UI react to specific cases.
 */
export class FontParseError extends Error {
  /** Machine-readable reason. */
  readonly code: FontErrorCode;

  /**
   * @param code - Machine-readable reason.
   * @param message - Readable explanation for the user.
   */
  constructor(code: FontErrorCode, message: string) {
    super(message);
    this.name = 'FontParseError';
    this.code = code;
  }
}

/**
 * Port for reading font metadata. The app depends on this interface; the
 * WebAssembly adapter below implements it, and tests can pass a fake.
 */
export interface FontParser {
  /**
   * Reads a TrueType, OpenType, WOFF or WOFF2 file.
   *
   * @param bytes - The file contents.
   * @returns The font's metadata.
   * @throws {FontParseError} When the file is not a readable single font.
   */
  parse(bytes: ArrayBuffer | Uint8Array): Promise<FontInfo>;
}

/** The functions the WebAssembly module exposes once initialised. */
export interface FontMetaModule {
  /** Inspects a font; throws `{ code, message }` on failure. */
  inspect: (bytes: Uint8Array) => unknown;
}

/**
 * Loads and initialises the WebAssembly build of `font-meta`. Code-split: the
 * module and its `.wasm` are fetched only when this runs.
 *
 * @returns The initialised module.
 */
export async function loadFontMetaModule(): Promise<FontMetaModule> {
  const module = await import('./wasm/font_meta_wasm.js');
  await module.default();
  return module;
}

/**
 * Whether a thrown value is the `{ code, message }` payload from WebAssembly.
 *
 * @param value - The thrown value.
 * @returns True for a font-meta error payload.
 */
function isErrorPayload(value: unknown): value is { code: FontErrorCode; message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

/**
 * Creates the WebAssembly-backed {@link FontParser}.
 *
 * The module is loaded on the first `parse` call (import on interaction) and
 * shared by later calls, so the app pays for it only when a font is dropped.
 *
 * @param load - Loads the module; injectable for tests.
 * @returns A parser.
 */
export function createWasmFontParser(
  load: () => Promise<FontMetaModule> = loadFontMetaModule,
): FontParser {
  let module: Promise<FontMetaModule> | undefined;
  return {
    async parse(bytes) {
      module ??= load();
      const { inspect } = await module;
      const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
      try {
        return inspect(view) as FontInfo;
      } catch (error) {
        if (isErrorPayload(error)) throw new FontParseError(error.code, error.message);
        throw error;
      }
    },
  };
}
