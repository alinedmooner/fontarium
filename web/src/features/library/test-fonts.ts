import type { FontInfo } from '../../platform/font-meta/parser';

/**
 * Builds a realistic `FontInfo` for tests, based on Quicksand Regular.
 *
 * @param overrides - Fields to replace.
 * @returns A complete `FontInfo`.
 */
export function fontInfo(overrides: Partial<FontInfo> = {}): FontInfo {
  return {
    format: 'ttf',
    family: 'Quicksand',
    style: 'Regular',
    fullName: 'Quicksand Regular',
    postscriptName: 'Quicksand-Regular',
    version: 'Version 3.000',
    designer: null,
    manufacturer: null,
    license: { description: null, url: 'http://scripts.sil.org/OFL', kind: 'ofl' },
    embedding: { fsType: 0, permission: 'installable', noSubsetting: false, bitmapOnly: false },
    unitsPerEm: 1000,
    glyphCount: 731,
    isVariable: false,
    axes: [],
    instances: [],
    features: ['frac', 'kern', 'liga'],
    coverage: {
      codepoints: 684,
      blocks: [
        { name: 'Basic Latin', covered: 95, total: 95 },
        { name: 'Latin-1 Supplement', covered: 96, total: 96 },
      ],
    },
    ...overrides,
  };
}
