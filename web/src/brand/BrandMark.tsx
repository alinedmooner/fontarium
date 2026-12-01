import { For } from 'solid-js';

import { cx } from '../ui/cx';
import { MARK_PARTS, MARK_VIEWBOX } from './mark';
import { MarkPartShape } from './MarkPart';

/** Props for {@link BrandMark}. */
export interface BrandMarkProps {
  /** Frame size in CSS pixels. Defaults to 24. */
  size?: number;
  /** Extra classes. */
  class?: string;
}

/**
 * The Fontarium mark as inline SVG in `currentColor`, so it follows the theme.
 * Decorative: the surrounding link or heading carries the accessible name.
 *
 * @param props - See {@link BrandMarkProps}.
 */
export function BrandMark(props: BrandMarkProps) {
  return (
    <svg
      class={cx('fx-mark', props.class)}
      width={props.size ?? 24}
      height={props.size ?? 24}
      viewBox={MARK_VIEWBOX}
      fill="currentColor"
      aria-hidden="true"
    >
      <For each={MARK_PARTS}>{(part) => <MarkPartShape part={part} />}</For>
    </svg>
  );
}

/** Props for {@link Wordmark}. */
export interface WordmarkProps {
  /** Mark size in CSS pixels. Defaults to 24. */
  size?: number;
  /** Extra classes. */
  class?: string;
}

/**
 * Mark and lowercase name, the product's lockup. The name is live type
 * (Onest), so it follows the theme and scales with the mark.
 *
 * @param props - See {@link WordmarkProps}.
 */
export function Wordmark(props: WordmarkProps) {
  return (
    <span class={cx('fx-wordmark', props.class)}>
      <BrandMark size={props.size ?? 24} />
      <span class="fx-wordmark__name">fontarium</span>
    </span>
  );
}
