import { describe, expect, test } from 'vitest';

import { SCENARIOS, scenarioById } from './registry';

describe('scenario registry', () => {
  test('lists the five layouts in order with unique ids', () => {
    expect(SCENARIOS.map((scenario) => scenario.id)).toEqual([
      'hero',
      'headings',
      'body',
      'cards',
      'carousel',
    ]);
    expect(new Set(SCENARIOS.map((scenario) => scenario.label)).size).toBe(5);
  });

  test('every scenario describes itself in one sentence', () => {
    for (const scenario of SCENARIOS) expect(scenario.description).toMatch(/\.$/);
  });

  test('finds a scenario by id and falls back to the first', () => {
    expect(scenarioById('cards').id).toBe('cards');
    expect(scenarioById('unknown').id).toBe('hero');
    expect(scenarioById(undefined).id).toBe('hero');
  });
});
