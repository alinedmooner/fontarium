import { featureSettings, variationSettings, type TypeSettings } from '../axes/settings';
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

/** The roles every scenario sets type for. */
export interface StageFonts {
  /** Headlines and titles. */
  heading: FontStyle;
  /** Paragraphs and small print. */
  body: FontStyle;
  /** Eyebrows, buttons, meta lines and numerals. Defaults to the body font. */
  accent?: FontStyle;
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
 * The style of a library font, with the user's axis and feature settings
 * when given.
 *
 * @param entry - A library font.
 * @param settings - Its type settings, if any.
 * @returns Its style.
 */
export function styleOf(entry: FontEntry, settings?: TypeSettings): FontStyle {
  if (!settings) return { family: entry.cssFamily };
  return {
    family: entry.cssFamily,
    variation: variationSettings(entry.info, settings),
    features: featureSettings(settings),
  };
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
  const roles = { heading: fonts.heading, body: fonts.body, accent: fonts.accent ?? fonts.body };
  for (const [role, font] of Object.entries(roles)) {
    style[`--fx-${role}-family`] = fontStack(font.family);
    style[`--fx-${role}-variation`] = font.variation ?? 'normal';
    style[`--fx-${role}-features`] = font.features ?? 'normal';
  }
  return style;
}
