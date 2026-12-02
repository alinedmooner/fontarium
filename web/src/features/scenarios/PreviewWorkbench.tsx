import { For, Show } from 'solid-js';

import { Button } from '../../ui/Button';
import { ExportImageButton } from '../export-image/ExportImageButton';
import { Select, TextField } from '../../ui/Field';
import { Tabs } from '../../ui/Tabs';
import { AxesPanel } from '../axes/AxesPanel';
import type { TypeSettingsState } from '../axes/type-settings';
import type { FontEntry } from '../library/font-entry';
import { styleOf } from './font-style';
import { SCENARIOS, scenarioById } from './registry';
import type { SampleText } from './sample-text';
import { Stage } from './Stage';
import './scenarios.css';

/** Props for {@link PreviewWorkbench}. */
export interface PreviewWorkbenchProps {
  /** Fonts to choose from. */
  fonts: readonly FontEntry[];
  /** Axis and feature settings per font. */
  typeSettings: TypeSettingsState;
  /** Requested font id; the first font when missing or unknown. */
  fontId: string | undefined;
  /** Requested scenario id; the first scenario when missing or unknown. */
  scenarioId: string | undefined;
  /** Sample text shared by every scenario. */
  text: SampleText;
  /** Asks for another font. */
  onFontChange: (id: string) => void;
  /** Asks for another scenario. */
  onScenarioChange: (id: string) => void;
  /** Changes part of the sample text. */
  onTextChange: (changes: Partial<SampleText>) => void;
  /** Restores the default sample text. */
  onTextReset: () => void;
  /** Saves the stage as an image; the button shows only when given. */
  onExportImage?: (node: HTMLElement) => Promise<void>;
}

/**
 * Preview workbench: pick a font and a scenario, edit the sample text, see the
 * result. Presentational; the route owns URL state and persistence.
 *
 * @param props - See {@link PreviewWorkbenchProps}.
 */
export function PreviewWorkbench(props: PreviewWorkbenchProps) {
  const font = () => props.fonts.find((entry) => entry.id === props.fontId) ?? props.fonts[0];
  const scenario = () => scenarioById(props.scenarioId);
  const settingsOf = (entry: FontEntry) => props.typeSettings.of(entry.id, entry.info);
  let main: HTMLDivElement | undefined;

  return (
    <Show
      when={font()}
      fallback={
        <p class="muted workbench__empty">
          There is nothing to preview yet. <a href="/">Add fonts in the library</a>
        </p>
      }
    >
      {(current) => (
        <div class="workbench">
          <div class="workbench__controls">
            <Select
              class="workbench__font"
              label="Font"
              value={current().id}
              options={props.fonts.map((entry) => ({ value: entry.id, label: entry.name }))}
              onChange={(id) => {
                props.onFontChange(id);
              }}
            />
            <TextField
              class="workbench__headline"
              label="Headline"
              value={props.text.headline}
              onInput={(headline) => {
                props.onTextChange({ headline });
              }}
            />
            <TextField
              class="workbench__paragraph"
              label="Paragraph"
              multiline
              rows={3}
              value={props.text.paragraph}
              onInput={(paragraph) => {
                props.onTextChange({ paragraph });
              }}
            />
            <Button
              class="workbench__reset"
              variant="ghost"
              size="sm"
              onClick={() => {
                props.onTextReset();
              }}
            >
              Reset text
            </Button>
            <Show when={props.onExportImage}>
              {(onExportImage) => (
                <ExportImageButton
                  target={() => main?.querySelector<HTMLElement>('.stage') ?? undefined}
                  onExport={onExportImage()}
                />
              )}
            </Show>
          </div>
          <div class="workbench__body">
            <div class="workbench__main" ref={main}>
              <Tabs
                value={scenario().id}
                label="Scenario"
                onChange={(id) => {
                  props.onScenarioChange(id);
                }}
              >
                <Tabs.List>
                  <For each={SCENARIOS}>
                    {(entry) => <Tabs.Tab value={entry.id}>{entry.label}</Tabs.Tab>}
                  </For>
                </Tabs.List>
                <For each={SCENARIOS}>
                  {(entry) => (
                    <Tabs.Panel value={entry.id} class="workbench__panel">
                      <p class="muted workbench__description">{entry.description}</p>
                      <Stage
                        scenario={entry}
                        fonts={{
                          heading: styleOf(current(), settingsOf(current())),
                          body: styleOf(current(), settingsOf(current())),
                        }}
                        text={props.text}
                      />
                    </Tabs.Panel>
                  )}
                </For>
              </Tabs>
            </div>
            <aside class="workbench__aside" aria-label="Type settings">
              <AxesPanel
                info={current().info}
                settings={settingsOf(current())}
                onAxis={(tag, value) => {
                  props.typeSettings.setAxis(current().id, current().info, tag, value);
                }}
                onInstance={(instance) => {
                  props.typeSettings.applyInstance(current().id, current().info, instance);
                }}
                onFeature={(tag, on) => {
                  props.typeSettings.setFeature(current().id, current().info, tag, on);
                }}
                onReset={() => {
                  props.typeSettings.reset(current().id);
                }}
              />
            </aside>
          </div>
        </div>
      )}
    </Show>
  );
}
