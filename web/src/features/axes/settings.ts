import type { Axis, FontInfo, NamedInstance } from '../../platform/font-meta/parser';

/** How the user has set one font: axis positions and feature overrides. */
export interface TypeSettings {
  /** Axis tag to user-unit value. */
  axes: Record<string, number>;
  /** Feature tag to on/off, only for features the user changed. */
  features: Record<string, boolean>;
}

/**
 * Settings with every axis at its default and no feature overrides.
 *
 * @param info - Font metadata.
 * @returns The defaults.
 */
export function defaultSettings(info: FontInfo): TypeSettings {
  return {
    axes: Object.fromEntries(info.axes.map((axis) => [axis.tag, axis.default])),
    features: {},
  };
}

/**
 * The `font-variation-settings` value. Stays `normal` while every axis is at
 * its default, so CSS `font-weight` can still set the heading/body hierarchy.
 *
 * @param info - Font metadata.
 * @param settings - Current settings.
 * @returns E.g. `'wght' 650, 'slnt' 0`, or `normal`.
 */
export function variationSettings(info: FontInfo, settings: TypeSettings): string {
  const moved = info.axes.some(
    (axis) => (settings.axes[axis.tag] ?? axis.default) !== axis.default,
  );
  if (!moved) return 'normal';
  return info.axes
    .map((axis) => `'${axis.tag}' ${String(settings.axes[axis.tag] ?? axis.default)}`)
    .join(', ');
}

/**
 * The `font-feature-settings` value for the user's overrides.
 *
 * @param settings - Current settings.
 * @returns E.g. `'ss01' 1, 'liga' 0`, or `normal`.
 */
export function featureSettings(settings: TypeSettings): string {
  const entries = Object.entries(settings.features);
  if (entries.length === 0) return 'normal';
  return entries.map(([tag, on]) => `'${tag}' ${on ? '1' : '0'}`).join(', ');
}

/**
 * Moves the axes to a named instance's coordinates.
 *
 * @param settings - Current settings.
 * @param instance - The instance.
 * @returns New settings; features are kept.
 */
export function applyInstance(settings: TypeSettings, instance: NamedInstance): TypeSettings {
  return { ...settings, axes: { ...settings.axes, ...instance.coordinates } };
}

/**
 * The named instance whose coordinates the axes match exactly, if any.
 *
 * @param info - Font metadata.
 * @param settings - Current settings.
 * @returns The instance or `undefined`.
 */
export function matchingInstance(
  info: FontInfo,
  settings: TypeSettings,
): NamedInstance | undefined {
  return info.instances.find((instance) =>
    info.axes.every(
      (axis) =>
        (instance.coordinates[axis.tag] ?? axis.default) ===
        (settings.axes[axis.tag] ?? axis.default),
    ),
  );
}

/**
 * Slider step for an axis: whole units for wide ranges, tenths for narrow
 * ones such as slant.
 *
 * @param axis - The axis.
 * @returns The step.
 */
export function axisStep(axis: Axis): number {
  return axis.max - axis.min > 20 ? 1 : 0.1;
}

/**
 * Clamps a value to an axis range.
 *
 * @param axis - The axis.
 * @param value - Requested value.
 * @returns The value inside `[min, max]`.
 */
export function clampToAxis(axis: Axis, value: number): number {
  return Math.min(axis.max, Math.max(axis.min, value));
}

/** Features the shaper applies by itself; toggling them is not useful. */
const SHAPER_FEATURES = new Set([
  'aalt',
  'abvf',
  'abvm',
  'abvs',
  'akhn',
  'blwf',
  'blwm',
  'blws',
  'ccmp',
  'cfar',
  'cjct',
  'curs',
  'dist',
  'fina',
  'half',
  'haln',
  'init',
  'isol',
  'ljmo',
  'locl',
  'mark',
  'medi',
  'mkmk',
  'nukt',
  'pref',
  'pres',
  'pstf',
  'psts',
  'rclt',
  'rkrf',
  'rlig',
  'rphf',
  'rvrn',
  'tjmo',
  'vatu',
  'vjmo',
]);

/** Features browsers turn on by default in horizontal text. */
const ON_BY_DEFAULT = new Set(['calt', 'clig', 'kern', 'liga']);

/** Readable names for common feature tags. */
const FEATURE_NAMES: Record<string, string> = {
  c2sc: 'Capitals to small capitals',
  calt: 'Contextual alternates',
  case: 'Case-sensitive forms',
  clig: 'Contextual ligatures',
  dlig: 'Discretionary ligatures',
  dnom: 'Denominators',
  frac: 'Fractions',
  hist: 'Historical forms',
  kern: 'Kerning',
  liga: 'Standard ligatures',
  lnum: 'Lining figures',
  numr: 'Numerators',
  onum: 'Oldstyle figures',
  ordn: 'Ordinals',
  pcap: 'Petite capitals',
  pnum: 'Proportional figures',
  salt: 'Stylistic alternates',
  sinf: 'Scientific inferiors',
  smcp: 'Small capitals',
  subs: 'Subscript',
  sups: 'Superscript',
  swsh: 'Swash',
  titl: 'Titling',
  tnum: 'Tabular figures',
  unic: 'Unicase',
  zero: 'Slashed zero',
};

/**
 * A readable name for a feature tag.
 *
 * @param tag - Four-letter OpenType feature tag.
 * @returns E.g. `Small capitals`, `Stylistic set 3`, or the tag itself.
 */
export function featureLabel(tag: string): string {
  const numbered = /^(ss|cv)(\d\d)$/.exec(tag);
  if (numbered) {
    const [, kind, number] = numbered;
    return `${kind === 'ss' ? 'Stylistic set' : 'Character variant'} ${String(Number(number))}`;
  }
  return FEATURE_NAMES[tag] ?? tag;
}

/** A feature the user can switch, with its readable name and default state. */
export interface UserFeature {
  /** OpenType tag. */
  tag: string;
  /** Readable name. */
  label: string;
  /** Whether browsers apply it without being asked. */
  onByDefault: boolean;
}

/**
 * The font's features that make sense to toggle, in tag order.
 *
 * @param info - Font metadata.
 * @returns Toggleable features.
 */
export function userFeatures(info: FontInfo): UserFeature[] {
  return info.features
    .filter((tag) => !SHAPER_FEATURES.has(tag))
    .map((tag) => ({ tag, label: featureLabel(tag), onByDefault: ON_BY_DEFAULT.has(tag) }));
}
