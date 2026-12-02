import { fireEvent, render, waitFor } from '@solidjs/testing-library';
import { captureArtifact, expectNoDiagnostics } from '@solidjs/diagnostics';
import { describe, expect, test } from 'vitest';

import { SCENARIOS, scenarioById } from './registry';
import { Stage } from './Stage';

const text = { headline: 'Type that carries the page.', paragraph: 'A paragraph of body text.' };
const fonts = { heading: { family: 'fx-head' }, body: { family: 'fx-body' } };

function renderScenario(id: string) {
  const scenario = scenarioById(id);
  return render(() => <Stage scenario={scenario} fonts={fonts} text={text} />);
}

describe('<Stage />', () => {
  test('labels the preview and sets the fonts on it', () => {
    const { getByRole } = renderScenario('hero');
    const stage = getByRole('region', { name: 'Hero preview' });
    expect(stage.style.getPropertyValue('--fx-heading-family')).toContain('fx-head');
    expect(stage.style.getPropertyValue('--fx-body-family')).toContain('fx-body');
  });
});

describe.each(SCENARIOS.map((scenario) => [scenario.id]))('%s scenario', (id) => {
  test('sets the sample headline and paragraph', () => {
    const { getAllByText } = renderScenario(id);
    expect(getAllByText(text.headline).length).toBeGreaterThan(0);
    expect(getAllByText(text.paragraph).length).toBeGreaterThan(0);
  });

  test('adds no headings to the page outline', () => {
    const { queryAllByRole } = renderScenario(id);
    expect(queryAllByRole('heading')).toHaveLength(0);
  });

  test('trips no Solid diagnostic', async () => {
    const { artifact } = await captureArtifact(
      () => {
        renderScenario(id);
      },
      { scenario: `scenario-${id}` },
    );
    expectNoDiagnostics(artifact);
  });
});

describe('headings scenario', () => {
  test('shows six levels on the type scale, labelled with their size', () => {
    const { getByText } = renderScenario('headings');
    for (const label of [
      'H1 · 64px',
      'H2 · 48px',
      'H3 · 36px',
      'H4 · 28px',
      'H5 · 22px',
      'H6 · 18px',
    ]) {
      expect(getByText(label)).toBeInTheDocument();
    }
  });
});

describe('carousel scenario', () => {
  test('is a labelled carousel whose slides announce their position', () => {
    const { getByRole, getAllByRole } = renderScenario('carousel');
    const carousel = getByRole('region', { name: 'Sample carousel' });
    expect(carousel).toHaveAttribute('aria-roledescription', 'carousel');
    const slides = getAllByRole('group');
    expect(slides[0]).toHaveAttribute('aria-roledescription', 'slide');
    expect(slides[0]).toHaveAccessibleName(`1 of ${String(slides.length)}`);
  });

  test('scrolls to the next slide and back', async () => {
    const { getByRole, getByTestId } = renderScenario('carousel');
    const track = getByTestId('carousel-track');
    fireEvent.click(getByRole('button', { name: 'Next slide' }));
    await waitFor(() => {
      expect(track.scrollLeft).toBeGreaterThan(0);
    });
    fireEvent.click(getByRole('button', { name: 'Previous slide' }));
    await waitFor(() => {
      expect(track.scrollLeft).toBe(0);
    });
  });
});
