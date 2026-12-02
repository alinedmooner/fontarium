import { fireEvent, render, waitFor } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { CssExport } from './CssExport';

describe('<CssExport />', () => {
  test('shows the CSS and copies it', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const { getByRole, getByText } = render(() => <CssExport css={'.a {\n  color: red;\n}'} />);
    expect(getByRole('region', { name: 'CSS' })).toHaveTextContent('.a {');
    fireEvent.click(getByRole('button', { name: 'Copy CSS' }));
    expect(writeText).toHaveBeenCalledWith('.a {\n  color: red;\n}');
    await waitFor(() => {
      expect(getByText('Copied')).toBeInTheDocument();
    });
    writeText.mockRestore();
  });

  test('reminds where the files go', () => {
    const { getByText } = render(() => <CssExport css="" />);
    expect(
      getByText(/Put the WOFF2 files in a fonts folder next to this stylesheet/),
    ).toBeInTheDocument();
  });
});
