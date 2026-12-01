/** A class name, or a falsy value to skip it. */
export type ClassValue = string | false | null | undefined;

/**
 * Joins the truthy class names into one `class` string.
 *
 * Used where the same class list is shared by more than one element (for
 * example a button that renders as `<a>` or `<button>`).
 *
 * @param values - Class names; falsy entries are dropped.
 * @returns The space-separated class string.
 * @example
 * cx('al-btn', isFull && 'al-btn--full'); // 'al-btn al-btn--full'
 */
export function cx(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}
