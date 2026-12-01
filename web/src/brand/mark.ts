/**
 * The Fontarium mark, defined once as data.
 *
 * A geometric lowercase f on the design system's 4×4 frame: a stem with a
 * quarter-round hook, the left arm of a crossbar, and a dot where the right arm
 * would be. The dot echoes the system's middle-dot separator. Every brand asset
 * (the component, the loader and the favicons) is drawn from these parts, so
 * changing the mark here changes it everywhere.
 */

/** Names of the three parts, in loader order (left to right). */
export type MarkPartName = 'bar' | 'stem' | 'dot';

/** Geometry of one part, in frame units (the frame is 4×4). */
export type MarkShape =
  | { kind: 'path'; d: string }
  | { kind: 'rect'; x: number; y: number; width: number; height: number }
  | { kind: 'circle'; cx: number; cy: number; r: number };

/** One part of the mark. */
export interface MarkPart {
  /** Stable name, exposed as `data-part`. */
  name: MarkPartName;
  /** Geometry in frame units. */
  shape: MarkShape;
}

/** The frame: 4×4 units, with half a unit of clear space on every side. */
export const MARK_VIEWBOX = '0 0 4 4';

/** Stroke weight of the letter in frame units; the dot's diameter matches it. */
const WEIGHT = 0.75;

/** The parts of the mark, ordered left to right. */
export const MARK_PARTS: readonly MarkPart[] = [
  { name: 'bar', shape: { kind: 'rect', x: 0.625, y: 1.75, width: 1.5, height: WEIGHT } },
  {
    name: 'stem',
    shape: {
      kind: 'path',
      d: 'M1.375 3.5V1.75A1.25 1.25 0 0 1 2.625 .5h.75v.75h-.75a.5.5 0 0 0-.5.5V3.5Z',
    },
  },
  { name: 'dot', shape: { kind: 'circle', cx: 2.875, cy: 2.125, r: WEIGHT / 2 } },
];

/** Options for {@link markSvg}. */
export interface MarkSvgOptions {
  /** Width and height in pixels. */
  size: number;
  /** Fill of the mark. */
  fill: string;
  /** Fill used when the operating system is in dark mode. */
  darkFill?: string;
  /** Solid square behind the mark, for app icons. */
  background?: string;
}

/** An SVG element name and its geometry attributes. */
export interface ShapeElement {
  /** SVG tag. */
  tag: MarkShape['kind'];
  /** Geometry attributes, in frame units. */
  attrs: Readonly<Record<string, string | number>>;
}

/**
 * Turns a shape into an SVG tag and attributes, the single place that knows
 * how each shape kind maps to SVG.
 *
 * @param shape - The shape.
 * @returns The element to draw.
 */
export function shapeElement(shape: MarkShape): ShapeElement {
  const { kind, ...attrs } = shape;
  return { tag: kind, attrs };
}

/**
 * Serialises one part as SVG markup.
 *
 * @param part - The part to draw.
 * @returns The element markup.
 */
function partMarkup(part: MarkPart): string {
  const { tag, attrs } = shapeElement(part.shape);
  const attributes = Object.entries(attrs)
    .map(([name, value]) => ` ${name}="${String(value)}"`)
    .join('');
  return `<${tag} data-part="${part.name}"${attributes}/>`;
}

/**
 * Builds a standalone SVG document of the mark, for favicons and app icons
 * where CSS custom properties are not available.
 *
 * @param options - Size, fills and optional tile.
 * @returns SVG markup.
 * @example
 * markSvg({ size: 32, fill: '#000000', darkFill: '#FFFFFF' });
 */
export function markSvg(options: MarkSvgOptions): string {
  const size = String(options.size);
  const style = options.darkFill
    ? `<style>@media (prefers-color-scheme: dark){g{fill:${options.darkFill}}}</style>`
    : '';
  const tile = options.background
    ? `<rect width="4" height="4" fill="${options.background}"/>`
    : '';
  const parts = MARK_PARTS.map(partMarkup).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${MARK_VIEWBOX}">${style}${tile}<g fill="${options.fill}">${parts}</g></svg>`;
}
