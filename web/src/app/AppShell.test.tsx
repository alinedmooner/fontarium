import { fireEvent, render } from '@solidjs/testing-library';
import { captureArtifact, expectNoDiagnostics } from '@solidjs/diagnostics';
import { describe, expect, test, vi } from 'vitest';

import { AppShell } from './AppShell';

const links = [
  { href: '/', label: 'Library' },
  { href: '/compare', label: 'Compare' },
];

function renderShell(overrides: { currentPath?: string; theme?: 'light' | 'dark' } = {}) {
  const onToggleTheme = vi.fn();
  const result = render(() => (
    <AppShell
      links={links}
      currentPath={overrides.currentPath ?? '/'}
      theme={overrides.theme ?? 'light'}
      onToggleTheme={onToggleTheme}
    >
      <main id="main">Content</main>
    </AppShell>
  ));
  return { ...result, onToggleTheme };
}

describe('<AppShell />', () => {
  test('starts with a skip link to the main content', () => {
    const { container } = renderShell();
    const first = container.querySelector('a');
    expect(first).toHaveClass('al-skip');
    expect(first).toHaveAttribute('href', '#main');
  });

  test('links home with the product name', () => {
    const { getByRole } = renderShell();
    const home = getByRole('link', { name: 'Fontarium home' });
    expect(home).toHaveAttribute('href', '/');
    expect(home.querySelector('svg [data-part="dot"]')).not.toBeNull();
  });

  test('lists the primary navigation and marks the current page', () => {
    const { getByRole } = renderShell({ currentPath: '/compare' });
    const nav = getByRole('navigation', { name: 'Primary' });
    expect(nav).toBeInTheDocument();
    expect(getByRole('link', { name: 'Compare' })).toHaveAttribute('aria-current', 'page');
    expect(getByRole('link', { name: 'Library' })).not.toHaveAttribute('aria-current');
  });

  test('offers the opposite theme and reports the toggle', () => {
    const { getByRole, onToggleTheme } = renderShell({ theme: 'light' });
    const toggle = getByRole('button', { name: 'Switch to dark theme' });
    fireEvent.click(toggle);
    expect(onToggleTheme).toHaveBeenCalledOnce();
  });

  test('renders the page and a footer crediting the studio', () => {
    const { getByText, getByRole } = renderShell({ theme: 'dark' });
    expect(getByText('Content')).toBeInTheDocument();
    expect(getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
    expect(getByRole('contentinfo')).toHaveTextContent('Alined Labs');
  });

  test('trips no Solid diagnostic', async () => {
    const { artifact } = await captureArtifact(
      () => {
        renderShell();
      },
      { scenario: 'app-shell' },
    );
    expectNoDiagnostics(artifact);
  });
});
