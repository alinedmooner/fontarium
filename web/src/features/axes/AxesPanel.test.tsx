import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { fontInfo } from '../library/test-fonts';
import { AxesPanel, type AxesPanelProps } from './AxesPanel';
import { defaultSettings } from './settings';

const info = fontInfo({
  isVariable: true,
  axes: [
    { tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, hidden: false },
    { tag: 'XOPQ', name: null, min: 20, default: 90, max: 140, hidden: true },
  ],
  instances: [
    { name: 'Regular', coordinates: { wght: 400, XOPQ: 90 } },
    { name: 'Bold', coordinates: { wght: 700, XOPQ: 90 } },
  ],
  features: ['kern', 'ss01'],
});

function renderPanel(overrides: Partial<AxesPanelProps> = {}) {
  const props: AxesPanelProps = {
    info,
    settings: defaultSettings(info),
    onAxis: vi.fn(),
    onInstance: vi.fn(),
    onFeature: vi.fn(),
    onReset: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <AxesPanel {...props} />), props };
}

describe('<AxesPanel />', () => {
  test('offers a slider for each visible axis', () => {
    const { getByRole, queryByRole } = renderPanel();
    const weight = getByRole('slider', { name: 'Weight' });
    expect(weight).toHaveAttribute('min', '100');
    expect(weight).toHaveAttribute('max', '900');
    expect(weight).toHaveValue('400');
    expect(queryByRole('slider', { name: 'XOPQ' })).toBeNull();
  });

  test('shows the value and reports slider moves', () => {
    const { getByRole, getByText, props } = renderPanel({
      settings: { axes: { wght: 650, XOPQ: 90 }, features: {} },
    });
    expect(getByText('650')).toBeInTheDocument();
    fireEvent.input(getByRole('slider', { name: 'Weight' }), { target: { value: '500' } });
    expect(props.onAxis).toHaveBeenCalledWith('wght', 500);
  });

  test('marks the matching named instance and applies another', () => {
    const { getByRole, props } = renderPanel();
    expect(getByRole('button', { name: 'Regular' })).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(getByRole('button', { name: 'Bold' }));
    expect(props.onInstance).toHaveBeenCalledWith(info.instances[1]);
  });

  test('toggles OpenType features, showing their default state', () => {
    const { getByRole, props } = renderPanel();
    expect(getByRole('button', { name: 'Kerning' })).toHaveAttribute('aria-pressed', 'true');
    const ss01 = getByRole('button', { name: 'Stylistic set 1' });
    expect(ss01).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(ss01);
    expect(props.onFeature).toHaveBeenCalledWith('ss01', true);
  });

  test('resets to the defaults', () => {
    const { getByRole, props } = renderPanel();
    fireEvent.click(getByRole('button', { name: 'Reset settings' }));
    expect(props.onReset).toHaveBeenCalledOnce();
  });

  test('says when a static font has no axes', () => {
    const { getByText } = renderPanel({ info: fontInfo(), settings: { axes: {}, features: {} } });
    expect(getByText('This font has no variation axes.')).toBeInTheDocument();
  });
});
