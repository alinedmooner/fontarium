import type { SaveFile } from '../subset/subset';

/** A font to embed in an exported image: its preview family and its bytes. */
export interface EmbeddedFont {
  /** CSS family the font is registered under in the page. */
  family: string;
  /** Original font file. */
  bytes: ArrayBuffer;
}

/**
 * Base64 data URL of some bytes, through the platform's encoder.
 *
 * @param bytes - The data.
 * @returns `data:font/sfnt;base64,…`.
 */
function dataUrl(bytes: ArrayBuffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // readAsDataURL always yields a string.
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      reject(reader.error ?? new Error('The font could not be read.'));
    };
    reader.readAsDataURL(new Blob([bytes], { type: 'font/sfnt' }));
  });
}

/**
 * `@font-face` rules that embed fonts as data URLs. Preview fonts are
 * registered with the CSS Font Loading API, not stylesheets, so the image
 * renderer cannot find them on its own. Every weight is covered, as in the
 * preview, so variable fonts follow `font-weight`.
 *
 * @param fonts - Fonts to embed.
 * @returns The CSS.
 */
export async function fontFaceCss(fonts: readonly EmbeddedFont[]): Promise<string> {
  const rules = await Promise.all(
    fonts.map(
      async (font) =>
        `@font-face { font-family: "${font.family}"; src: url("${await dataUrl(font.bytes)}"); font-weight: 1 1000; }`,
    ),
  );
  return rules.join('\n');
}

/**
 * A file name for an exported image.
 *
 * @param scenario - Scenario label.
 * @param fonts - Font names shown.
 * @returns `fontarium-<scenario>-<fonts>.png`, lower case.
 */
export function imageFileName(scenario: string, fonts: readonly string[]): string {
  const slug = [scenario, ...fonts]
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `fontarium-${slug}.png`;
}

/**
 * The first opaque background behind a node, so the image matches the theme.
 *
 * @param node - The exported node.
 * @returns A CSS colour.
 */
function backgroundOf(node: Element): string {
  for (let current: Element | null = node; current; current = current.parentElement) {
    const color = getComputedStyle(current).backgroundColor;
    if (color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') return color;
  }
  return getComputedStyle(document.body).backgroundColor;
}

/**
 * Renders a node to a PNG at twice its size, with its fonts embedded, and
 * saves it. The renderer loads on first use.
 *
 * @param node - What to export.
 * @param fonts - Fonts the node uses.
 * @param fileName - Name to save under.
 * @param save - How to save the file.
 */
export async function exportImage(
  node: HTMLElement,
  fonts: readonly EmbeddedFont[],
  fileName: string,
  save: SaveFile,
): Promise<void> {
  const [{ domToBlob }, cssText] = await Promise.all([
    import('modern-screenshot'),
    fontFaceCss(fonts),
  ]);
  const image = await domToBlob(node, {
    scale: 2,
    backgroundColor: backgroundOf(node),
    font: cssText ? { cssText } : {},
  });
  save(image, fileName);
}
