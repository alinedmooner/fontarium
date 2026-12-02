import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import type { SharedView as View } from '../../platform/api/generated/SharedView';
import { SharedView } from './SharedView';

const font = (role: View['fonts'][number]['role'], family: string) => ({
  role,
  family,
  style: 'Regular',
  woff2Url: `/files/${family}.woff2`,
  variation: 'normal',
  features: 'normal',
});

const families = (url: string) => `fx-${url.slice(7, 10)}`;

describe('<SharedView />', () => {
  test('shows a pairing in one stage with each role in its font', () => {
    const view: View = {
      kind: 'pairing',
      scenario: 'hero',
      text: { headline: 'Shared headline.', paragraph: 'Shared paragraph.' },
      fonts: [font('heading', 'Alpha'), font('body', 'Beta')],
      createdAt: '2026-12-02T00:00:00Z',
    };
    const { getByRole, getAllByRole } = render(() => (
      <SharedView view={view} familyOf={families} />
    ));
    expect(getAllByRole('region')).toHaveLength(1);
    const stage = getByRole('region', { name: 'Hero preview' });
    expect(stage.style.getPropertyValue('--fx-heading-family')).toContain('fx-Alp');
    expect(stage.style.getPropertyValue('--fx-body-family')).toContain('fx-Bet');
    expect(stage).toHaveTextContent('Shared headline.');
  });

  test('shows a comparison as one labelled stage per font', () => {
    const view: View = {
      kind: 'comparison',
      scenario: 'body',
      text: { headline: 'H.', paragraph: 'P.' },
      fonts: [font('compared', 'Alpha'), font('compared', 'Beta')],
      createdAt: '2026-12-02T00:00:00Z',
    };
    const { getByRole } = render(() => <SharedView view={view} familyOf={families} />);
    expect(getByRole('region', { name: 'Alpha Regular · Body' })).toBeInTheDocument();
    expect(getByRole('region', { name: 'Beta Regular · Body' })).toBeInTheDocument();
  });

  test('says when the fonts are gone', () => {
    const view: View = {
      kind: 'comparison',
      scenario: 'body',
      text: { headline: 'H.', paragraph: 'P.' },
      fonts: [],
      createdAt: '2026-12-02T00:00:00Z',
    };
    const { getByText } = render(() => <SharedView view={view} familyOf={families} />);
    expect(getByText('The fonts in this link are no longer available.')).toBeInTheDocument();
  });
});
