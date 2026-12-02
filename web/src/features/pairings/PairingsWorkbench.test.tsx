import { fireEvent, render } from '@solidjs/testing-library';
import { createRoot } from 'solid-js';
import { describe, expect, test, vi } from 'vitest';

import { createTypeSettings } from '../axes/type-settings';
import { createFontEntry } from '../library/font-entry';
import { fontInfo } from '../library/test-fonts';
import { DEFAULT_SAMPLE_TEXT } from '../scenarios/sample-text';
import { PairingsWorkbench, type PairingsWorkbenchProps } from './PairingsWorkbench';

const fonts = ['Alpha', 'Beta', 'Gamma'].map((family, index) =>
  createFontEntry({
    id: `${family.toLowerCase()}000000000000`,
    fileName: `${family}.ttf`,
    size: 1,
    info: fontInfo({ family, fullName: `${family} Regular` }),
    addedAt: index,
  }),
);
const [alpha, beta, gamma] = fonts as [(typeof fonts)[0], (typeof fonts)[0], (typeof fonts)[0]];

function renderPairings(overrides: Partial<PairingsWorkbenchProps> = {}) {
  const props: PairingsWorkbenchProps = {
    fonts,
    pairing: { heading: alpha.id, body: beta.id },
    scenarioId: 'hero',
    text: DEFAULT_SAMPLE_TEXT,
    typeSettings: createRoot(() => createTypeSettings()),
    saved: [],
    onPairingChange: vi.fn(),
    onScenarioChange: vi.fn(),
    onSave: vi.fn(),
    onRemove: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <PairingsWorkbench {...props} />), props };
}

describe('<PairingsWorkbench />', () => {
  test('offers an image of the stage when exporting is available', () => {
    const onExportImage = vi.fn(() => Promise.resolve());
    const { getAllByRole } = renderPairings({ onExportImage });
    const [button] = getAllByRole('button', { name: 'Export image' });
    fireEvent.click(button!);
    expect(onExportImage).toHaveBeenCalledWith(expect.any(HTMLElement));
  });

  test('sets headings, body and accent in their own fonts', () => {
    const { getByRole } = renderPairings({
      pairing: { heading: alpha.id, body: beta.id, accent: gamma.id },
    });
    const stage = getByRole('region', { name: 'Hero preview' });
    expect(stage.style.getPropertyValue('--fx-heading-family')).toContain(alpha.cssFamily);
    expect(stage.style.getPropertyValue('--fx-body-family')).toContain(beta.cssFamily);
    expect(stage.style.getPropertyValue('--fx-accent-family')).toContain(gamma.cssFamily);
  });

  test('uses the body font for accents unless one is chosen', () => {
    const { getByRole, getByLabelText } = renderPairings();
    expect(getByLabelText<HTMLSelectElement>('Accent').value).toBe('');
    const stage = getByRole('region', { name: 'Hero preview' });
    expect(stage.style.getPropertyValue('--fx-accent-family')).toContain(beta.cssFamily);
  });

  test('changes one role at a time', () => {
    const { getByLabelText, props } = renderPairings();
    fireEvent.change(getByLabelText('Body'), { target: { value: gamma.id } });
    expect(props.onPairingChange).toHaveBeenCalledWith({ heading: alpha.id, body: gamma.id });
    fireEvent.change(getByLabelText('Accent'), { target: { value: alpha.id } });
    expect(props.onPairingChange).toHaveBeenCalledWith({
      heading: alpha.id,
      body: beta.id,
      accent: alpha.id,
    });
  });

  test('swaps heading and body', () => {
    const { getByRole, props } = renderPairings();
    fireEvent.click(getByRole('button', { name: 'Swap heading and body' }));
    expect(props.onPairingChange).toHaveBeenCalledWith({ heading: beta.id, body: alpha.id });
  });

  test('saves the pairing', () => {
    const { getByRole, props } = renderPairings();
    fireEvent.click(getByRole('button', { name: 'Save pairing' }));
    expect(props.onSave).toHaveBeenCalledWith({ heading: alpha.id, body: beta.id });
  });

  test('lists saved pairings to open or remove', () => {
    const saved = [{ id: 'p1', heading: gamma.id, body: alpha.id, savedAt: 1 }];
    const { getByRole, props } = renderPairings({ saved });
    fireEvent.click(getByRole('button', { name: 'Open Gamma Regular + Alpha Regular' }));
    expect(props.onPairingChange).toHaveBeenCalledWith({ heading: gamma.id, body: alpha.id });
    fireEvent.click(getByRole('button', { name: 'Remove Gamma Regular + Alpha Regular' }));
    expect(props.onRemove).toHaveBeenCalledWith('p1');
  });

  test('offers a share link only when sharing is available', () => {
    const plain = renderPairings();
    expect(plain.queryByRole('button', { name: 'Share link' })).toBeNull();
    plain.unmount();
    const shared = renderPairings({ onShare: vi.fn(() => Promise.resolve('https://x/p/1')) });
    expect(shared.getByRole('button', { name: 'Share link' })).toBeInTheDocument();
  });

  test('points to the library when there are no fonts', () => {
    const { getByRole } = renderPairings({ fonts: [] });
    expect(getByRole('link', { name: 'Add fonts in the library' })).toHaveAttribute('href', '/');
  });
});
