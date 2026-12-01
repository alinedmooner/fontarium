const integer = new Intl.NumberFormat('en-US');
const oneDecimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/**
 * Formats a byte count with binary units, as file managers do.
 *
 * @param bytes - Size in bytes.
 * @returns E.g. `512 B`, `93.2 KB`, `20 MB`.
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${integer.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${oneDecimal.format(bytes / 1024)} KB`;
  return `${oneDecimal.format(bytes / (1024 * 1024))} MB`;
}

/**
 * Counts a noun: `1 axis`, `3 axes`, `1,322 glyphs`.
 *
 * @param count - How many.
 * @param singular - Noun for one.
 * @param pluralForm - Noun for any other count.
 * @returns The count and the noun.
 */
export function plural(count: number, singular: string, pluralForm: string): string {
  return `${integer.format(count)} ${count === 1 ? singular : pluralForm}`;
}
