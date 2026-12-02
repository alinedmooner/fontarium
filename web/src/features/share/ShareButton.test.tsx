import { fireEvent, render, waitFor } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { ShareButton } from './ShareButton';

describe('<ShareButton />', () => {
  test('creates a link and shows it ready to copy', async () => {
    const onShare = vi.fn(() => Promise.resolve('https://fontarium.test/p/s1'));
    const { getByRole, findByLabelText } = render(() => <ShareButton onShare={onShare} />);
    fireEvent.click(getByRole('button', { name: 'Share link' }));
    const field = await findByLabelText<HTMLInputElement>('Private link');
    expect(field.value).toBe('https://fontarium.test/p/s1');
    expect(field).toHaveAttribute('readonly');
    expect(getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  });

  test('explains what the link shares', () => {
    const { getByText } = render(() => <ShareButton onShare={vi.fn()} />);
    expect(getByText(/uploads the fonts in this view/i)).toBeInTheDocument();
  });

  test('says why sharing failed', async () => {
    const onShare = vi.fn(() =>
      Promise.reject(new Error('The Fontarium server could not be reached.')),
    );
    const { getByRole } = render(() => <ShareButton onShare={onShare} />);
    fireEvent.click(getByRole('button', { name: 'Share link' }));
    await waitFor(() => {
      expect(getByRole('alert')).toHaveTextContent('The Fontarium server could not be reached.');
    });
  });
});
