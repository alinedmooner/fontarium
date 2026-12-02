import { fireEvent, render, waitFor } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { ExportImageButton } from './ExportImageButton';

describe('<ExportImageButton />', () => {
  test('exports the target element', async () => {
    const target = document.createElement('section');
    const onExport = vi.fn(() => Promise.resolve());
    const { getByRole } = render(() => (
      <ExportImageButton target={() => target} onExport={onExport} />
    ));
    fireEvent.click(getByRole('button', { name: 'Export image' }));
    await waitFor(() => {
      expect(onExport).toHaveBeenCalledWith(target);
    });
  });

  test('says why an export failed', async () => {
    const onExport = vi.fn(() => Promise.reject(new Error('The image could not be made.')));
    const { getByRole } = render(() => (
      <ExportImageButton target={() => document.createElement('div')} onExport={onExport} />
    ));
    fireEvent.click(getByRole('button', { name: 'Export image' }));
    await waitFor(() => {
      expect(getByRole('alert')).toHaveTextContent('The image could not be made.');
    });
  });
});
