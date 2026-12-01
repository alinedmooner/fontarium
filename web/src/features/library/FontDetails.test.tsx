import { render } from '@solidjs/testing-library';
import { describe, expect, test } from 'vitest';

import { createFontEntry } from './font-entry';
import { FontDetails } from './FontDetails';
import { fontInfo } from './test-fonts';

const variable = fontInfo({
  family: 'Cantarell',
  fullName: 'Cantarell Regular',
  designer: 'Dave Crossland',
  isVariable: true,
  axes: [{ tag: 'wght', name: 'Weight', min: 100, default: 400, max: 800, hidden: false }],
  instances: [
    { name: 'Thin', coordinates: { wght: 100 } },
    { name: 'Bold', coordinates: { wght: 700 } },
  ],
  features: ['liga', 'ss01', 'tnum'],
});

const font = createFontEntry({
  id: 'abcdef1234567890',
  fileName: 'Cantarell-VF.otf',
  size: 166_072,
  info: variable,
  addedAt: 1,
});

describe('<FontDetails />', () => {
  test('titles the page with the font name in its only h1', () => {
    const { getAllByRole } = render(() => <FontDetails font={font} />);
    const headings = getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Cantarell Regular');
  });

  test('lists names, file and licence facts', () => {
    const { getByText } = render(() => <FontDetails font={font} />);
    expect(getByText('Designer').nextElementSibling).toHaveTextContent('Dave Crossland');
    expect(getByText('File').nextElementSibling).toHaveTextContent('Cantarell-VF.otf · 162.2 KB');
    expect(getByText('Licence').nextElementSibling).toHaveTextContent('SIL Open Font License');
    expect(getByText('Embedding').nextElementSibling).toHaveTextContent('Installable');
  });

  test('tabulates the variation axes', () => {
    const { getByRole } = render(() => <FontDetails font={font} />);
    const table = getByRole('table', { name: 'Variation axes' });
    expect(table).toHaveTextContent('wght');
    expect(table).toHaveTextContent('Weight');
    expect(table).toHaveTextContent('800');
  });

  test('lists named instances and OpenType features', () => {
    const { getByRole } = render(() => <FontDetails font={font} />);
    const instances = getByRole('list', { name: 'Named instances' });
    expect(instances).toHaveTextContent('Thin');
    expect(instances).toHaveTextContent('Bold');
    const features = getByRole('list', { name: 'OpenType features' });
    expect(features).toHaveTextContent('ss01');
  });

  test('shows coverage per Unicode block', () => {
    const { getByRole } = render(() => <FontDetails font={font} />);
    const coverage = getByRole('list', { name: 'Character coverage' });
    expect(coverage).toHaveTextContent('Basic Latin');
    expect(coverage).toHaveTextContent('95 / 95');
  });
});
