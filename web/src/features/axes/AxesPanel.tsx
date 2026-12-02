import { For, Show, createUniqueId } from 'solid-js';

import type { FontInfo, NamedInstance } from '../../platform/font-meta/parser';
import { Tag } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { axisStep, matchingInstance, userFeatures, type TypeSettings } from './settings';
import './axes.css';

/** Props for {@link AxesPanel}. */
export interface AxesPanelProps {
  /** Font metadata. */
  info: FontInfo;
  /** Current settings. */
  settings: TypeSettings;
  /** Moves an axis. */
  onAxis: (tag: string, value: number) => void;
  /** Applies a named instance. */
  onInstance: (instance: NamedInstance) => void;
  /** Turns a feature on or off. */
  onFeature: (tag: string, on: boolean) => void;
  /** Restores the defaults. */
  onReset: () => void;
}

/**
 * Controls for one font: a slider per visible variation axis, its named
 * instances and its OpenType features. Presentational.
 *
 * @param props - See {@link AxesPanelProps}.
 */
export function AxesPanel(props: AxesPanelProps) {
  const base = createUniqueId();
  const visibleAxes = () => props.info.axes.filter((axis) => !axis.hidden);
  const current = () => matchingInstance(props.info, props.settings);

  return (
    <div class="axes-panel">
      <div class="axes-panel__group">
        <h2 class="axes-panel__title">Axes</h2>
        <Show
          when={visibleAxes().length > 0}
          fallback={<p class="muted axes-panel__note">This font has no variation axes.</p>}
        >
          <For each={visibleAxes()}>
            {(axis) => {
              const id = `${base}-${axis.tag}`;
              const value = () => props.settings.axes[axis.tag] ?? axis.default;
              return (
                <div class="axis">
                  <div class="axis__head">
                    <label for={id} class="axis__label">
                      {axis.name ?? axis.tag}
                    </label>
                    <output for={id} class="axis__value">
                      {value()}
                    </output>
                  </div>
                  <input
                    id={id}
                    class="axis__slider"
                    type="range"
                    min={axis.min}
                    max={axis.max}
                    step={axisStep(axis)}
                    value={value()}
                    onInput={(event) => {
                      props.onAxis(axis.tag, Number(event.currentTarget.value));
                    }}
                  />
                  <div class="axis__range" aria-hidden="true">
                    <span>{axis.min}</span>
                    <span class="axis__tag">{axis.tag}</span>
                    <span>{axis.max}</span>
                  </div>
                </div>
              );
            }}
          </For>
        </Show>
      </div>

      <Show when={props.info.instances.length > 0}>
        <div class="axes-panel__group">
          <h2 class="axes-panel__title">Named instances</h2>
          <div class="al-cluster">
            <For each={props.info.instances}>
              {(instance) => (
                <Tag
                  small
                  selected={current()?.name === instance.name}
                  onSelectedChange={() => {
                    props.onInstance(instance);
                  }}
                >
                  {instance.name}
                </Tag>
              )}
            </For>
          </div>
        </div>
      </Show>

      <Show when={userFeatures(props.info).length > 0}>
        <div class="axes-panel__group">
          <h2 class="axes-panel__title">OpenType features</h2>
          <div class="al-cluster">
            <For each={userFeatures(props.info)}>
              {(feature) => {
                const on = () => props.settings.features[feature.tag] ?? feature.onByDefault;
                return (
                  <span title={feature.tag}>
                    <Tag
                      small
                      selected={on()}
                      onSelectedChange={(next) => {
                        props.onFeature(feature.tag, next);
                      }}
                    >
                      {feature.label}
                    </Tag>
                  </span>
                );
              }}
            </For>
          </div>
        </div>
      </Show>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          props.onReset();
        }}
      >
        Reset settings
      </Button>
    </div>
  );
}
