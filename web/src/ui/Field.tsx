import { ChevronDown } from 'lucide';
import { For, Show, createUniqueId } from 'solid-js';

import { Icon } from './Icon';

/** One choice of a {@link Select}. */
export interface SelectOption {
  /** Submitted value. */
  value: string;
  /** Visible text. */
  label: string;
}

/** Props for {@link Select}. */
export interface SelectProps {
  /** Visible label; also the accessible name. */
  label: string;
  /** Selected value. */
  value: string;
  /** Choices, in order. */
  options: readonly SelectOption[];
  /** Receives the chosen value. */
  onChange: (value: string) => void;
  /** Compact control. */
  small?: boolean;
  /** Extra classes on the field. */
  class?: string;
}

/**
 * Labelled native select in the design system's control frame. Native, so the
 * platform handles keyboard, touch and screen readers.
 *
 * @param props - See {@link SelectProps}.
 */
export function Select(props: SelectProps) {
  const id = createUniqueId();
  return (
    <div class={['al-field', props.class]}>
      <label class="al-field__label" for={id}>
        {props.label}
      </label>
      <div class={['al-control', 'al-control--select', { 'al-control--sm': props.small }]}>
        <select
          id={id}
          value={props.value}
          onChange={(event) => {
            props.onChange(event.currentTarget.value);
          }}
        >
          <For each={props.options}>
            {(option) => <option value={option.value}>{option.label}</option>}
          </For>
        </select>
        <Icon icon={ChevronDown} class="al-control__chevron" />
      </div>
    </div>
  );
}

/** Props for {@link TextField}. */
export interface TextFieldProps {
  /** Visible label; also the accessible name. */
  label: string;
  /** Current text. */
  value: string;
  /** Receives the text on every keystroke. */
  onInput: (value: string) => void;
  /** Renders a text area. */
  multiline?: boolean;
  /** Rows of the text area. Defaults to 4. */
  rows?: number;
  /** One short sentence under the control, linked with `aria-describedby`. */
  help?: string;
  /** Extra classes on the field. */
  class?: string;
}

/**
 * Labelled text input or text area in the design system's control frame.
 *
 * @param props - See {@link TextFieldProps}.
 */
export function TextField(props: TextFieldProps) {
  const id = createUniqueId();
  const helpId = `${id}-help`;
  const onInput = (event: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => {
    props.onInput(event.currentTarget.value);
  };
  return (
    <div class={['al-field', props.class]}>
      <label class="al-field__label" for={id}>
        {props.label}
      </label>
      <div class={['al-control', { 'al-control--multiline': props.multiline }]}>
        <Show
          when={props.multiline}
          fallback={
            <input
              id={id}
              type="text"
              value={props.value}
              aria-describedby={props.help ? helpId : undefined}
              onInput={onInput}
            />
          }
        >
          <textarea
            id={id}
            rows={props.rows ?? 4}
            value={props.value}
            aria-describedby={props.help ? helpId : undefined}
            onInput={onInput}
          />
        </Show>
      </div>
      <Show when={props.help}>
        {(help) => (
          <div class="al-field__help" id={helpId}>
            {help()}
          </div>
        )}
      </Show>
    </div>
  );
}
