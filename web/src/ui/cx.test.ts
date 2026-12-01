import { describe, expect, test } from 'vitest';

import { cx } from './cx';

describe('cx', () => {
  test('joins truthy class names with single spaces', () => {
    expect(cx('al-btn', 'al-btn--primary')).toBe('al-btn al-btn--primary');
  });

  test('drops false, null, undefined and empty strings', () => {
    expect(cx('a', false, null, undefined, '', 'b')).toBe('a b');
  });

  test('returns an empty string when nothing is truthy', () => {
    expect(cx(false, undefined)).toBe('');
  });
});
