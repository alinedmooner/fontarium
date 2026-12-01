import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { Loader } from './Loader';

describe('<Loader />', () => {
  test('is a status with a default accessible name', () => {
    const { getByRole } = render(() => <Loader />);
    expect(getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  test('draws the three dots of the mark from bottom-left to top-right', () => {
    const { container } = render(() => <Loader label="Reading font" />);
    const dots = [...container.querySelectorAll('circle')].map((c) => [
      c.getAttribute('cx'),
      c.getAttribute('cy'),
    ]);
    expect(dots).toEqual([
      ['1', '3'],
      ['2', '2'],
      ['3', '1'],
    ]);
  });
});
