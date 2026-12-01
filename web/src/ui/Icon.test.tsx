import { render } from '@solidjs/testing-library';
import { ArrowUpRight } from 'lucide';
import { describe, expect, test } from 'vitest';

import { Icon } from './Icon';

describe('<Icon />', () => {
  test('draws the Lucide node as a 1.5px stroke svg in currentColor', () => {
    const { container } = render(() => <Icon icon={ArrowUpRight} />);
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveClass('al-icon');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('stroke-width', '1.5');
    expect(svg).toHaveAttribute('width', '16');
    expect(svg.querySelectorAll('path')).toHaveLength(ArrowUpRight.length);
  });

  test('is hidden from assistive technology when decorative', () => {
    const { container } = render(() => <Icon icon={ArrowUpRight} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('becomes an image with an accessible name when given a title', () => {
    const { getByRole } = render(() => <Icon icon={ArrowUpRight} title="Open" />);
    expect(getByRole('img', { name: 'Open' })).toBeInTheDocument();
  });

  test('accepts the design system sizes and extra classes', () => {
    const { container } = render(() => (
      <Icon icon={ArrowUpRight} size={20} class="al-icon--trail" />
    ));
    const svg = container.querySelector('svg')!;
    expect(svg).toHaveAttribute('width', '20');
    expect(svg).toHaveClass('al-icon', 'al-icon--trail');
  });
});
