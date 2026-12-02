import { For, Show, createSignal, createUniqueId } from 'solid-js';

import { Tag } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Select } from '../../ui/Field';
import type { TypeSettingsState } from '../axes/type-settings';
import type { FontEntry } from '../library/font-entry';
import { SCENARIOS, scenarioById } from '../scenarios/registry';
import type { SampleText } from '../scenarios/sample-text';
import { Stage } from '../scenarios/Stage';
import { ExportImageButton } from '../export-image/ExportImageButton';
import { ShareButton } from '../share/ShareButton';
import { compareStyle, sharedAxes, toggleSelection } from './compare';
import '../axes/axes.css';
import './compare.css';

/** A compared font and the style it is shown with. */
export interface ComparedStyle {
  /** Library id (content hash). */
  id: string;
  /** `font-variation-settings` value. */
  variation: string;
  /** `font-feature-settings` value. */
  features: string;
}

/** Props for {@link CompareWorkbench}. */
export interface CompareWorkbenchProps {
  /** Every font in the library. */
  fonts: readonly FontEntry[];
  /** Ids of the compared fonts, in pick order. */
  selected: readonly string[];
  /** Scenario shown for every font. */
  scenarioId: string | undefined;
  /** Sample text shared by every preview. */
  text: SampleText;
  /** Each font's saved axis and feature settings. */
  typeSettings: TypeSettingsState;
  /** Asks for another selection. */
  onSelectionChange: (selected: string[]) => void;
  /** Asks for another scenario. */
  onScenarioChange: (id: string) => void;
  /**
   * Creates a private share link from the compared fonts' effective styles
   * (own settings plus shared axes). The button shows only when given.
   */
  onShare?: (fonts: ComparedStyle[]) => Promise<string>;
  /** Saves the comparison as an image; the button shows only when given. */
  onExportImage?: (node: HTMLElement) => Promise<void>;
}

/**
 * Side-by-side comparison: the same layout and text in several fonts, with
 * shared axis sliders that move every font at once. Presentational, apart
 * from the shared axis values, which are view state.
 *
 * @param props - See {@link CompareWorkbenchProps}.
 */
export function CompareWorkbench(props: CompareWorkbenchProps) {
  let grid: HTMLUListElement | undefined;
  const base = createUniqueId();
  const [shared, setShared] = createSignal<Record<string, number>>({});
  const scenario = () => scenarioById(props.scenarioId);
  const compared = () =>
    props.selected
      .map((id) => props.fonts.find((font) => font.id === id))
      .filter((font): font is FontEntry => font !== undefined);
  const axes = () => sharedAxes(compared());

  return (
    <Show
      when={props.fonts.length >= 2}
      fallback={
        <p class="muted compare__empty">
          Comparing needs at least two fonts. <a href="/">Add fonts in the library</a>
        </p>
      }
    >
      <div class="compare">
        <div class="compare__controls">
          <div class="compare__fonts">
            <span class="al-field__label">Fonts</span>
            <div class="al-cluster">
              <For each={props.fonts}>
                {(font) => (
                  <Tag
                    small
                    selected={props.selected.includes(font.id)}
                    onSelectedChange={() => {
                      props.onSelectionChange(toggleSelection(props.selected, font.id));
                    }}
                  >
                    {font.name}
                  </Tag>
                )}
              </For>
            </div>
          </div>
          <Select
            label="Layout"
            value={scenario().id}
            options={SCENARIOS.map((entry) => ({ value: entry.id, label: entry.label }))}
            onChange={(id) => {
              props.onScenarioChange(id);
            }}
          />
          <Show when={axes().length > 0}>
            <div class="compare__axes">
              <For each={axes()}>
                {(axis) => {
                  const id = `${base}-${axis.tag}`;
                  const value = () => shared()[axis.tag] ?? axis.default;
                  return (
                    <div class="axis">
                      <div class="axis__head">
                        <label for={id} class="axis__label">
                          {axis.name}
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
                        step={axis.max - axis.min > 20 ? 1 : 0.1}
                        value={value()}
                        onInput={(event) => {
                          const next = Number(event.currentTarget.value);
                          setShared((current) => ({ ...current, [axis.tag]: next }));
                        }}
                      />
                    </div>
                  );
                }}
              </For>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShared({});
                }}
              >
                Use each font's own settings
              </Button>
            </div>
          </Show>
        </div>

        <Show
          when={compared().length >= 2}
          fallback={<p class="muted compare__empty">Choose two or more fonts to compare.</p>}
        >
          <Show when={props.onShare}>
            {(onShare) => (
              <ShareButton
                onShare={() =>
                  onShare()(
                    compared().map((font) => {
                      const style = compareStyle(
                        font,
                        props.typeSettings.of(font.id, font.info),
                        shared(),
                      );
                      return {
                        id: font.id,
                        variation: style.variation ?? 'normal',
                        features: style.features ?? 'normal',
                      };
                    }),
                  )
                }
              />
            )}
          </Show>
          <Show when={props.onExportImage}>
            {(onExportImage) => (
              <div class="workbench__export">
                <ExportImageButton target={() => grid} onExport={onExportImage()} />
              </div>
            )}
          </Show>
          <ul class="compare__grid" ref={grid}>
            <For each={compared()}>
              {(font) => {
                const style = () =>
                  compareStyle(font, props.typeSettings.of(font.id, font.info), shared());
                return (
                  <li class="compare__item">
                    <p class="compare__name">{font.name}</p>
                    <Stage
                      label={`${font.name} · ${scenario().label}`}
                      scenario={scenario()}
                      fonts={{ heading: style(), body: style() }}
                      text={props.text}
                    />
                  </li>
                );
              }}
            </For>
          </ul>
        </Show>
      </div>
    </Show>
  );
}
