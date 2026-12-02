import type { Component } from 'solid-js';

import { BodyText } from './BodyText';
import { Cards } from './Cards';
import { Carousel } from './Carousel';
import { Headings } from './Headings';
import { Hero } from './Hero';
import type { SampleText } from './sample-text';

/** What every scenario receives. Fonts arrive as custom properties on the stage. */
export interface ScenarioProps {
  /** The editable sample text. */
  text: SampleText;
}

/** A preview layout: one strategy for showing type in context. */
export interface Scenario {
  /** Stable id, used in URLs. */
  id: string;
  /** Tab label. */
  label: string;
  /** One sentence on what to look for. */
  description: string;
  /** Renders the layout. */
  component: Component<ScenarioProps>;
}

/**
 * Every scenario, in tab order. Adding a layout means adding an entry here;
 * nothing else changes (strategy + registry).
 */
export const SCENARIOS: readonly Scenario[] = [
  {
    id: 'hero',
    label: 'Hero',
    description: 'A first screen: a large headline, a lead sentence and two actions.',
    component: Hero,
  },
  {
    id: 'headings',
    label: 'Headings',
    description: 'Six heading levels on the type scale, from 64 to 18 pixels.',
    component: Headings,
  },
  {
    id: 'body',
    label: 'Body',
    description: 'Long-form reading: paragraphs, a quote, a list, figures and small print.',
    component: BodyText,
  },
  {
    id: 'cards',
    label: 'Cards',
    description: 'Short titles and descriptions side by side, as in a product grid.',
    component: Cards,
  },
  {
    id: 'carousel',
    label: 'Carousel',
    description: 'Slides that snap into place, with numerals and short headlines.',
    component: Carousel,
  },
];

/**
 * Looks a scenario up by id.
 *
 * @param id - Scenario id, e.g. from the URL.
 * @returns The scenario, or the first one when the id is unknown.
 */
export function scenarioById(id: string | undefined): Scenario {
  const fallback = SCENARIOS[0];
  if (!fallback) throw new Error('No scenarios registered.');
  return SCENARIOS.find((scenario) => scenario.id === id) ?? fallback;
}
