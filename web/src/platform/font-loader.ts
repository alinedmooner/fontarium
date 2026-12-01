/** A font registered with the document, under its own family name. */
export interface LoadedFace {
  /** The CSS family name to use in `font-family`. */
  family: string;
  /** Unregisters the font and frees it. */
  release: () => void;
}

/**
 * Port for making font bytes usable in CSS. The app depends on this
 * interface; tests pass an in-memory fake.
 */
export interface FontLoader {
  /**
   * Registers font bytes under a family name.
   *
   * @param family - Unique CSS family name.
   * @param bytes - TrueType, OpenType, WOFF or WOFF2 data.
   * @param descriptors - Ranges for variable fonts, e.g. `{ weight: '100 900' }`.
   * @returns The registered face.
   * @throws {FontLoadError} When the browser rejects the data.
   */
  load(family: string, bytes: ArrayBuffer, descriptors?: FontFaceDescriptors): Promise<LoadedFace>;
}

/** The browser refused to use a file as a font, even though it parsed. */
export class FontLoadError extends Error {
  /**
   * @param fileFamily - The family the font was being registered as.
   */
  constructor(fileFamily: string) {
    super('The browser could not use this font. The file may be damaged.');
    this.name = 'FontLoadError';
    this.cause = fileFamily;
  }
}

/**
 * {@link FontLoader} backed by the CSS Font Loading API. Nothing is uploaded:
 * the bytes go straight from the file into a `FontFace`.
 *
 * @param fonts - The font set to register with. Defaults to `document.fonts`.
 * @returns A loader.
 */
export function createBrowserFontLoader(fonts: FontFaceSet = document.fonts): FontLoader {
  return {
    async load(family, bytes, descriptors) {
      const face = new FontFace(family, bytes, descriptors);
      try {
        await face.load();
      } catch {
        throw new FontLoadError(family);
      }
      fonts.add(face);
      return {
        family,
        release: () => {
          fonts.delete(face);
        },
      };
    },
  };
}
