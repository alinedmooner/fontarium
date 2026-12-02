import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { TypeScaleView, type TypeScaleViewProps } from './TypeScaleView';

function renderView(overrides: Partial<TypeScaleViewProps> = {}) {
  const props: TypeScaleViewProps = {
    fonts: [
      { id: 'a', name: 'Alpha Regular', cssFamily: 'fx-a' },
      { id: 'b', name: 'Beta Bold', cssFamily: 'fx-b' },
    ],
    fontId: 'a',
    base: 16,
    ratioId: 'major-third',
    onFontChange: vi.fn(),
    onBaseChange: vi.fn(),
    onRatioChange: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <TypeScaleView {...props} />), props };
}

describe('<TypeScaleView />', () => {
  test('sets every step in the chosen font', () => {
    const { getByText, getAllByText } = renderView();
    expect(getByText('Step 2 · 25 px')).toBeInTheDocument();
    expect(getByText('Step -2 · 10.24 px')).toBeInTheDocument();
    const samples = getAllByText('Type that carries the page.');
    expect(samples).toHaveLength(8);
    expect(samples[0]!.style.fontFamily).toContain('fx-a');
    expect(samples[0]!.style.fontSize).toBe('48.83px');
  });

  test('changes font, base size and ratio', () => {
    const { getByLabelText, props } = renderView();
    fireEvent.change(getByLabelText('Font'), { target: { value: 'b' } });
    expect(props.onFontChange).toHaveBeenCalledWith('b');
    fireEvent.change(getByLabelText('Base size'), { target: { value: '18' } });
    expect(props.onBaseChange).toHaveBeenCalledWith(18);
    fireEvent.change(getByLabelText('Ratio'), { target: { value: 'golden-ratio' } });
    expect(props.onRatioChange).toHaveBeenCalledWith('golden-ratio');
  });

  test('offers the scale as CSS', () => {
    const { getByRole } = renderView();
    const css = getByRole('region', { name: 'CSS' });
    expect(css).toHaveTextContent('--step-0: 1rem;');
    expect(css).toHaveTextContent('Use a step with font-size: var(--step-2);');
    expect(css).not.toHaveTextContent('WOFF2');
  });

  test('points to the library when there are no fonts', () => {
    const { getByRole } = renderView({ fonts: [] });
    expect(getByRole('link', { name: 'Add fonts in the library' })).toHaveAttribute('href', '/');
  });
});
