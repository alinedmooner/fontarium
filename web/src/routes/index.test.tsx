import { fireEvent, render, waitFor } from '@solidjs/testing-library';
import { captureArtifact, expectNoDiagnostics } from '@solidjs/diagnostics';
import { createRoot } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { FontLibraryContext } from '../features/library/context';
import { fakeHash, fakeLoader, fakeParser, file } from '../features/library/fakes';
import { createFontEntry } from '../features/library/font-entry';
import { META_VERSION, createFontLibrary, type StoredFont } from '../features/library/library';
import { fontInfo } from '../features/library/test-fonts';
import { createMemoryWorkspaceStore, type WorkspaceStore } from '../platform/workspace-store';
import Library from './index';

function renderLibrary(store?: WorkspaceStore<StoredFont>) {
  const library = createRoot(() =>
    createFontLibrary({ parser: fakeParser(), loader: fakeLoader(), hash: fakeHash, store }),
  );
  return render(() => (
    <FontLibraryContext value={library}>
      <Library />
    </FontLibraryContext>
  ));
}

describe('Library page', () => {
  test('says what the tool does in its only h1', () => {
    const { getAllByRole, getByText } = renderLibrary();
    const headings = getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Preview your own fonts.');
    expect(getByText(/they stay in your browser/i)).toBeInTheDocument();
  });

  test('renders inside the main landmark targeted by the skip link', () => {
    const { getByRole } = renderLibrary();
    expect(getByRole('main')).toHaveAttribute('id', 'main');
  });

  test('starts empty', () => {
    const { getByText } = renderLibrary();
    expect(getByText('No fonts yet.')).toBeInTheDocument();
  });

  test('lists fonts once they are chosen, and reports files it cannot read', async () => {
    const { getByLabelText, findByText, getByRole, queryByText } = renderLibrary();
    fireEvent.change(getByLabelText('Choose fonts'), {
      target: { files: [file('a.ttf', 'Alpha'), file('notes.pdf', 'bad')] },
    });
    expect(await findByText('Alpha')).toHaveClass('al-card__title');
    await waitFor(() => {
      expect(getByRole('alert')).toHaveTextContent('notes.pdf');
    });
    expect(queryByText('No fonts yet.')).toBeNull();
  });

  test('restores the fonts saved in this browser', async () => {
    const store = createMemoryWorkspaceStore<StoredFont>();
    await store.saveFont({
      id: 'id-Saved',
      metaVersion: META_VERSION,
      bytes: new TextEncoder().encode('Saved').buffer,
      entry: createFontEntry({
        id: 'id-Saved',
        fileName: 'saved.ttf',
        size: 5,
        info: fontInfo({ family: 'Saved', fullName: 'Saved Regular' }),
        addedAt: 1,
      }),
    });
    const { findByText, queryByText } = renderLibrary(store);
    expect(await findByText('Saved')).toHaveClass('al-card__title');
    expect(queryByText('No fonts yet.')).toBeNull();
  });

  test('trips no Solid diagnostic', async () => {
    const { artifact } = await captureArtifact(
      () => {
        renderLibrary();
      },
      { scenario: 'library-render' },
    );
    expectNoDiagnostics(artifact);
  });
});
