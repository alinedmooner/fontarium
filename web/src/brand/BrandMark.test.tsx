import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { BrandMark, Wordmark } from './BrandMark';

describe('<BrandMark />', () => {
  test('draws the Fontarium mark in currentColor, hidden from assistive technology', () => {
    const { container } = render(() => <BrandMark size={24} />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('viewBox', '0 0 4 4');
    expect(svg).toHaveAttribute('width', '24');
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(
      [...svg.querySelectorAll('[data-part]')].map((el) => el.getAttribute('data-part')),
    ).toEqual(['bar', 'stem', 'dot']);
  });
});

describe('<Wordmark />', () => {
  test('sets the product name in lowercase next to the mark', () => {
    const { container, getByText } = render(() => <Wordmark />);
    expect(container.querySelector('svg [data-part="dot"]')).not.toBeNull();
    expect(getByText('fontarium')).toHaveClass('fx-wordmark__name');
  });
});
