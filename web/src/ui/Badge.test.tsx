import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { Badge, Tag } from './Badge';

describe('<Badge />', () => {
  test('defaults to a soft neutral badge', () => {
    const { getByText } = render(() => <Badge>Variable</Badge>);
    const badge = getByText('Variable').closest('.al-badge');
    expect(badge).toHaveClass('al-badge--neutral', 'al-badge--soft');
  });

  test('supports tone, fill, mono and a status dot', () => {
    const { container } = render(() => (
      <Badge tone="danger" fill="outline" mono dot>
        fsType 2
      </Badge>
    ));
    const badge = container.querySelector('.al-badge')!;
    expect(badge).toHaveClass('al-badge--danger', 'al-badge--outline', 'al-badge--mono');
    expect(badge.querySelector('.al-badge__dot')).not.toBeNull();
  });
});

describe('<Tag />', () => {
  test('is static text by default', () => {
    const { getByText } = render(() => <Tag>liga</Tag>);
    expect(getByText('liga').closest('.al-tag')?.tagName).toBe('SPAN');
  });

  test('becomes a pressed-state toggle button when selectable', () => {
    const onChange = vi.fn();
    const { getByRole } = render(() => (
      <Tag selected={false} onSelectedChange={onChange}>
        ss01
      </Tag>
    ));
    const tag = getByRole('button', { name: 'ss01' });
    expect(tag).toHaveAttribute('aria-pressed', 'false');
    expect(tag).toHaveClass('al-tag--clickable');
    fireEvent.click(tag);
    expect(onChange).toHaveBeenCalledWith(true);
  });

  test('marks the selected state', () => {
    const { getByRole } = render(() => (
      <Tag selected onSelectedChange={() => undefined}>
        tnum
      </Tag>
    ));
    expect(getByRole('button')).toHaveClass('al-tag--selected');
    expect(getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });
});
