import { For } from 'solid-js';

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

/** Delay between dots: the sequence runs bottom-left to top-right. */
const DOTS = [
  { cx: 1, cy: 3, delay: '0s' },
  { cx: 2, cy: 2, delay: '.15s' },
  { cx: 3, cy: 1, delay: '.3s' },
] as const;

/**
 * The only loading indicator in the design system: the mark, animated.
 *
 * Its three dots light in sequence along the diagonal; with reduced motion the
 * stylesheet turns the sequence into a slow pulse.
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
      viewBox="0 0 4 4"
    >
      <For each={DOTS}>
        {(dot) => (
          <circle
            class="al-loader__dot"
            cx={dot.cx}
            cy={dot.cy}
            r=".5"
            fill="currentColor"
            style={{ 'animation-delay': dot.delay }}
          />
        )}
      </For>
    </svg>
  );
}
