import { createRoot, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { createMemoryWorkspaceStore } from '../../platform/workspace-store';
import { fontInfo } from '../library/test-fonts';
import { TYPE_SETTINGS_KEY, createTypeSettings } from './type-settings';

const info = fontInfo({
  isVariable: true,
  axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, hidden: false }],
  instances: [{ name: 'Bold', coordinates: { wght: 700 } }],
});

function setup(store = createMemoryWorkspaceStore<{ id: string }>()) {
  const { settings, dispose } = createRoot((dispose) => ({
    settings: createTypeSettings(store),
    dispose,
  }));
  return { settings, store, dispose };
}

describe('createTypeSettings', () => {
  test('gives each font its defaults until changed', () => {
    const { settings, dispose } = setup();
    expect(settings.of('a', info)).toEqual({ axes: { wght: 400 }, features: {} });
    dispose();
  });

  test('moves an axis, clamped to its range, for one font only', async () => {
    const { settings, dispose } = setup();
    await settings.loaded;
    settings.setAxis('a', info, 'wght', 1200);
    flush();
    expect(settings.of('a', info).axes.wght).toBe(900);
    expect(settings.of('b', info).axes.wght).toBe(400);
    dispose();
  });

  test('applies a named instance', async () => {
    const { settings, dispose } = setup();
    await settings.loaded;
    settings.applyInstance('a', info, info.instances[0]!);
    flush();
    expect(settings.of('a', info).axes.wght).toBe(700);
    dispose();
  });

  test('toggles a feature against its default state', async () => {
    const { settings, dispose } = setup();
    await settings.loaded;
    settings.setFeature('a', info, 'ss01', true);
    settings.setFeature('a', info, 'liga', false);
    flush();
    expect(settings.of('a', info).features).toEqual({ ss01: true, liga: false });
    dispose();
  });

  test('resets a font', async () => {
    const { settings, dispose } = setup();
    await settings.loaded;
    settings.setAxis('a', info, 'wght', 700);
    settings.reset('a');
    flush();
    expect(settings.of('a', info)).toEqual({ axes: { wght: 400 }, features: {} });
    dispose();
  });

  test('saves changes and loads them back', async () => {
    const first = setup();
    await first.settings.loaded;
    first.settings.setAxis('a', info, 'wght', 650);
    await first.settings.settled();
    expect(await first.store.getSetting(TYPE_SETTINGS_KEY)).toEqual({
      a: { axes: { wght: 650 }, features: {} },
    });
    first.dispose();

    const second = setup(first.store);
    await second.settings.loaded;
    flush();
    expect(second.settings.of('a', info).axes.wght).toBe(650);
    second.dispose();
  });
});
