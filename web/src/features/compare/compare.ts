import {
  clampToAxis,
  featureSettings,
  variationSettings,
  type TypeSettings,
} from '../axes/settings';
import type { FontEntry } from '../library/font-entry';
import type { FontStyle } from '../scenarios/font-style';

/** Most fonts compared at once; beyond this the columns get too narrow to judge. */
export const MAX_COMPARED = 6;

/**
 * Adds or removes a font from the comparison, keeping pick order.
 *
 * @param selected - Ids currently compared.
 * @param id - The font to toggle.
 * @returns The new selection; unchanged when full.
 */
export function toggleSelection(selected: readonly string[], id: string): string[] {
  if (selected.includes(id)) return selected.filter((candidate) => candidate !== id);
  if (selected.length >= MAX_COMPARED) return [...selected];
  return [...selected, id];
}

/**
 * The selection as a URL value.
 *
 * @param selected - Ids.
 * @returns Comma-separated ids.
 */
export function serialiseSelection(selected: readonly string[]): string {
  return selected.join(',');
}

/**
 * Reads a selection from the URL, keeping only fonts that exist.
 *
 * @param value - The `fonts` search parameter.
 * @param known - Ids in the library.
 * @returns Valid ids, in URL order.
 */
export function parseSelection(value: string | undefined, known: readonly string[]): string[] {
  if (!value) return [];
  return value.split(',').filter((id) => known.includes(id));
}

/** An axis offered to every compared font at once. */
export interface SharedAxis {
  /** Axis tag. */
  tag: string;
  /** Display name. */
  name: string;
  /** Lowest minimum among the fonts. */
  min: number;
  /** Highest maximum among the fonts. */
  max: number;
  /** Default of the first font that has the axis. */
  default: number;
}

/**
 * The union of the visible axes of several fonts, by tag. The range spans
 * every font; each font clamps a shared value to its own range.
 *
 * @param fonts - Compared fonts.
 * @returns Shared axes, in first-seen order.
 */
export function sharedAxes(fonts: readonly FontEntry[]): SharedAxis[] {
  const byTag = new Map<string, SharedAxis>();
  for (const font of fonts) {
    for (const axis of font.info.axes) {
      if (axis.hidden) continue;
      const known = byTag.get(axis.tag);
      if (known) {
        known.min = Math.min(known.min, axis.min);
        known.max = Math.max(known.max, axis.max);
      } else {
        byTag.set(axis.tag, {
          tag: axis.tag,
          name: axis.name ?? axis.tag,
          min: axis.min,
          max: axis.max,
          default: axis.default,
        });
      }
    }
  }
  return [...byTag.values()];
}

/**
 * The style of a compared font: its own settings, with any shared axis
 * values laid over them and clamped to the font's ranges.
 *
 * @param font - The font.
 * @param own - Its saved type settings.
 * @param shared - Shared axis values by tag.
 * @returns Its style.
 */
export function compareStyle(
  font: FontEntry,
  own: TypeSettings,
  shared: Readonly<Record<string, number>>,
): FontStyle {
  const axes = { ...own.axes };
  for (const axis of font.info.axes) {
    const value = shared[axis.tag];
    if (value !== undefined) axes[axis.tag] = clampToAxis(axis, value);
  }
  const settings = { ...own, axes };
  return {
    family: font.cssFamily,
    variation: variationSettings(font.info, settings),
    features: featureSettings(settings),
  };
}
