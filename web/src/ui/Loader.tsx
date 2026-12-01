import { For } from 'solid-js';

import { MARK_PARTS, MARK_VIEWBOX } from '../brand/mark';
import { MarkPartShape } from '../brand/MarkPart';
import { cx } from './cx';

/** Props for {@link Loader}. */
export interface LoaderProps {
  /** Size in CSS pixels. Defaults to 16. */
  size?: number;
  /** Accessible name announced to screen readers. Defaults to "Loading". */
  label?: string;
  /** Extra classes. */
  class?: string;
}

/** Delay between parts, in seconds: the sequence runs left to right. */
const STEP_SECONDS = 0.15;

/**
 * The only loading indicator: the Fontarium mark, animated. Its three parts
 * light in sequence using the design system's loader animation
 * (`.al-loader__dot`); with reduced motion the stylesheet turns the sequence
 * into a slow pulse.
 *
 * @param props - See {@link LoaderProps}.
 */
export function Loader(props: LoaderProps) {
  return (
    <svg
      class={cx('al-loader', props.class)}
      role="status"
      aria-label={props.label ?? 'Loading'}
      width={props.size ?? 16}
      height={props.size ?? 16}
      viewBox={MARK_VIEWBOX}
      fill="currentColor"
    >
      <For each={MARK_PARTS}>
        {(part, index) => (
          <MarkPartShape
            part={part}
            class="al-loader__dot"
            style={{ 'animation-delay': `${String(index() * STEP_SECONDS)}s` }}
          />
        )}
      </For>
    </svg>
  );
}
