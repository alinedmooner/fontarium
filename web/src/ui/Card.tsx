import { ArrowUpRight } from 'lucide';
import type { Element } from 'solid-js';
import { Show } from 'solid-js';
import { dynamic } from '@solidjs/web';

import { cx } from './cx';
import { Icon } from './Icon';

/** Props for {@link Card}. */
export interface CardProps {
  /** Makes the whole card a link. */
  href?: string;
  /** Makes the whole card a button. */
  onClick?: (event: MouseEvent) => void;
  /** Forces the interactive hover state without a link or handler. */
  interactive?: boolean;
  /** Inner padding. Defaults to `md` (24px). */
  padding?: 'none' | 'sm' | 'md' | 'lg';
  /** Removes the outer border and radius, for cards inside a grid. */
  flush?: boolean;
  /** Media block above the body. */
  media?: Element;
  /** Mono line above the title. */
  eyebrow?: string;
  /** Card title. */
  title?: string;
  /** One sentence under the title. */
  description?: string;
  /** Secondary line at the bottom of the body. */
  meta?: string;
  /** Footer row below the body. */
  footer?: Element;
  /** Shows the brand arrow in the head. */
  arrow?: boolean;
  /** Extra classes. */
  class?: string;
  /** Body content between the description and the meta line. */
  children?: Element;
}

/**
 * Hairline card. A link or button when given `href` or `onClick`; on hover an
 * interactive card turns its border ink instead of lifting.
 *
 * @param props - See {@link CardProps}.
 */
export function Card(props: CardProps) {
  const Root = dynamic(() => (props.href ? 'a' : props.onClick ? 'button' : 'div'));
  const interactive = () => props.interactive || !!props.href || !!props.onClick;
  const hasBody = () =>
    !!(props.eyebrow || props.title || props.description || props.meta || props.children);

  return (
    <Root
      class={cx(
        'al-card',
        interactive() && 'al-card--interactive',
        props.padding && props.padding !== 'md' && `al-card--pad-${props.padding}`,
        props.flush && 'al-card--flush',
        props.class,
      )}
      href={props.href}
      type={props.onClick && !props.href ? 'button' : undefined}
      onClick={props.onClick}
    >
      <Show when={props.media}>
        <div class="al-card__media">{props.media}</div>
      </Show>
      <Show when={hasBody()}>
        <div class="al-card__body">
          <Show when={props.eyebrow || props.arrow}>
            <div class="al-card__head">
              <Show when={props.eyebrow} fallback={<span />}>
                {(eyebrow) => <span class="al-card__eyebrow">{eyebrow()}</span>}
              </Show>
              <Show when={props.arrow}>
                <Icon icon={ArrowUpRight} size={18} class="al-card__arrow" />
              </Show>
            </div>
          </Show>
          <Show when={props.title}>{(title) => <div class="al-card__title">{title()}</div>}</Show>
          <Show when={props.description}>
            {(description) => <div class="al-card__desc">{description()}</div>}
          </Show>
          {props.children}
          <Show when={props.meta}>{(meta) => <div class="al-card__meta">{meta()}</div>}</Show>
        </div>
      </Show>
      <Show when={props.footer}>
        <div class="al-card__footer">{props.footer}</div>
      </Show>
    </Root>
  );
}
