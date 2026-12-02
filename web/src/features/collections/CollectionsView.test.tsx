import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { CollectionsView, type CollectionsViewProps } from './CollectionsView';

function renderView(overrides: Partial<CollectionsViewProps> = {}) {
  const props: CollectionsViewProps = {
    collections: [
      {
        id: 'c1',
        name: 'Display',
        fonts: [
          { id: 'f1', hash: 'aaa', name: 'Alpha Regular', inLibrary: true },
          { id: 'f2', hash: 'bbb', name: 'Beta Bold', inLibrary: false },
        ],
      },
      { id: 'c2', name: 'Empty', fonts: [] },
    ],
    onCreate: vi.fn(),
    onRename: vi.fn(),
    onDelete: vi.fn(),
    onRemoveFont: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <CollectionsView {...props} />), props };
}

describe('<CollectionsView />', () => {
  test('lists each collection with its fonts', () => {
    const { getByRole, getByText } = renderView();
    expect(getByRole('heading', { name: 'Display' })).toBeInTheDocument();
    expect(getByRole('link', { name: 'Alpha Regular' })).toHaveAttribute('href', '/fonts/aaa');
    expect(getByText('Beta Bold')).toBeInTheDocument();
    expect(getByText('No fonts yet. Add them from a font’s details.')).toBeInTheDocument();
  });

  test('creates a collection from the form', () => {
    const { getByLabelText, getByRole, props } = renderView();
    fireEvent.input(getByLabelText('New collection'), { target: { value: 'Body text' } });
    fireEvent.click(getByRole('button', { name: 'Create' }));
    expect(props.onCreate).toHaveBeenCalledWith('Body text');
  });

  test('renames, deletes and removes fonts', () => {
    const { getByRole, getByLabelText, props } = renderView();
    fireEvent.click(getByRole('button', { name: 'Rename Display' }));
    fireEvent.input(getByLabelText('Name'), { target: { value: 'Headlines' } });
    fireEvent.click(getByRole('button', { name: 'Save' }));
    expect(props.onRename).toHaveBeenCalledWith('c1', 'Headlines');
    fireEvent.click(getByRole('button', { name: 'Remove Alpha Regular from Display' }));
    expect(props.onRemoveFont).toHaveBeenCalledWith('c1', 'aaa');
    fireEvent.click(getByRole('button', { name: 'Delete Empty' }));
    expect(props.onDelete).toHaveBeenCalledWith('c2');
  });

  test('invites to create the first one', () => {
    const { getByText } = renderView({ collections: [] });
    expect(getByText('No collections yet.')).toBeInTheDocument();
  });
});
