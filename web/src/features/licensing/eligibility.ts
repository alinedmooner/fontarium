import type { FontInfo } from '../../platform/font-meta/parser';
import { LICENSE_LABELS } from '../library/labels';

/** Whether a font can go to the public gallery, and on what terms. */
export type PublishEligibility =
  { status: 'free'; license: string } | { status: 'needs-declaration' } | { status: 'restricted' };

/** Licences that allow redistribution. Mirrors the server's policy. */
const FREE = new Set(['ofl', 'apache', 'ufl', 'mit']);

/**
 * The server's publish policy, read ahead for the interface. The server
 * decides again on publish, so this only shapes what the panel offers.
 *
 * @param info - Font metadata.
 * @returns The eligibility.
 */
export function publishEligibility(info: FontInfo): PublishEligibility {
  if (info.embedding.permission === 'restricted') return { status: 'restricted' };
  if (FREE.has(info.license.kind)) {
    return { status: 'free', license: LICENSE_LABELS[info.license.kind].long };
  }
  return { status: 'needs-declaration' };
}
