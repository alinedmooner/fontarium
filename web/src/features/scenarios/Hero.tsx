import type { ScenarioProps } from './registry';

/**
 * Hero scenario: the first screen of a site.
 *
 * @param props - Sample text.
 */
export function Hero(props: ScenarioProps) {
  return (
    <div class="sc-hero">
      <p class="sc-eyebrow">Field notes · Issue 12</p>
      <p class="sc-hero__title sc-heading">{props.text.headline}</p>
      <p class="sc-hero__lead sc-body">{props.text.paragraph}</p>
      <div class="sc-hero__actions">
        <span class="sc-button sc-button--primary sc-accent">Read the issue</span>
        <span class="sc-button sc-accent">See the archive</span>
      </div>
    </div>
  );
}
