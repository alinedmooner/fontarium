import type { FontInfo } from '../../platform/font-meta/parser';

/** A font in the library. Plain data, safe to store and serialise. */
export interface FontEntry {
  /** Content id: SHA-256 of the file, hex. */
  id: string;
  /** Name of the dropped file. */
  fileName: string;
  /** File size in bytes. */
  size: number;
  /** Metadata read from the file. */
  info: FontInfo;
  /** Unique CSS family the font is registered under. */
  cssFamily: string;
  /** Display name, e.g. `Quicksand Regular`. */
  name: string;
  /** When it was added, in milliseconds since the epoch. */
  addedAt: number;
}

/** What {@link createFontEntry} needs. */
export interface FontEntryInput {
  /** Content id. */
  id: string;
  /** File name. */
  fileName: string;
  /** File size in bytes. */
  size: number;
  /** Parsed metadata. */
  info: FontInfo;
  /** Timestamp in milliseconds. */
  addedAt: number;
}

/**
 * Factory for library entries: derives the CSS family and display name in
 * one place so every view agrees on them.
 *
 * The CSS family is `fx-` plus the first 12 hex digits of the content id:
 * unique per file and never clashing with installed fonts.
 *
 * @param input - Id, file facts and metadata.
 * @returns The entry.
 */
export function createFontEntry(input: FontEntryInput): FontEntry {
  return {
    ...input,
    cssFamily: `fx-${input.id.slice(0, 12)}`,
    name: input.info.fullName ?? `${input.info.family} ${input.info.style}`,
  };
}

/**
 * `FontFace` descriptors for a font: the weight and width ranges of a
 * variable font, so CSS `font-weight` and `font-stretch` select along the axes.
 *
 * @param info - Font metadata.
 * @returns Descriptors; empty for static fonts.
 */
export function faceDescriptors(info: FontInfo): FontFaceDescriptors {
  const descriptors: FontFaceDescriptors = {};
  const weight = info.axes.find((axis) => axis.tag === 'wght');
  if (weight) descriptors.weight = `${String(weight.min)} ${String(weight.max)}`;
  const width = info.axes.find((axis) => axis.tag === 'wdth');
  if (width) descriptors.stretch = `${String(width.min)}% ${String(width.max)}%`;
  return descriptors;
}
