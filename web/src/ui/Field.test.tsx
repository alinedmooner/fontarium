import { fireEvent, render } from '@solidjs/testing-library';
import { describe, expect, test, vi } from 'vitest';

import { Select, TextField } from './Field';

describe('<Select />', () => {
  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
  ];

  test('is a labelled native select showing the current value', () => {
    const { getByLabelText } = render(() => (
      <Select label="Font" value="b" options={options} onChange={vi.fn()} />
    ));
    const select = getByLabelText('Font') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(select.value).toBe('b');
    expect(select.closest('.al-control')).toHaveClass('al-control--select');
  });

  test('reports the chosen value', () => {
    const onChange = vi.fn();
    const { getByLabelText } = render(() => (
      <Select label="Font" value="a" options={options} onChange={onChange} />
    ));
    fireEvent.change(getByLabelText('Font'), { target: { value: 'b' } });
    expect(onChange).toHaveBeenCalledWith('b');
  });
});

describe('<TextField />', () => {
  test('is a labelled input that reports what is typed', () => {
    const onInput = vi.fn();
    const { getByLabelText } = render(() => (
      <TextField label="Headline" value="Hello" onInput={onInput} />
    ));
    const input = getByLabelText('Headline') as HTMLInputElement;
    expect(input.value).toBe('Hello');
    fireEvent.input(input, { target: { value: 'Hi' } });
    expect(onInput).toHaveBeenCalledWith('Hi');
  });

  test('can be a multi-line text area with help text', () => {
    const { getByLabelText } = render(() => (
      <TextField label="Paragraph" value="" onInput={vi.fn()} multiline help="A few sentences." />
    ));
    const area = getByLabelText('Paragraph');
    expect(area.tagName).toBe('TEXTAREA');
    expect(area).toHaveAccessibleDescription('A few sentences.');
  });
});
