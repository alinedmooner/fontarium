import { createStore } from 'solid-js';

import type { FontInfo, NamedInstance } from '../../platform/font-meta/parser';
import type { WorkspaceStore } from '../../platform/workspace-store';
import {
  applyInstance as withInstance,
  clampToAxis,
  defaultSettings,
  type TypeSettings,
} from './settings';

/** Settings key the per-font type settings are saved under. */
export const TYPE_SETTINGS_KEY = 'type-settings';

/** Per-font axis and feature settings, as a reactive primitive. */
export interface TypeSettingsState {
  /** Resolves once saved settings have been read. */
  loaded: Promise<void>;
  /** Resolves once pending saves have finished. */
  settled: () => Promise<void>;
  /** A font's settings: saved ones, or the defaults. */
  of: (fontId: string, info: FontInfo) => TypeSettings;
  /** Moves one axis, clamped to its range. */
  setAxis: (fontId: string, info: FontInfo, tag: string, value: number) => void;
  /** Moves every axis to a named instance. */
  applyInstance: (fontId: string, info: FontInfo, instance: NamedInstance) => void;
  /** Turns a feature on or off. */
  setFeature: (fontId: string, info: FontInfo, tag: string, on: boolean) => void;
  /** Forgets a font's settings. */
  reset: (fontId: string) => void;
}

/**
 * Remembers how each font is set (axes and features), saved in the workspace
 * so a font looks the same after a reload. Call the setters from event
 * handlers.
 *
 * A plain mirror of the store is kept in step: Solid 2 store reads lag writes
 * until the next flush, and successive setters must build on each other.
 *
 * @param store - Where to save. Without one the settings live in memory.
 * @returns The state.
 */
export function createTypeSettings(
  store?: Pick<WorkspaceStore<{ id: string }>, 'getSetting' | 'setSetting'>,
): TypeSettingsState {
  const [state, setState] = createStore<Record<string, TypeSettings>>({});
  let mirror: Record<string, TypeSettings> = {};
  let pending: Promise<unknown> = Promise.resolve();

  /**
   * Replaces the whole map, in the store and on disk.
   *
   * @param next - The new map.
   */
  const commit = (next: Record<string, TypeSettings>) => {
    mirror = next;
    setState(() => structuredClone(next));
    pending = pending
      .then(() => store?.setSetting(TYPE_SETTINGS_KEY, structuredClone(next)))
      .catch(() => undefined);
  };

  const loaded = (async () => {
    // Leave the creating scope before writing.
    await Promise.resolve();
    const saved = await store
      ?.getSetting<Record<string, TypeSettings>>(TYPE_SETTINGS_KEY)
      .catch(() => undefined);
    if (saved) {
      mirror = saved;
      setState(() => structuredClone(saved));
    }
  })();

  /**
   * Merges a font's saved settings over its defaults.
   *
   * @param saved - Saved settings, if any.
   * @param info - Font metadata.
   * @returns Complete settings.
   */
  const complete = (saved: TypeSettings | undefined, info: FontInfo): TypeSettings => {
    const defaults = defaultSettings(info);
    if (!saved) return defaults;
    return { axes: { ...defaults.axes, ...saved.axes }, features: { ...saved.features } };
  };

  /**
   * Stores one font's settings.
   *
   * @param fontId - The font.
   * @param next - Its new settings.
   */
  const write = (fontId: string, next: TypeSettings) => {
    commit({ ...mirror, [fontId]: next });
  };

  return {
    loaded,
    settled: async () => {
      await pending;
    },
    of: (fontId, info) => complete(state[fontId], info),
    setAxis(fontId, info, tag, value) {
      const axis = info.axes.find((candidate) => candidate.tag === tag);
      if (!axis) return;
      const current = complete(mirror[fontId], info);
      write(fontId, { ...current, axes: { ...current.axes, [tag]: clampToAxis(axis, value) } });
    },
    applyInstance(fontId, info, instance) {
      write(fontId, withInstance(complete(mirror[fontId], info), instance));
    },
    setFeature(fontId, info, tag, on) {
      const current = complete(mirror[fontId], info);
      write(fontId, { ...current, features: { ...current.features, [tag]: on } });
    },
    reset(fontId) {
      commit(Object.fromEntries(Object.entries(mirror).filter(([id]) => id !== fontId)));
    },
  };
}
