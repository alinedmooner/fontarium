import type { Element } from 'solid-js';
import { Show } from 'solid-js';

import { cx } from './cx';

/** Semantic tone of a badge. Colour is never the only signal: badges carry text. */
export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

/** Props for {@link Badge}. */
export interface BadgeProps {
  /** Defaults to `neutral`. */
  tone?: BadgeTone;
  /** Defaults to `soft`. */
  fill?: 'soft' | 'solid' | 'outline';
  /** Compact height. */
  small?: boolean;
  /** Sets the label in JetBrains Mono, for versions and data. */
  mono?: boolean;
  /** Leading status dot. */
  dot?: boolean;
  /** Extra classes. */
  class?: string;
  /** The label. */
  children?: Element;
}

/**
 * Pill-shaped status label. Long labels truncate inside `__label`.
 *
 * @param props - See {@link BadgeProps}.
 */
export function Badge(props: BadgeProps) {
  return (
    <span
      class={cx(
        'al-badge',
        `al-badge--${props.tone ?? 'neutral'}`,
        `al-badge--${props.fill ?? 'soft'}`,
        props.small && 'al-badge--sm',
        props.mono && 'al-badge--mono',
        props.class,
      )}
    >
      <Show when={props.dot}>
        <span class="al-badge__dot" />
      </Show>
      <span class="al-badge__label">{props.children}</span>
    </span>
  );
}

/** Props for {@link Tag}. */
export interface TagProps {
  /** Pressed state. Only used when `onSelectedChange` is given. */
  selected?: boolean;
  /** Turns the tag into a toggle button; receives the next state. */
  onSelectedChange?: (selected: boolean) => void;
  /** Compact height. */
  small?: boolean;
  /** Extra classes. */
  class?: string;
  /** The label. */
  children?: Element;
}

/**
 * Pill tag for keywords such as OpenType features. Static by default; with
 * `onSelectedChange` it becomes a toggle button with `aria-pressed`.
 *
 * @param props - See {@link TagProps}.
 */
export function Tag(props: TagProps) {
  const classes = (clickable: boolean) =>
    cx(
      'al-tag',
      clickable && 'al-tag--clickable',
      clickable && props.selected && 'al-tag--selected',
      props.small && 'al-tag--sm',
      props.class,
    );
  return (
    <Show
      when={props.onSelectedChange}
      fallback={
        <span class={classes(false)}>
          <span class="al-tag__label">{props.children}</span>
        </span>
      }
    >
      {(onChange) => (
        <button
          type="button"
          class={classes(true)}
          aria-pressed={props.selected ? 'true' : 'false'}
          onClick={() => {
            onChange()(!props.selected);
          }}
        >
          {props.children}
        </button>
      )}
    </Show>
  );
}
