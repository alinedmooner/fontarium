import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { Loader } from './Loader';

describe('<Loader />', () => {
  test('is a status with a default accessible name', () => {
    const { getByRole } = render(() => <Loader />);
    expect(getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  test('lights the three parts of the Fontarium mark in sequence, left to right', () => {
    const { container } = render(() => <Loader label="Reading font" />);
    const parts = [...container.querySelectorAll<SVGElement>('.al-loader__dot')];
    expect(parts.map((part) => part.dataset.part)).toEqual(['bar', 'stem', 'dot']);
    expect(parts.map((part) => part.style.animationDelay)).toEqual(['0s', '0.15s', '0.3s']);
  });

  test('never draws the Alined Labs mark', () => {
    const { container } = render(() => <Loader />);
    const circles = container.querySelectorAll('circle');
    expect(circles).toHaveLength(1);
  });
});
