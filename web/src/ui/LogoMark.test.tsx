import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { LogoMark } from './LogoMark';

describe('<LogoMark />', () => {
  test('draws three equal dots on the 45° diagonal inside a 4×4 frame', () => {
    const { container } = render(() => <LogoMark size={24} />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('viewBox', '0 0 4 4');
    expect(svg).toHaveAttribute('width', '24');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    const circles = [...svg.querySelectorAll('circle')];
    expect(circles.map((c) => c.getAttribute('r'))).toEqual(['0.5', '0.5', '0.5']);
    expect(circles.map((c) => [c.getAttribute('cx'), c.getAttribute('cy')].join(','))).toEqual([
      '1,3',
      '2,2',
      '3,1',
    ]);
  });
});
