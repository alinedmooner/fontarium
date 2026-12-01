import type { IconNode } from 'lucide';
import type { Element } from 'solid-js';
import { Show } from 'solid-js';

import { cx } from './cx';
import { Icon } from './Icon';
import { Loader } from './Loader';

/** Visual weight of a button. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link';

/** Height of a button: 32, 40 or 48 px. */
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Props for {@link Button}. */
export interface ButtonProps {
  /** Defaults to `primary`. Use one primary action per view. */
  variant?: ButtonVariant;
  /** Defaults to `md` (40px). */
  size?: ButtonSize;
  /** Optional Lucide icon. */
  icon?: IconNode;
  /** Icon side. Defaults to `left`; arrows go on the right. */
  iconPosition?: 'left' | 'right';
  /** Shows the loader, sets `aria-busy` and blocks presses. */
  loading?: boolean;
  /** Disables the button. A disabled link renders as a button. */
  disabled?: boolean;
  /** Stretches to the container width. */
  fullWidth?: boolean;
  /** Renders an `<a>` instead of a `<button>`. */
  href?: string;
  /** Native button type. Defaults to `button`. */
  type?: 'button' | 'submit' | 'reset';
  /** Press handler. */
  onClick?: (event: MouseEvent) => void;
  /** Extra classes. */
  class?: string;
  /** The label. */
  children?: Element;
}

/**
 * Primary action component, mapped onto the design system's `.al-btn` classes.
 *
 * @param props - See {@link ButtonProps}.
 * @example
 * <Button variant="secondary" icon={Plus}>Add fonts</Button>
 */
export function Button(props: ButtonProps) {
  const size = () => props.size ?? 'md';
  const iconSize = () => (size() === 'lg' ? 18 : 16);
  const classes = () =>
    cx(
      'al-btn',
      `al-btn--${props.variant ?? 'primary'}`,
      size() !== 'md' && `al-btn--${size()}`,
      props.fullWidth && 'al-btn--full',
      props.loading && 'al-btn--loading',
      props.class,
    );
  const content = () => (
    <>
      <Show
        when={props.loading}
        fallback={
          <Show when={props.icon && props.iconPosition !== 'right' && props.icon}>
            {(icon) => <Icon icon={icon()} size={iconSize()} class="al-icon--lead" />}
          </Show>
        }
      >
        <Loader size={16} />
      </Show>
      <span class="al-btn__label">{props.children}</span>
      <Show when={!props.loading && props.iconPosition === 'right' && props.icon}>
        {(icon) => <Icon icon={icon()} size={iconSize()} class="al-icon--trail" />}
      </Show>
    </>
  );

  return (
    <Show
      when={props.href && !props.disabled}
      fallback={
        <button
          class={classes()}
          type={props.type ?? 'button'}
          disabled={props.disabled || props.loading}
          aria-busy={props.loading ? 'true' : undefined}
          onClick={(event) => props.onClick?.(event)}
        >
          {content()}
        </button>
      }
    >
      <a
        class={classes()}
        href={props.href}
        aria-busy={props.loading ? 'true' : undefined}
        onClick={(event) => props.onClick?.(event)}
      >
        {content()}
      </a>
    </Show>
  );
}

/** Props for {@link IconButton}. */
export interface IconButtonProps {
  /** The Lucide icon to show. */
  icon: IconNode;
  /** Required accessible name, also shown as the native tooltip. */
  label: string;
  /** Defaults to `ghost`. */
  variant?: ButtonVariant;
  /** Defaults to `md`. */
  size?: ButtonSize;
  /** Disables the button. */
  disabled?: boolean;
  /** Press handler. */
  onClick?: (event: MouseEvent) => void;
  /** Extra classes. */
  class?: string;
}

/**
 * Square, icon-only button. The `label` becomes its accessible name.
 *
 * @param props - See {@link IconButtonProps}.
 */
export function IconButton(props: IconButtonProps) {
  const size = () => props.size ?? 'md';
  return (
    <button
      type="button"
      class={cx(
        'al-btn',
        'al-btn--icon',
        `al-btn--${props.variant ?? 'ghost'}`,
        size() !== 'md' && `al-btn--${size()}`,
        props.class,
      )}
      aria-label={props.label}
      title={props.label}
      disabled={props.disabled}
      onClick={(event) => props.onClick?.(event)}
    >
      <Icon icon={props.icon} size={size() === 'sm' ? 16 : size() === 'lg' ? 20 : 18} />
    </button>
  );
}
