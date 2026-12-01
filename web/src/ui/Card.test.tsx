import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { Card } from './Card';

describe('<Card />', () => {
  test('renders a hairline panel with eyebrow, title, description and meta', () => {
    const { container, getByText } = render(() => (
      <Card eyebrow="Variable · 2 axes" title="Inter" description="Sans serif." meta="312 KB" />
    ));
    expect(container.firstElementChild).toHaveClass('al-card');
    expect(container.firstElementChild?.tagName).toBe('DIV');
    expect(getByText('Variable · 2 axes')).toHaveClass('al-card__eyebrow');
    expect(getByText('Inter')).toHaveClass('al-card__title');
    expect(getByText('Sans serif.')).toHaveClass('al-card__desc');
    expect(getByText('312 KB')).toHaveClass('al-card__meta');
  });

  test('becomes an interactive link when given an href', () => {
    const { getByRole } = render(() => <Card href="/fonts/1" title="Inter" />);
    expect(getByRole('link')).toHaveClass('al-card', 'al-card--interactive');
  });

  test('applies padding modifiers', () => {
    const { container } = render(() => <Card padding="sm">Body</Card>);
    expect(container.firstElementChild).toHaveClass('al-card--pad-sm');
  });
});
