import type { JSX } from '@solidjs/web';
import { dynamic } from '@solidjs/web';

import { shapeElement, type MarkPart } from './mark';

/** Props for {@link MarkPartShape}. */
export interface MarkPartShapeProps {
  /** The part to draw. */
  part: MarkPart;
  /** Extra classes, e.g. the loader's animation class. */
  class?: string;
  /** Inline style, e.g. the loader's animation delay. */
  style?: JSX.CSSProperties;
}

/**
 * Draws one part of the Fontarium mark as an SVG element with `data-part`.
 * Shared by {@link BrandMark} and the loader so both stay on one geometry.
 *
 * @param props - See {@link MarkPartShapeProps}.
 */
export function MarkPartShape(props: MarkPartShapeProps) {
  const element = () => shapeElement(props.part.shape);
  const Shape = dynamic(() => element().tag);
  return (
    <Shape
      {...element().attrs}
      data-part={props.part.name}
      class={props.class}
      style={props.style}
    />
  );
}
