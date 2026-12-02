import { For } from 'solid-js';

import type { ScenarioProps } from './registry';

/** The design system's heading scale, in pixels. */
const LEVELS = [64, 48, 36, 28, 22, 18] as const;

/**
 * Headings scenario: the headline at each level of the type scale. Rendered
 * as styled text, not real headings, so the page outline stays correct.
 *
 * @param props - Sample text.
 */
export function Headings(props: ScenarioProps) {
  return (
    <div class="sc-headings">
      <For each={LEVELS}>
        {(size, index) => (
          <div class="sc-headings__row">
            <span class="sc-headings__label">{`H${String(index() + 1)} · ${String(size)}px`}</span>
            <p class="sc-heading sc-headings__text" style={{ 'font-size': `${String(size)}px` }}>
              {props.text.headline}
            </p>
          </div>
        )}
      </For>
      <p class="sc-body sc-headings__body">{props.text.paragraph}</p>
    </div>
  );
}
