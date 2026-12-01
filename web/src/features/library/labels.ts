import type { BadgeTone } from '../../ui/Badge';
import type { EmbeddingPermission, FontInfo, LicenseKind } from '../../platform/font-meta/parser';
import { plural } from '../../lib/format';

/** Short badge text, full name and tone for each licence kind. */
export const LICENSE_LABELS: Record<LicenseKind, { short: string; long: string; tone: BadgeTone }> =
  {
    ofl: { short: 'OFL', long: 'SIL Open Font License', tone: 'success' },
    apache: { short: 'Apache', long: 'Apache License', tone: 'success' },
    ufl: { short: 'UFL', long: 'Ubuntu Font Licence', tone: 'success' },
    mit: { short: 'MIT', long: 'MIT License', tone: 'success' },
    other: { short: 'Custom licence', long: 'Custom licence', tone: 'warning' },
    none: { short: 'No licence', long: 'No licence declared', tone: 'warning' },
  };

/** Readable embedding permission, with a badge tone when it limits use. */
export const EMBEDDING_LABELS: Record<
  EmbeddingPermission,
  { label: string; tone: BadgeTone | null }
> = {
  installable: { label: 'Installable', tone: null },
  editable: { label: 'Editable', tone: null },
  'preview-and-print': { label: 'Preview and print', tone: 'warning' },
  restricted: { label: 'Restricted', tone: 'danger' },
};

/**
 * One-line summary of a font's format and variability.
 *
 * @param info - Font metadata.
 * @returns E.g. `TTF · Variable · 2 axes` or `OTF · Static`.
 */
export function formatSummary(info: FontInfo): string {
  const parts = [info.format.toUpperCase(), info.isVariable ? 'Variable' : 'Static'];
  if (info.isVariable) parts.push(plural(info.axes.length, 'axis', 'axes'));
  return parts.join(' · ');
}
