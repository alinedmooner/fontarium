import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { createFontEntry } from './font-entry';
import { FontCard } from './FontCard';
import { fontInfo } from './test-fonts';

const entry = (info = fontInfo()) =>
  createFontEntry({ id: 'abcdef1234567890', fileName: 'q.ttf', size: 95_440, info, addedAt: 1 });

describe('<FontCard />', () => {
  test('sets a specimen in the font itself', () => {
    const { getByTestId } = render(() => <FontCard font={entry()} onRemove={vi.fn()} />);
    expect(getByTestId('specimen').style.fontFamily.replaceAll('"', '')).toBe('fx-abcdef123456');
  });

  test('names the font and summarises the file', () => {
    const { getByText } = render(() => <FontCard font={entry()} onRemove={vi.fn()} />);
    expect(getByText('Quicksand')).toHaveClass('al-card__title');
    expect(getByText('Regular')).toHaveClass('al-card__desc');
    expect(getByText('TTF · Static')).toHaveClass('al-card__eyebrow');
    expect(getByText('93.2 KB · 731 glyphs')).toHaveClass('al-card__meta');
  });

  test('describes variable fonts by their axes', () => {
    const info = fontInfo({
      isVariable: true,
      axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 400, max: 900, hidden: false }],
    });
    const { getByText } = render(() => <FontCard font={entry(info)} onRemove={vi.fn()} />);
    expect(getByText('TTF · Variable · 1 axis')).toBeInTheDocument();
  });

  test('shows the licence, and warns when embedding is restricted', () => {
    const info = fontInfo({
      license: { description: 'All rights reserved.', url: null, kind: 'other' },
      embedding: { fsType: 2, permission: 'restricted', noSubsetting: false, bitmapOnly: false },
    });
    const { getByText } = render(() => <FontCard font={entry(info)} onRemove={vi.fn()} />);
    expect(getByText('Custom licence').closest('.al-badge')).toHaveClass('al-badge--warning');
    expect(getByText('Restricted').closest('.al-badge')).toHaveClass('al-badge--danger');
  });

  test('opens the font in the preview', () => {
    const { getByRole } = render(() => <FontCard font={entry()} onRemove={vi.fn()} />);
    expect(getByRole('link', { name: 'Preview Quicksand Regular' })).toHaveAttribute(
      'href',
      '/preview?font=abcdef1234567890',
    );
  });

  test('links to the details and removes on request', () => {
    const onRemove = vi.fn();
    const { getByRole } = render(() => <FontCard font={entry()} onRemove={onRemove} />);
    expect(getByRole('link', { name: 'Details for Quicksand Regular' })).toHaveAttribute(
      'href',
      '/fonts/abcdef1234567890',
    );
    fireEvent.click(getByRole('button', { name: 'Remove Quicksand Regular' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
