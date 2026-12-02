import { fireEvent, render } from '@solidjs/testing-library';
import { flush } from 'solid-js';
import { describe, expect, test, vi } from 'vitest';

import { PublishPanel, type PublishPanelProps } from './PublishPanel';

function renderPanel(overrides: Partial<PublishPanelProps> = {}) {
  const props: PublishPanelProps = {
    eligibility: { status: 'free', license: 'SIL Open Font License' },
    visibility: 'private',
    busy: false,
    onPublish: vi.fn(),
    onUnpublish: vi.fn(),
    ...overrides,
  };
  return { ...render(() => <PublishPanel {...props} />), props };
}

describe('<PublishPanel />', () => {
  test('publishes a free font without a declaration', () => {
    const { getByText, getByRole, props } = renderPanel();
    expect(getByText(/SIL Open Font License allows redistribution/)).toBeInTheDocument();
    fireEvent.click(getByRole('button', { name: 'Publish to the gallery' }));
    expect(props.onPublish).toHaveBeenCalledWith(false);
  });

  test('asks for a declaration before publishing other fonts', () => {
    const { getByRole, getByLabelText, props } = renderPanel({
      eligibility: { status: 'needs-declaration' },
    });
    const publish = getByRole('button', { name: 'Publish to the gallery' });
    expect(publish).toBeDisabled();
    fireEvent.click(getByLabelText('I have the right to redistribute this font.'));
    flush();
    expect(publish).toBeEnabled();
    fireEvent.click(publish);
    expect(props.onPublish).toHaveBeenCalledWith(true);
  });

  test('explains why a restricted font stays private', () => {
    const { getByText, queryByRole } = renderPanel({ eligibility: { status: 'restricted' } });
    expect(getByText(/forbids embedding/)).toBeInTheDocument();
    expect(queryByRole('button', { name: 'Publish to the gallery' })).toBeNull();
  });

  test('makes a public font private again', () => {
    const { getByText, getByRole, props } = renderPanel({ visibility: 'public' });
    expect(getByText('Public in the gallery.')).toBeInTheDocument();
    fireEvent.click(getByRole('button', { name: 'Make private' }));
    expect(props.onUnpublish).toHaveBeenCalledOnce();
  });
});
