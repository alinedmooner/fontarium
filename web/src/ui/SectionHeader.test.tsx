import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { SectionHeader } from './SectionHeader';

describe('<SectionHeader />', () => {
  test('opens a section with the mono index, label and an h2 title', () => {
    const { getByRole, getByText } = render(() => (
      <SectionHeader index="01" label="Library" title="Your fonts." description="Drop files." />
    ));
    expect(getByRole('heading', { level: 2, name: 'Your fonts.' })).toHaveClass(
      'al-section__title',
    );
    expect(getByText('01').tagName).toBe('B');
    expect(getByText('Library')).toHaveClass('al-section__label');
    expect(getByText('Drop files.')).toHaveClass('al-section__desc');
  });

  test('renders children under the description and an optional action', () => {
    const { getByText } = render(() => (
      <SectionHeader title="Compare." action={<a href="/x">All</a>}>
        <p>Grid</p>
      </SectionHeader>
    ));
    expect(getByText('Grid').closest('.al-section__main')).not.toBeNull();
    expect(getByText('All').closest('.al-section__action')).not.toBeNull();
  });
});
