import { describe, expect, test } from 'vitest';

import { createFontEntry } from '../library/font-entry';
import { fontInfo } from '../library/test-fonts';
import {
  MAX_COMPARED,
  compareStyle,
  parseSelection,
  serialiseSelection,
  sharedAxes,
  toggleSelection,
} from './compare';

const entry = (family: string, axes = fontInfo().axes) =>
  createFontEntry({
    id: `${family.toLowerCase()}000000000000`,
    fileName: `${family}.ttf`,
    size: 1,
    info: fontInfo({ family, fullName: `${family} Regular`, isVariable: axes.length > 0, axes }),
    addedAt: 0,
  });

const weight = (min: number, max: number) => ({
  tag: 'wght',
  name: 'Weight',
  min,
  default: 400,
  max,
  hidden: false,
});

describe('selection', () => {
  test('adds and removes fonts, keeping the order they were picked in', () => {
    expect(toggleSelection(['a'], 'b')).toEqual(['a', 'b']);
    expect(toggleSelection(['a', 'b'], 'a')).toEqual(['b']);
  });

  test('stops at the maximum', () => {
    const full = Array.from({ length: MAX_COMPARED }, (_, i) => `f${String(i)}`);
    expect(toggleSelection(full, 'extra')).toEqual(full);
  });

  test('round-trips through the URL, dropping unknown ids', () => {
    expect(serialiseSelection(['a', 'b'])).toBe('a,b');
    expect(parseSelection('a,zz,b', ['a', 'b'])).toEqual(['a', 'b']);
    expect(parseSelection(undefined, ['a'])).toEqual([]);
  });
});

describe('sharedAxes', () => {
  test('merges axes by tag across fonts, spanning every range', () => {
    const fonts = [
      entry('A', [weight(100, 900)]),
      entry('B', [
        weight(300, 700),
        { ...weight(75, 125), tag: 'wdth', name: 'Width', default: 100 },
      ]),
    ];
    expect(sharedAxes(fonts)).toEqual([
      { tag: 'wght', name: 'Weight', min: 100, max: 900, default: 400 },
      { tag: 'wdth', name: 'Width', min: 75, max: 125, default: 100 },
    ]);
  });

  test('ignores static fonts and hidden axes', () => {
    expect(sharedAxes([entry('S', [])])).toEqual([]);
    expect(sharedAxes([entry('H', [{ ...weight(100, 900), hidden: true }])])).toEqual([]);
  });
});

describe('compareStyle', () => {
  test("uses the font's own settings when nothing is shared", () => {
    const font = entry('A', [weight(100, 900)]);
    expect(compareStyle(font, { axes: { wght: 650 }, features: {} }, {})).toMatchObject({
      variation: "'wght' 650",
    });
  });

  test('overrides axes with shared values, clamped to each font', () => {
    const narrow = entry('B', [weight(300, 700)]);
    expect(
      compareStyle(narrow, { axes: { wght: 400 }, features: {} }, { wght: 900 }),
    ).toMatchObject({
      variation: "'wght' 700",
    });
  });
});
