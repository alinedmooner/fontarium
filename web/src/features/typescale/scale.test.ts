import { describe, expect, test } from 'vitest';

import { RATIOS, ratioById, scaleCss, typeScale } from './scale';

describe('typeScale', () => {
  test('multiplies the base by the ratio for each step', () => {
    const steps = typeScale({ base: 16, ratio: 1.25, from: -1, to: 3 });
    expect(steps.map((step) => [step.step, step.px])).toEqual([
      [-1, 12.8],
      [0, 16],
      [1, 20],
      [2, 25],
      [3, 31.25],
    ]);
    expect(steps[0]!.rem).toBe(0.8);
  });

  test('rounds to two decimals in pixels and three in rems', () => {
    const [, , step] = typeScale({ base: 16, ratio: 1.333, from: 0, to: 2 });
    expect(step!.px).toBe(28.43);
    expect(step!.rem).toBe(1.777);
  });
});

describe('scaleCss', () => {
  test('writes one custom property per step, largest first', () => {
    const css = scaleCss(typeScale({ base: 16, ratio: 1.25, from: -1, to: 1 }));
    expect(css).toBe(
      [
        ':root {',
        '  --step-1: 1.25rem;',
        '  --step-0: 1rem;',
        '  --step--1: 0.8rem;',
        '}',
        '',
      ].join('\n'),
    );
  });
});

describe('ratios', () => {
  test('are the classic musical intervals', () => {
    expect(RATIOS.map((ratio) => ratio.value)).toEqual([
      1.067, 1.125, 1.2, 1.25, 1.333, 1.414, 1.5, 1.618,
    ]);
    expect(ratioById('major-third')?.value).toBe(1.25);
    expect(ratioById('nope')).toBeUndefined();
  });
});
