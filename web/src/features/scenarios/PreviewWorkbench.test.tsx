import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { createFontEntry } from '../library/font-entry';
import { fontInfo } from '../library/test-fonts';
import { DEFAULT_SAMPLE_TEXT } from './sample-text';
import { PreviewWorkbench, type PreviewWorkbenchProps } from './PreviewWorkbench';

const fonts = ['Alpha', 'Beta'].map((family, index) =>
  createFontEntry({
    id: `${family.toLowerCase()}000000000000`,
    fileName: `${family}.ttf`,
    size: 1,
    info: fontInfo({ family, fullName: `${family} Regular` }),
    addedAt: index,
  }),
);

function renderWorkbench(overrides: Partial<PreviewWorkbenchProps> = {}) {
  const props: PreviewWorkbenchProps = {
    fonts,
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
  test('previews the first font in the hero by default', () => {
    const { getByLabelText, getByRole } = renderWorkbench();
    expect((getByLabelText('Font') as HTMLSelectElement).value).toBe(fonts[0]!.id);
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
