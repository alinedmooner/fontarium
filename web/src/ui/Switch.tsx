import { Show } from 'solid-js';

import { cx } from './cx';

/** Props for {@link Switch}. */
export interface SwitchProps {
  /** Visible label; also the accessible name. */
  label: string;
  /** Optional line under the label. */
  description?: string;
  /** Current state. */
  checked: boolean;
  /** Receives the next state when the user toggles. */
  onCheckedChange: (checked: boolean) => void;
  /** Compact size. */
  small?: boolean;
  /** Disables the switch. */
  disabled?: boolean;
  /** Extra classes. */
  class?: string;
}

/**
 * On/off toggle for settings that apply immediately. State lives in the native
 * checkbox (`role="switch"`), styled from `:checked`.
 *
 * @param props - See {@link SwitchProps}.
 */
export function Switch(props: SwitchProps) {
  return (
    <label
      class={cx(
        'al-switch',
        props.small && 'al-switch--sm',
        props.disabled && 'al-switch--disabled',
        props.class,
      )}
    >
      <input
        type="checkbox"
        role="switch"
        checked={props.checked}
        disabled={props.disabled}
        onChange={(event) => {
          props.onCheckedChange(event.currentTarget.checked);
        }}
      />
      <span class="al-switch__track" aria-hidden="true">
        <span class="al-switch__thumb" />
      </span>
      <span class="al-switch__label">{props.label}</span>
      <Show when={props.description}>
        {(description) => <span class="al-switch__desc">{description()}</span>}
      </Show>
    </label>
  );
}
