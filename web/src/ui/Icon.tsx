import type { IconNode } from 'lucide';
import { dynamic } from '@solidjs/web';
import { For } from 'solid-js';

import { cx } from './cx';

/** Props for {@link Icon}. */
export interface IconProps {
  /** A Lucide icon node, imported by name from `lucide` (tree-shaken). */
  icon: IconNode;
  /** Size in CSS pixels: 12, 16, 20, 24 or 32 in the design system. Defaults to 16. */
  size?: number;
  /** Stroke width; the design system uses 1.5. */
  strokeWidth?: number;
  /** Accessible name. Without it the icon is decorative and hidden. */
  title?: string;
  /** Extra classes, such as `al-icon--lead` or `al-icon--trail`. */
  class?: string;
}

/**
 * Lucide line icon drawn in `currentColor` with the design system's 1.5px stroke.
 *
 * Icons are bundled as data (no CDN, no icon font) and rendered as inline SVG.
 *
 * @param props - See {@link IconProps}.
 * @example
 * import { ArrowUpRight } from 'lucide';
 * <Icon icon={ArrowUpRight} class="al-icon--trail" />
 */
export function Icon(props: IconProps) {
  return (
    <svg
      class={cx('al-icon', props.class)}
      width={props.size ?? 16}
      height={props.size ?? 16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width={props.strokeWidth ?? 1.5}
      stroke-linecap="round"
      stroke-linejoin="round"
      role={props.title ? 'img' : undefined}
      aria-label={props.title}
      aria-hidden={props.title ? undefined : 'true'}
    >
      <For each={props.icon}>
        {([tag, attrs]) => {
          const Shape = dynamic(() => tag);
          return <Shape {...attrs} />;
        }}
      </For>
    </svg>
  );
}
