import type { FontInfo } from '../../platform/font-meta/parser';
import { fontStack } from '../scenarios/font-style';

/** A font as it is exported: its metadata, its role and its settings. */
export interface ExportedFont {
  /** Role name, used for the custom property and the class: `heading`. */
  role: string;
  /** Font metadata. */
  info: FontInfo;
  /** `font-variation-settings` value; omitted when `normal`. */
  variation?: string;
  /** `font-feature-settings` value; omitted when `normal`. */
  features?: string;
}

/** Weight words in style names, compound words first so they win. */
const WEIGHTS: readonly (readonly [string, number])[] = [
  ['extralight', 200],
  ['ultralight', 200],
  ['semibold', 600],
  ['demibold', 600],
  ['extrabold', 800],
  ['ultrabold', 800],
  ['hairline', 100],
  ['thin', 100],
  ['light', 300],
  ['medium', 500],
  ['bold', 700],
  ['black', 900],
  ['heavy', 900],
];

/**
 * The weight a static font's style name implies; 400 when it names none.
 *
 * @param style - Style name, such as `SemiBold Italic`.
 * @returns A CSS weight.
 */
function weightOf(style: string): number {
  const compact = style.toLowerCase().replace(/[\s_-]/g, '');
  return WEIGHTS.find(([word]) => compact.includes(word))?.[1] ?? 400;
}

/**
 * A CSS string literal.
 *
 * @param value - Text to quote.
 * @returns The quoted text.
 */
function quote(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/**
 * Keeps letters, digits and dashes, as the server does for downloads.
 *
 * @param value - A family or style name.
 * @returns The cleaned name.
 */
function clean(value: string): string {
  return value
    .split(/\s+/)
    .join('')
    .replace(/[^A-Za-z0-9-]/g, '');
}

/**
 * The file name Fontarium downloads a font's WOFF2 under.
 *
 * @param info - Font metadata.
 * @returns `Family-Style.woff2`.
 */
export function fontFileName(info: FontInfo): string {
  return `${clean(info.family)}-${clean(info.style)}.woff2`;
}

/**
 * An `@font-face` rule for a font's WOFF2 in `./fonts/`. Variable fonts get
 * their weight and width ranges; static fonts a weight from the style name.
 *
 * @param info - Font metadata.
 * @returns The rule.
 */
export function fontFaceRule(info: FontInfo): string {
  const axis = (tag: string) => info.axes.find((candidate) => candidate.tag === tag);
  const weight = axis('wght');
  const width = axis('wdth');
  const lines = [
    `font-family: ${quote(info.family)};`,
    `src: url("./fonts/${fontFileName(info)}") format("woff2");`,
    weight
      ? `font-weight: ${String(weight.min)} ${String(weight.max)};`
      : `font-weight: ${String(weightOf(info.style))};`,
  ];
  if (width) lines.push(`font-stretch: ${String(width.min)}% ${String(width.max)}%;`);
  lines.push(`font-style: ${/italic|oblique/i.test(info.style) ? 'italic' : 'normal'};`);
  lines.push('font-display: swap;');
  return ['@font-face {', ...lines.map((line) => `  ${line}`), '}'].join('\n');
}

/**
 * Whether a settings value changes anything.
 *
 * @param value - A `font-*-settings` value.
 * @returns True unless empty or `normal`.
 */
function isSet(value: string | undefined): value is string {
  return value !== undefined && value !== '' && value !== 'normal';
}

/**
 * A stylesheet ready to paste: one `@font-face` per font, a custom property
 * per role and a class per role with its axis and feature settings.
 *
 * @param fonts - Fonts by role, in order.
 * @returns The CSS.
 */
export function exportCss(fonts: readonly ExportedFont[]): string {
  const faces = new Map<string, string>();
  for (const font of fonts) {
    faces.set(`${font.info.family}\u0000${font.info.style}`, fontFaceRule(font.info));
  }
  const root = [
    ':root {',
    ...fonts.map((font) => `  --font-${font.role}: ${fontStack(font.info.family)};`),
    '}',
  ].join('\n');
  const classes = fonts.map((font) =>
    [
      `.${font.role} {`,
      `  font-family: var(--font-${font.role});`,
      ...(isSet(font.variation) ? [`  font-variation-settings: ${font.variation};`] : []),
      ...(isSet(font.features) ? [`  font-feature-settings: ${font.features};`] : []),
      '}',
    ].join('\n'),
  );
  return [...faces.values(), root, ...classes].join('\n\n') + '\n';
}
