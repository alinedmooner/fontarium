import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { AddToCollection } from './AddToCollection';

const collections = [
  { id: 'c1', name: 'Display', contains: true },
  { id: 'c2', name: 'Body text', contains: false },
];

describe('<AddToCollection />', () => {
  test('adds the font to the chosen collection', () => {
    const onAdd = vi.fn();
    const { getByLabelText, getByRole } = render(() => (
      <AddToCollection collections={collections} onAdd={onAdd} />
    ));
    const select = getByLabelText<HTMLSelectElement>('Collection');
    expect(select.value).toBe('c2');
    fireEvent.click(getByRole('button', { name: 'Add to collection' }));
    expect(onAdd).toHaveBeenCalledWith('c2');
  });

  test('says where the font already is', () => {
    const { getByText } = render(() => (
      <AddToCollection collections={collections} onAdd={vi.fn()} />
    ));
    expect(getByText('In Display.')).toBeInTheDocument();
  });

  test('points to collections when there are none', () => {
    const { getByRole } = render(() => <AddToCollection collections={[]} onAdd={vi.fn()} />);
    expect(getByRole('link', { name: 'Create a collection' })).toHaveAttribute(
      'href',
      '/collections',
    );
  });
});
