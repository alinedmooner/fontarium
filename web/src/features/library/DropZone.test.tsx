import { fireEvent, render } from '@solidjs/testing-library';
import { flush } from 'solid-js';
import { describe, expect, test, vi } from 'vitest';

import { DropZone } from './DropZone';
import { file } from './fakes';

describe('<DropZone />', () => {
  test('offers a labelled file picker for font files', () => {
    const { getByLabelText, getByText } = render(() => <DropZone onFiles={vi.fn()} />);
    const input = getByLabelText('Choose fonts');
    expect(input).toHaveAttribute('type', 'file');
    expect(input).toHaveAttribute('multiple');
    expect(input.getAttribute('accept')).toContain('.woff2');
    expect(getByText(/drop font files here/i)).toBeInTheDocument();
  });

  test('passes chosen files on', () => {
    const onFiles = vi.fn();
    const { getByLabelText } = render(() => <DropZone onFiles={onFiles} />);
    const chosen = file('a.ttf', 'A');
    fireEvent.change(getByLabelText('Choose fonts'), { target: { files: [chosen] } });
    expect(onFiles).toHaveBeenCalledWith([chosen]);
  });

  test('highlights while files are dragged over and accepts the drop', () => {
    const onFiles = vi.fn();
    const { getByTestId } = render(() => <DropZone onFiles={onFiles} />);
    const zone = getByTestId('drop-zone');
    const dropped = file('b.otf', 'B');
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(dropped);

    fireEvent.dragEnter(zone, { dataTransfer });
    flush();
    expect(zone).toHaveClass('is-dragging');

    fireEvent.drop(zone, { dataTransfer });
    flush();
    expect(zone).not.toHaveClass('is-dragging');
    expect(onFiles).toHaveBeenCalledWith([dropped]);
  });

  test('shows progress while fonts are being read', () => {
    const { getByRole } = render(() => <DropZone onFiles={vi.fn()} pending={2} />);
    expect(getByRole('status', { name: 'Reading 2 fonts' })).toBeInTheDocument();
  });
});
