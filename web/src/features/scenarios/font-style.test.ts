import { describe, expect, test } from 'vitest';

import { createFontEntry } from '../library/font-entry';
import { fontInfo } from '../library/test-fonts';
import { fontStack, stageStyle, styleOf } from './font-style';

describe('fontStack', () => {
  test('quotes the family and falls back to the system font', () => {
    expect(fontStack('fx-abc')).toBe('"fx-abc", system-ui, sans-serif');
  });
});

describe('styleOf', () => {
  test('takes the CSS family from a library entry', () => {
    const entry = createFontEntry({
      id: 'abcdef1234567890',
      fileName: 'q.ttf',
      size: 1,
      info: fontInfo(),
      addedAt: 1,
    });
    expect(styleOf(entry)).toEqual({ family: 'fx-abcdef123456' });
  });
});

describe('stageStyle', () => {
  test('exposes heading and body fonts as custom properties', () => {
    expect(stageStyle({ heading: { family: 'fx-a' }, body: { family: 'fx-b' } })).toEqual({
      '--fx-heading-family': '"fx-a", system-ui, sans-serif',
      '--fx-heading-variation': 'normal',
      '--fx-heading-features': 'normal',
      '--fx-body-family': '"fx-b", system-ui, sans-serif',
      '--fx-body-variation': 'normal',
      '--fx-body-features': 'normal',
      '--fx-accent-family': '"fx-b", system-ui, sans-serif',
      '--fx-accent-variation': 'normal',
      '--fx-accent-features': 'normal',
    });
  });

  test('sets an accent font for eyebrows, labels and numerals', () => {
    const style = stageStyle({
      heading: { family: 'fx-a' },
      body: { family: 'fx-b' },
      accent: { family: 'fx-c' },
    });
    expect(style['--fx-accent-family']).toBe('"fx-c", system-ui, sans-serif');
  });

  test('passes variation and feature settings through', () => {
    const style = stageStyle({
      heading: { family: 'fx-a', variation: "'wght' 700", features: "'ss01' 1" },
      body: { family: 'fx-a' },
    });
    expect(style['--fx-heading-variation']).toBe("'wght' 700");
    expect(style['--fx-heading-features']).toBe("'ss01' 1");
  });
});
