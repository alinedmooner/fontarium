import { fireEvent, render } from '@solidjs/testing-library';
import { flush } from 'solid-js';
import { describe, expect, test, vi } from 'vitest';

import { SubsetPanel, type SubsetPanelProps } from './SubsetPanel';

function renderPanel(overrides: Partial<SubsetPanelProps> = {}) {
  const props: SubsetPanelProps = {
    originalSize: 33_000,
    busy: false,
    onSubset: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <SubsetPanel {...props} />), props };
}

describe('<SubsetPanel />', () => {
  test('starts with Latin and downloads it', () => {
    const { getByLabelText, getByRole, props } = renderPanel();
    expect(getByLabelText('Latin')).toBeChecked();
    expect(getByLabelText('Cyrillic')).not.toBeChecked();
    fireEvent.click(getByRole('button', { name: 'Download subset' }));
    expect(props.onSubset).toHaveBeenCalledWith({ presets: ['latin'], text: '' });
  });

  test('combines character sets and extra characters', () => {
    const { getByLabelText, getByRole, props } = renderPanel();
    fireEvent.click(getByLabelText('Vietnamese'));
    fireEvent.input(getByLabelText('Extra characters'), { target: { value: '→✓' } });
    flush();
    fireEvent.click(getByRole('button', { name: 'Download subset' }));
    expect(props.onSubset).toHaveBeenCalledWith({ presets: ['latin', 'vietnamese'], text: '→✓' });
  });

  test('needs something to keep', () => {
    const { getByLabelText, getByRole } = renderPanel();
    fireEvent.click(getByLabelText('Latin'));
    flush();
    expect(getByRole('button', { name: 'Download subset' })).toBeDisabled();
  });

  test('reports the size of the last subset', () => {
    const { getByText } = renderPanel({ lastSize: 12_400 });
    expect(getByText('Last subset: 12.1 KB, from 32.2 KB.')).toBeInTheDocument();
  });
});
