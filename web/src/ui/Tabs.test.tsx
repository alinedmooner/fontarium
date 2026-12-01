import { fireEvent, render } from '@solidjs/testing-library';
import { createSignal, flush } from 'solid-js';
import { describe, expect, test } from 'vitest';

import { Tabs } from './Tabs';

function Fixture() {
  const [value, setValue] = createSignal('hero');
  return (
    <Tabs value={value()} onChange={setValue} label="Scenario">
      <Tabs.List>
        <Tabs.Tab value="hero">Hero</Tabs.Tab>
        <Tabs.Tab value="body">Body</Tabs.Tab>
        <Tabs.Tab value="cards" disabled>
          Cards
        </Tabs.Tab>
        <Tabs.Tab value="carousel">Carousel</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="hero">Hero panel</Tabs.Panel>
      <Tabs.Panel value="body">Body panel</Tabs.Panel>
      <Tabs.Panel value="carousel">Carousel panel</Tabs.Panel>
    </Tabs>
  );
}

describe('<Tabs />', () => {
  test('exposes a labelled tablist with the current tab selected', () => {
    const { getByRole } = render(() => <Fixture />);
    expect(getByRole('tablist', { name: 'Scenario' })).toHaveClass('al-tabs');
    const hero = getByRole('tab', { name: 'Hero' });
    expect(hero).toHaveAttribute('aria-selected', 'true');
    expect(hero).toHaveAttribute('tabindex', '0');
    expect(getByRole('tab', { name: 'Body' })).toHaveAttribute('tabindex', '-1');
  });

  test('shows only the selected panel, linked to its tab', () => {
    const { getByRole, queryByText } = render(() => <Fixture />);
    const panel = getByRole('tabpanel');
    expect(panel).toHaveTextContent('Hero panel');
    expect(panel).toHaveAttribute('aria-labelledby', getByRole('tab', { name: 'Hero' }).id);
    expect(queryByText('Body panel')).toBeNull();
  });

  test('selects a tab on click', () => {
    const { getByRole } = render(() => <Fixture />);
    fireEvent.click(getByRole('tab', { name: 'Body' }));
    flush();
    expect(getByRole('tab', { name: 'Body' })).toHaveAttribute('aria-selected', 'true');
    expect(getByRole('tabpanel')).toHaveTextContent('Body panel');
  });

  test('moves with arrow keys, skipping disabled tabs and wrapping around', () => {
    const { getByRole } = render(() => <Fixture />);
    fireEvent.keyDown(getByRole('tab', { name: 'Hero' }), { key: 'ArrowRight' });
    flush();
    expect(getByRole('tab', { name: 'Body' })).toHaveAttribute('aria-selected', 'true');
    expect(getByRole('tab', { name: 'Body' })).toHaveFocus();

    fireEvent.keyDown(getByRole('tab', { name: 'Body' }), { key: 'ArrowRight' });
    flush();
    expect(getByRole('tab', { name: 'Carousel' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(getByRole('tab', { name: 'Carousel' }), { key: 'ArrowRight' });
    flush();
    expect(getByRole('tab', { name: 'Hero' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(getByRole('tab', { name: 'Hero' }), { key: 'ArrowLeft' });
    flush();
    expect(getByRole('tab', { name: 'Carousel' })).toHaveAttribute('aria-selected', 'true');
  });
});
