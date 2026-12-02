import type { FontEntry } from '../library/font-entry';

/** How a role (heading or body) is set: which font and which settings. */
export interface FontStyle {
  /** CSS family the font is registered under. */
  family: string;
  /** `font-variation-settings` value, e.g. `'wght' 650`. */
  variation?: string;
  /** `font-feature-settings` value, e.g. `'ss01' 1`. */
  features?: string;
}

/** The two roles every scenario sets type for. */
export interface StageFonts {
  /** Headlines and titles. */
  heading: FontStyle;
  /** Paragraphs, labels and small print. */
  body: FontStyle;
}

/**
 * A `font-family` value: the previewed font, then the system font for any
 * character it lacks.
 *
 * @param family - CSS family name.
 * @returns The stack.
 */
export function fontStack(family: string): string {
  return `"${family}", system-ui, sans-serif`;
}

/**
 * The default style of a library font: no variation or feature overrides.
 *
 * @param entry - A library font.
 * @returns Its style.
 */
export function styleOf(entry: FontEntry): FontStyle {
  return { family: entry.cssFamily };
}

/**
 * Custom properties for a scenario stage. Scenarios read only these, so one
 * stylesheet serves single-font previews, comparisons and pairings.
 *
 * @param fonts - Heading and body styles.
 * @returns Inline style object.
 */
export function stageStyle(fonts: StageFonts): Record<string, string> {
  const style: Record<string, string> = {};
  for (const role of ['heading', 'body'] as const) {
    const font = fonts[role];
    style[`--fx-${role}-family`] = fontStack(font.family);
    style[`--fx-${role}-variation`] = font.variation ?? 'normal';
    style[`--fx-${role}-features`] = font.features ?? 'normal';
  }
  return style;
}
