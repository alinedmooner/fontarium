import { fireEvent, render } from '@solidjs/testing-library';
import { createRoot, flush } from 'solid-js';
import { describe, expect, test, vi } from 'vitest';

import { createTypeSettings } from '../axes/type-settings';
import { createFontEntry } from '../library/font-entry';
import { fontInfo } from '../library/test-fonts';
import { DEFAULT_SAMPLE_TEXT } from '../scenarios/sample-text';
import { CompareWorkbench, type CompareWorkbenchProps } from './CompareWorkbench';

const fonts = ['Alpha', 'Beta', 'Gamma'].map((family, index) =>
  createFontEntry({
    id: `${family.toLowerCase()}000000000000`,
    fileName: `${family}.ttf`,
    size: 1,
    info: fontInfo({
      family,
      fullName: `${family} Regular`,
      isVariable: true,
      axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, hidden: false }],
    }),
    addedAt: index,
  }),
);
const [alpha, beta] = fonts as [(typeof fonts)[0], (typeof fonts)[0]];

function renderCompare(overrides: Partial<CompareWorkbenchProps> = {}) {
  const props: CompareWorkbenchProps = {
    fonts,
    selected: [alpha.id, beta.id],
    scenarioId: 'hero',
    text: DEFAULT_SAMPLE_TEXT,
    typeSettings: createRoot(() => createTypeSettings()),
    onSelectionChange: vi.fn(),
    onScenarioChange: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <CompareWorkbench {...props} />), props };
}

describe('<CompareWorkbench />', () => {
  test('offers an image of the stage when exporting is available', () => {
    const onExportImage = vi.fn(() => Promise.resolve());
    const { getAllByRole } = renderCompare({ onExportImage });
    const [button] = getAllByRole('button', { name: 'Export image' });
    fireEvent.click(button!);
    expect(onExportImage).toHaveBeenCalledWith(expect.any(HTMLElement));
  });

  test('shows one labelled preview per chosen font, with the same text', () => {
    const { getByRole, getAllByText } = renderCompare();
    expect(getByRole('region', { name: 'Alpha Regular · Hero' })).toBeInTheDocument();
    expect(getByRole('region', { name: 'Beta Regular · Hero' })).toBeInTheDocument();
    expect(getAllByText(DEFAULT_SAMPLE_TEXT.headline)).toHaveLength(2);
  });

  test('picks fonts with toggle chips', () => {
    const { getByRole, props } = renderCompare();
    expect(getByRole('button', { name: 'Alpha Regular' })).toHaveAttribute('aria-pressed', 'true');
    expect(getByRole('button', { name: 'Gamma Regular' })).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(getByRole('button', { name: 'Gamma Regular' }));
    expect(props.onSelectionChange).toHaveBeenCalledWith([alpha.id, beta.id, fonts[2]!.id]);
  });

  test('switches every preview to another scenario', () => {
    const { getByLabelText, props } = renderCompare();
    fireEvent.change(getByLabelText('Layout'), { target: { value: 'body' } });
    expect(props.onScenarioChange).toHaveBeenCalledWith('body');
  });

  test('a shared axis moves every font at once', () => {
    const { getByRole } = renderCompare();
    fireEvent.input(getByRole('slider', { name: 'Weight' }), { target: { value: '700' } });
    flush();
    for (const name of ['Alpha Regular · Hero', 'Beta Regular · Hero']) {
      expect(getByRole('region', { name }).style.getPropertyValue('--fx-body-variation')).toBe(
        "'wght' 700",
      );
    }
  });

  test('offers a share link when sharing is available', () => {
    const { getAllByRole } = renderCompare({
      onShare: vi.fn(() => Promise.resolve('https://x/p/1')),
    });
    expect(getAllByRole('button', { name: 'Share link' })).toHaveLength(1);
  });

  test('asks for at least two fonts', () => {
    const { getByText, queryAllByRole } = renderCompare({ selected: [alpha.id] });
    expect(getByText('Choose two or more fonts to compare.')).toBeInTheDocument();
    expect(queryAllByRole('region')).toHaveLength(0);
  });

  test('points to the library when it has fewer than two fonts', () => {
    const { getByRole } = renderCompare({ fonts: [alpha], selected: [] });
    expect(getByRole('link', { name: 'Add fonts in the library' })).toHaveAttribute('href', '/');
  });
});
