import { describe, expect, test } from 'vitest';

import { formatBytes, plural } from './format';

describe('formatBytes', () => {
  test('uses bytes, KB and MB with at most one decimal', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(95_440)).toBe('93.2 KB');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(20 * 1024 * 1024)).toBe('20 MB');
  });
});

describe('plural', () => {
  test('picks the singular or plural noun', () => {
    expect(plural(1, 'axis', 'axes')).toBe('1 axis');
    expect(plural(3, 'axis', 'axes')).toBe('3 axes');
    expect(plural(0, 'font', 'fonts')).toBe('0 fonts');
  });

  test('groups thousands', () => {
    expect(plural(1322, 'glyph', 'glyphs')).toBe('1,322 glyphs');
  });
});
