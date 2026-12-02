import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { GalleryView } from './GalleryView';

describe('<GalleryView />', () => {
  test('shows each public font in its own face with its licence', () => {
    const { getByRole, getByText } = render(() => (
      <GalleryView
        fonts={[
          { id: 'f1', family: 'Alpha', style: 'Bold', license: 'ofl', woff2Url: '/files/a.woff2' },
        ]}
        familyOf={() => 'fx-gallery-a'}
      />
    ));
    expect(getByRole('heading', { name: 'Alpha Bold' })).toBeInTheDocument();
    expect(getByText('OFL')).toBeInTheDocument();
    const specimen = getByText('The quick brown fox jumps over the lazy dog.');
    expect(specimen.style.fontFamily).toContain('fx-gallery-a');
  });

  test('says when nothing is published yet', () => {
    const { getByText } = render(() => <GalleryView fonts={[]} familyOf={() => ''} />);
    expect(getByText('Nothing is published yet.')).toBeInTheDocument();
  });
});
