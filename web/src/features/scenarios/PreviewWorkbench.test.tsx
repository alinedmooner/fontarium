import { fireEvent, render } from '@solidjs/testing-library';
import { createRoot, flush } from 'solid-js';
import { describe, expect, test, vi } from 'vitest';

import { createTypeSettings } from '../axes/type-settings';

import { createFontEntry } from '../library/font-entry';
import { fontInfo } from '../library/test-fonts';
import { DEFAULT_SAMPLE_TEXT } from './sample-text';
import { PreviewWorkbench, type PreviewWorkbenchProps } from './PreviewWorkbench';

const fonts = ['Alpha', 'Beta'].map((family, index) =>
  createFontEntry({
    id: `${family.toLowerCase()}000000000000`,
    fileName: `${family}.ttf`,
    size: 1,
    info: fontInfo({
      family,
      fullName: `${family} Regular`,
      isVariable: true,
      axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, hidden: false }],
      features: ['kern', 'ss01'],
    }),
    addedAt: index,
  }),
);

function renderWorkbench(overrides: Partial<PreviewWorkbenchProps> = {}) {
  const typeSettings = createRoot(() => createTypeSettings());
  const props: PreviewWorkbenchProps = {
    fonts,
    typeSettings,
    fontId: undefined,
    scenarioId: undefined,
    text: DEFAULT_SAMPLE_TEXT,
    onFontChange: vi.fn(),
    onScenarioChange: vi.fn(),
    onTextChange: vi.fn(),
    onTextReset: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <PreviewWorkbench {...props} />), props };
}

describe('<PreviewWorkbench />', () => {
  test('offers an image of the stage when exporting is available', () => {
    const onExportImage = vi.fn(() => Promise.resolve());
    const { getAllByRole } = renderWorkbench({ onExportImage });
    const [button] = getAllByRole('button', { name: 'Export image' });
    fireEvent.click(button!);
    expect(onExportImage).toHaveBeenCalledWith(expect.any(HTMLElement));
  });

  test('previews the first font in the hero by default', () => {
    const { getByLabelText, getByRole } = renderWorkbench();
    expect(getByLabelText<HTMLSelectElement>('Font').value).toBe(fonts[0]!.id);
    expect(getByRole('tab', { name: 'Hero' })).toHaveAttribute('aria-selected', 'true');
    expect(
      getByRole('region', { name: 'Hero preview' }).style.getPropertyValue('--fx-body-family'),
    ).toContain(fonts[0]!.cssFamily);
  });

  test('previews the requested font and scenario', () => {
    const { getByRole } = renderWorkbench({ fontId: fonts[1]!.id, scenarioId: 'cards' });
    const stage = getByRole('region', { name: 'Cards preview' });
    expect(stage.style.getPropertyValue('--fx-heading-family')).toContain(fonts[1]!.cssFamily);
  });

  test('asks for another font or scenario', () => {
    const { getByLabelText, getByRole, props } = renderWorkbench();
    fireEvent.change(getByLabelText('Font'), { target: { value: fonts[1]!.id } });
    expect(props.onFontChange).toHaveBeenCalledWith(fonts[1]!.id);
    fireEvent.click(getByRole('tab', { name: 'Carousel' }));
    expect(props.onScenarioChange).toHaveBeenCalledWith('carousel');
  });

  test('edits and resets the sample text', () => {
    const { getByLabelText, getByRole, props } = renderWorkbench();
    fireEvent.input(getByLabelText('Headline'), { target: { value: 'Hello' } });
    expect(props.onTextChange).toHaveBeenCalledWith({ headline: 'Hello' });
    fireEvent.click(getByRole('button', { name: 'Reset text' }));
    expect(props.onTextReset).toHaveBeenCalledOnce();
  });

  test('points to the library when there are no fonts', () => {
    const { getByRole, queryByRole } = renderWorkbench({ fonts: [] });
    expect(getByRole('link', { name: 'Add fonts in the library' })).toHaveAttribute('href', '/');
    expect(queryByRole('tablist')).toBeNull();
  });
});

describe('<PreviewWorkbench /> type settings', () => {
  test('moving an axis sets the variation on the preview', () => {
    const { getByRole } = renderWorkbench();
    fireEvent.input(getByRole('slider', { name: 'Weight' }), { target: { value: '650' } });
    flush();
    const stage = getByRole('region', { name: 'Hero preview' });
    expect(stage.style.getPropertyValue('--fx-heading-variation')).toBe("'wght' 650");
    expect(stage.style.getPropertyValue('--fx-body-variation')).toBe("'wght' 650");
  });

  test('switching a feature sets the feature settings on the preview', () => {
    const { getByRole } = renderWorkbench();
    fireEvent.click(getByRole('button', { name: 'Stylistic set 1' }));
    flush();
    const stage = getByRole('region', { name: 'Hero preview' });
    expect(stage.style.getPropertyValue('--fx-body-features')).toBe("'ss01' 1");
  });
});
