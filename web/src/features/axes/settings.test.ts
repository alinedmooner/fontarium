import { describe, expect, test } from 'vitest';

import { fontInfo } from '../library/test-fonts';
import {
  applyInstance,
  axisStep,
  defaultSettings,
  featureLabel,
  featureSettings,
  matchingInstance,
  userFeatures,
  variationSettings,
} from './settings';

const variable = fontInfo({
  isVariable: true,
  axes: [
    { tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, hidden: false },
    { tag: 'slnt', name: 'Slant', min: -10, default: 0, max: 0, hidden: false },
  ],
  instances: [
    { name: 'Regular', coordinates: { wght: 400, slnt: 0 } },
    { name: 'Bold', coordinates: { wght: 700, slnt: 0 } },
  ],
  features: ['ccmp', 'kern', 'liga', 'locl', 'mark', 'ss01', 'tnum', 'zero'],
});

describe('defaultSettings', () => {
  test('puts every axis at its default and overrides no feature', () => {
    expect(defaultSettings(variable)).toEqual({ axes: { wght: 400, slnt: 0 }, features: {} });
  });
});

describe('variationSettings', () => {
  test('is normal while every axis sits at its default', () => {
    expect(variationSettings(variable, defaultSettings(variable))).toBe('normal');
  });

  test('lists every axis once one has moved', () => {
    expect(variationSettings(variable, { axes: { wght: 650, slnt: 0 }, features: {} })).toBe(
      "'wght' 650, 'slnt' 0",
    );
  });

  test('is normal for static fonts', () => {
    expect(variationSettings(fontInfo(), { axes: {}, features: {} })).toBe('normal');
  });
});

describe('featureSettings', () => {
  test('is normal with no overrides', () => {
    expect(featureSettings({ axes: {}, features: {} })).toBe('normal');
  });

  test('turns features on and off explicitly', () => {
    expect(featureSettings({ axes: {}, features: { ss01: true, liga: false } })).toBe(
      "'ss01' 1, 'liga' 0",
    );
  });
});

describe('instances', () => {
  test('applies a named instance to the axes', () => {
    const bold = variable.instances[1]!;
    expect(applyInstance(defaultSettings(variable), bold).axes).toEqual({ wght: 700, slnt: 0 });
  });

  test('recognises the instance the axes match', () => {
    expect(matchingInstance(variable, defaultSettings(variable))?.name).toBe('Regular');
    expect(
      matchingInstance(variable, { axes: { wght: 701, slnt: 0 }, features: {} }),
    ).toBeUndefined();
  });
});

describe('axisStep', () => {
  test('uses whole steps for wide ranges and tenths for narrow ones', () => {
    expect(axisStep(variable.axes[0]!)).toBe(1);
    expect(axisStep(variable.axes[1]!)).toBe(0.1);
  });
});

describe('userFeatures', () => {
  test('hides features the shaper manages and reports which are on by default', () => {
    expect(userFeatures(variable)).toEqual([
      { tag: 'kern', label: 'Kerning', onByDefault: true },
      { tag: 'liga', label: 'Standard ligatures', onByDefault: true },
      { tag: 'ss01', label: 'Stylistic set 1', onByDefault: false },
      { tag: 'tnum', label: 'Tabular figures', onByDefault: false },
      { tag: 'zero', label: 'Slashed zero', onByDefault: false },
    ]);
  });
});

describe('featureLabel', () => {
  test('names known features and numbered sets, and falls back to the tag', () => {
    expect(featureLabel('smcp')).toBe('Small capitals');
    expect(featureLabel('ss12')).toBe('Stylistic set 12');
    expect(featureLabel('cv07')).toBe('Character variant 7');
    expect(featureLabel('xyzw')).toBe('xyzw');
  });
});
