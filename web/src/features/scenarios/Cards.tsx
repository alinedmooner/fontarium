import { For } from 'solid-js';

import type { ScenarioProps } from './registry';

/**
 * Cards scenario: a grid of short titles and descriptions.
 *
 * @param props - Sample text.
 */
export function Cards(props: ScenarioProps) {
  const cards = () => [
    { eyebrow: 'Essay · 8 min', title: props.text.headline, body: props.text.paragraph },
    {
      eyebrow: 'Guide · 5 min',
      title: 'Spacing that reads well.',
      body: 'Line length, leading and paragraph spacing decide whether a page feels calm or cramped.',
    },
    {
      eyebrow: 'Reference · 3 min',
      title: 'Numbers in tables.',
      body: 'Tabular figures keep columns aligned; proportional ones read better in running text.',
    },
  ];
  return (
    <div class="sc-cards">
      <For each={cards()}>
        {(card) => (
          <div class="sc-card">
            <span class="sc-eyebrow">{card.eyebrow}</span>
            <p class="sc-card__title sc-heading">{card.title}</p>
            <p class="sc-card__body sc-body">{card.body}</p>
            <span class="sc-card__meta sc-accent">Read more about it</span>
          </div>
        )}
      </For>
    </div>
  );
}
