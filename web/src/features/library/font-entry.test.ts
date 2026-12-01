import { describe, expect, test } from 'vitest';

import { createFontEntry, faceDescriptors } from './font-entry';
import { fontInfo } from './test-fonts';

describe('createFontEntry', () => {
  test('derives a unique CSS family from the content id', () => {
    const entry = createFontEntry({
      id: 'a1b2c3d4e5f6a7b8',
      fileName: 'Quicksand-Regular.ttf',
      size: 95_440,
      info: fontInfo(),
      addedAt: 1,
    });
    expect(entry.cssFamily).toBe('fx-a1b2c3d4e5f6');
    expect(entry.fileName).toBe('Quicksand-Regular.ttf');
    expect(entry.name).toBe('Quicksand Regular');
  });

  test('names a font from family and style when there is no full name', () => {
    const entry = createFontEntry({
      id: 'ff',
      fileName: 'x.otf',
      size: 1,
      info: fontInfo({ fullName: null, family: 'Cantarell', style: 'Bold' }),
      addedAt: 1,
    });
    expect(entry.name).toBe('Cantarell Bold');
  });
});

describe('faceDescriptors', () => {
  test('is empty for static fonts', () => {
    expect(faceDescriptors(fontInfo())).toEqual({});
  });

  test('declares the weight and width ranges of variable fonts', () => {
    const info = fontInfo({
      isVariable: true,
      axes: [
        { tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, hidden: false },
        { tag: 'wdth', name: 'Width', min: 75, default: 100, max: 125, hidden: false },
      ],
    });
    expect(faceDescriptors(info)).toEqual({ weight: '100 900', stretch: '75% 125%' });
  });
});
