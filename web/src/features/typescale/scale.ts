/** A modular scale ratio, named after its musical interval. */
export interface Ratio {
  /** Stable id for URLs. */
  id: string;
  /** Readable name. */
  name: string;
  /** Multiplier between steps. */
  value: number;
}

/** The ratio used when none is chosen: a major third, 1.25. */
export const DEFAULT_RATIO: Ratio = { id: 'major-third', name: 'Major third', value: 1.25 };

/** The classic ratios, smallest first. */
export const RATIOS: readonly Ratio[] = [
  { id: 'minor-second', name: 'Minor second', value: 1.067 },
  { id: 'major-second', name: 'Major second', value: 1.125 },
  { id: 'minor-third', name: 'Minor third', value: 1.2 },
  DEFAULT_RATIO,
  { id: 'perfect-fourth', name: 'Perfect fourth', value: 1.333 },
  { id: 'augmented-fourth', name: 'Augmented fourth', value: 1.414 },
  { id: 'perfect-fifth', name: 'Perfect fifth', value: 1.5 },
  { id: 'golden-ratio', name: 'Golden ratio', value: 1.618 },
];

/**
 * Looks a ratio up by id.
 *
 * @param id - Ratio id.
 * @returns The ratio, if known.
 */
export function ratioById(id: string | undefined): Ratio | undefined {
  return RATIOS.find((ratio) => ratio.id === id);
}

/** One step of a scale. */
export interface ScaleStep {
  /** Step number; 0 is the base size. */
  step: number;
  /** Size in pixels, two decimals. */
  px: number;
  /** Size in rems of 16 px, three decimals. */
  rem: number;
}

/** What a scale is built from. */
export interface ScaleOptions {
  /** Base size in pixels (step 0). */
  base: number;
  /** Multiplier between steps. */
  ratio: number;
  /** First step, usually negative. */
  from: number;
  /** Last step. */
  to: number;
}

/**
 * Rounds to a number of decimals.
 *
 * @param value - Number to round.
 * @param decimals - Decimals to keep.
 * @returns The rounded number.
 */
function round(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * A modular type scale: each step is the previous one times the ratio.
 *
 * @param options - Base, ratio and step range.
 * @returns Steps, smallest first.
 * @example
 * typeScale({ base: 16, ratio: 1.25, from: 0, to: 2 }); // 16, 20, 25 px
 */
export function typeScale(options: ScaleOptions): ScaleStep[] {
  const steps: ScaleStep[] = [];
  for (let step = options.from; step <= options.to; step += 1) {
    const px = options.base * options.ratio ** step;
    steps.push({ step, px: round(px, 2), rem: round(px / 16, 3) });
  }
  return steps;
}

/**
 * The scale as CSS custom properties, largest step first:
 * `--step-1`, `--step-0`, `--step--1`.
 *
 * @param steps - The scale.
 * @returns The CSS.
 */
export function scaleCss(steps: readonly ScaleStep[]): string {
  const lines = [...steps]
    .reverse()
    .map((step) => `  --step-${String(step.step)}: ${String(step.rem)}rem;`);
  return [':root {', ...lines, '}', ''].join('\n');
}
