import type { Element } from 'solid-js';
import { Show } from 'solid-js';

import { cx } from './cx';

/** Props for {@link SectionHeader}. */
export interface SectionHeaderProps {
  /** Mono index, such as `01`. */
  index?: string;
  /** Mono label next to the index, such as `Library`. */
  label?: string;
  /** Section title, rendered as an `h2`. */
  title?: string;
  /** One supporting sentence under the title. */
  description?: string;
  /** Element placed in the right-hand action column. */
  action?: Element;
  /** Vertical rhythm. Defaults to `md`. */
  size?: 'sm' | 'md' | 'lg';
  /** Adds the hairline rule above the section. */
  hairline?: boolean;
  /** Extra classes. */
  class?: string;
  /** Content under the description: lists, grids, previews. */
  children?: Element;
}

/**
 * The design system's structural signature: a hairline, a mono index and a
 * title that open every section.
 *
 * @param props - See {@link SectionHeaderProps}.
 */
export function SectionHeader(props: SectionHeaderProps) {
  return (
    <section
      class={cx(
        'al-section',
        props.size && props.size !== 'md' && `al-section--${props.size}`,
        props.hairline && 'al-section--hairline',
        props.class,
      )}
    >
      <Show when={props.index || props.label}>
        <div class="al-section__index">
          <Show when={props.index}>{(index) => <b>{index()}</b>}</Show>
          <Show when={props.label}>
            {(label) => <span class="al-section__label">{label()}</span>}
          </Show>
        </div>
      </Show>
      <div class="al-section__main">
        <Show when={props.title}>{(title) => <h2 class="al-section__title">{title()}</h2>}</Show>
        <Show when={props.description}>
          {(description) => <p class="al-section__desc">{description()}</p>}
        </Show>
        {props.children}
      </div>
      <Show when={props.action}>
        <div class="al-section__action">{props.action}</div>
      </Show>
    </section>
  );
}
