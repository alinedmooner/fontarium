import { ChevronLeft, ChevronRight } from 'lucide';
import { For } from 'solid-js';

import { IconButton } from '../../ui/Button';
import type { ScenarioProps } from './registry';

/** Gap between slides in pixels; matches the stylesheet. */
const GAP = 24;

/**
 * Carousel scenario: CSS scroll-snap slides with previous and next buttons.
 * No library: the browser does the snapping, swiping and keyboard scrolling.
 *
 * @param props - Sample text.
 */
export function Carousel(props: ScenarioProps) {
  let track: HTMLDivElement | undefined;
  const slides = () => [
    { title: props.text.headline, body: props.text.paragraph },
    { title: 'Contrast at small sizes.', body: 'Thin strokes vanish first.' },
    { title: 'Width and rhythm.', body: 'Narrow letters fit more words per line.' },
    { title: 'Figures that align.', body: '0123456789 in every weight.' },
    { title: 'A face for the long run.', body: 'Read it for ten minutes before you decide.' },
  ];

  const scroll = (direction: 1 | -1) => {
    if (!track) return;
    const slide = track.firstElementChild;
    const step = (slide instanceof HTMLElement ? slide.offsetWidth : track.clientWidth) + GAP;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: direction * step, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <section class="sc-carousel" aria-roledescription="carousel" aria-label="Sample carousel">
      <div class="sc-carousel__controls">
        <IconButton
          icon={ChevronLeft}
          size="sm"
          variant="secondary"
          label="Previous slide"
          onClick={() => {
            scroll(-1);
          }}
        />
        <IconButton
          icon={ChevronRight}
          size="sm"
          variant="secondary"
          label="Next slide"
          onClick={() => {
            scroll(1);
          }}
        />
      </div>
      <div class="sc-carousel__track" data-testid="carousel-track" ref={track} tabindex="0">
        <For each={slides()}>
          {(slide, index) => (
            <div
              class="sc-carousel__slide"
              role="group"
              aria-roledescription="slide"
              aria-label={`${String(index() + 1)} of ${String(slides().length)}`}
            >
              <span class="sc-carousel__number sc-heading">
                {String(index() + 1).padStart(2, '0')}
              </span>
              <p class="sc-carousel__title sc-heading">{slide.title}</p>
              <p class="sc-carousel__body sc-body">{slide.body}</p>
            </div>
          )}
        </For>
      </div>
    </section>
  );
}
