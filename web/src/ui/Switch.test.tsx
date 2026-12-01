import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { Switch } from './Switch';

describe('<Switch />', () => {
  test('is a labelled switch reflecting its checked state', () => {
    const { getByRole } = render(() => (
      <Switch label="Dark mode" checked={true} onCheckedChange={() => undefined} />
    ));
    const control = getByRole('switch', { name: 'Dark mode' });
    expect(control).toBeChecked();
  });

  test('reports the next state when toggled', () => {
    const onChange = vi.fn();
    const { getByRole } = render(() => (
      <Switch label="Sync axes" checked={false} onCheckedChange={onChange} />
    ));
    fireEvent.click(getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
