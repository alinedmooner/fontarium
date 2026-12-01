import { render } from '@solidjs/testing-library';
import { captureArtifact, expectNoDiagnostics } from '@solidjs/diagnostics';
import { describe, expect, test } from 'vitest';

import Home from './index';

describe('<Home />', () => {
  test('names the product in its only h1', () => {
    const { getAllByRole } = render(() => <Home />);
    const headings = getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Fontarium');
  });

  test('says what the tool does in one sentence', () => {
    const { getByText } = render(() => <Home />);
    expect(getByText(/preview your own fonts in real layouts/i)).toBeInTheDocument();
  });

  test('renders inside the main landmark targeted by the skip link', () => {
    const { getByRole } = render(() => <Home />);
    expect(getByRole('main')).toHaveAttribute('id', 'main');
  });

  test('trips no Solid diagnostic', async () => {
    const { artifact } = await captureArtifact(
      () => {
        render(() => <Home />);
      },
      { scenario: 'home-render' },
    );
    expectNoDiagnostics(artifact);
  });
});
