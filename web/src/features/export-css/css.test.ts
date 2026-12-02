import { describe, expect, test } from 'vitest';

import { fontInfo } from '../library/test-fonts';
import { exportCss, fontFileName, fontFaceRule } from './css';

const variable = fontInfo({
  family: 'Cantarell',
  style: 'Regular',
  isVariable: true,
  axes: [
    { tag: 'wght', name: 'Weight', min: 100, default: 400, max: 800, hidden: false },
    { tag: 'wdth', name: 'Width', min: 75, default: 100, max: 125, hidden: false },
  ],
});

describe('fontFaceRule', () => {
  test('describes a static font from its style name', () => {
    const css = fontFaceRule(fontInfo({ family: 'Quicksand', style: 'Bold' }));
    expect(css).toBe(
      [
        '@font-face {',
        '  font-family: "Quicksand";',
        '  src: url("./fonts/Quicksand-Bold.woff2") format("woff2");',
        '  font-weight: 700;',
        '  font-style: normal;',
        '  font-display: swap;',
        '}',
      ].join('\n'),
    );
  });

  test('reads italics and compound weights', () => {
    const css = fontFaceRule(fontInfo({ family: 'Quicksand', style: 'SemiBold Italic' }));
    expect(css).toContain('font-weight: 600;');
    expect(css).toContain('font-style: italic;');
  });

  test('gives variable fonts their weight and width ranges', () => {
    const css = fontFaceRule(variable);
    expect(css).toContain('font-weight: 100 800;');
    expect(css).toContain('font-stretch: 75% 125%;');
  });

  test('escapes quotes in family names', () => {
    expect(fontFaceRule(fontInfo({ family: 'My "Font"' }))).toContain(
      'font-family: "My \\"Font\\"";',
    );
  });
});

describe('fontFileName', () => {
  test('matches the server download name', () => {
    expect(fontFileName(fontInfo({ family: 'Open Sans', style: 'Semi Bold' }))).toBe(
      'OpenSans-SemiBold.woff2',
    );
  });
});

describe('exportCss', () => {
  test('defines one face per font, a variable per role and a class per role', () => {
    const quicksand = fontInfo({ family: 'Quicksand', style: 'Regular' });
    const css = exportCss([
      { role: 'heading', info: variable, variation: "'wght' 700", features: 'normal' },
      { role: 'body', info: quicksand, variation: 'normal', features: "'ss01' 1" },
      { role: 'accent', info: quicksand },
    ]);
    expect(css.match(/@font-face/g)).toHaveLength(2);
    expect(css).toContain('--font-heading: "Cantarell", system-ui, sans-serif;');
    expect(css).toContain('--font-accent: "Quicksand", system-ui, sans-serif;');
    expect(css).toContain(
      [
        '.heading {',
        '  font-family: var(--font-heading);',
        "  font-variation-settings: 'wght' 700;",
        '}',
      ].join('\n'),
    );
    expect(css).toContain(
      [
        '.body {',
        '  font-family: var(--font-body);',
        "  font-feature-settings: 'ss01' 1;",
        '}',
      ].join('\n'),
    );
    expect(css).not.toContain('normal;\n}');
  });
});
