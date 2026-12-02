import { ArrowLeftRight, Trash2 } from 'lucide';
import { For, Show } from 'solid-js';

import { Button, IconButton } from '../../ui/Button';
import { Select } from '../../ui/Field';
import type { TypeSettingsState } from '../axes/type-settings';
import type { FontEntry } from '../library/font-entry';
import { styleOf } from '../scenarios/font-style';
import { SCENARIOS, scenarioById } from '../scenarios/registry';
import type { SampleText } from '../scenarios/sample-text';
import { Stage } from '../scenarios/Stage';
import { ExportImageButton } from '../export-image/ExportImageButton';
import { ShareButton } from '../share/ShareButton';
import { pairingName, swap, type Pairing, type SavedPairing } from './pairings';
import './pairings.css';

/** Props for {@link PairingsWorkbench}. */
export interface PairingsWorkbenchProps {
  /** Fonts to choose from. */
  fonts: readonly FontEntry[];
  /** The current pairing. */
  pairing: Pairing | undefined;
  /** Scenario to preview. */
  scenarioId: string | undefined;
  /** Sample text. */
  text: SampleText;
  /** Each font's saved axis and feature settings. */
  typeSettings: TypeSettingsState;
  /** Saved pairings, newest first. */
  saved: readonly SavedPairing[];
  /** Asks for another pairing. */
  onPairingChange: (pairing: Pairing) => void;
  /** Asks for another scenario. */
  onScenarioChange: (id: string) => void;
  /** Saves the current pairing. */
  onSave: (pairing: Pairing) => void;
  /** Removes a saved pairing. */
  onRemove: (id: string) => void;
  /** Creates a private share link; the button shows only when given. */
  onShare?: () => Promise<string>;
  /** Saves the stage as an image; the button shows only when given. */
  onExportImage?: (node: HTMLElement) => Promise<void>;
}

/**
 * Pairings: a heading, a body and an optional accent font set together in
 * one layout, with saved combinations to come back to. Presentational.
 *
 * @param props - See {@link PairingsWorkbenchProps}.
 */
export function PairingsWorkbench(props: PairingsWorkbenchProps) {
  const find = (id: string | undefined) => props.fonts.find((font) => font.id === id);
  let stageArea: HTMLDivElement | undefined;
  const nameOf = (id: string) => find(id)?.name;
  const options = () => props.fonts.map((font) => ({ value: font.id, label: font.name }));
  const styleFor = (font: FontEntry) => styleOf(font, props.typeSettings.of(font.id, font.info));
  const scenario = () => scenarioById(props.scenarioId);

  return (
    <Show
      when={props.fonts.length > 0 && props.pairing}
      fallback={
        <p class="muted pairings__empty">
          Pairing needs fonts. <a href="/">Add fonts in the library</a>
        </p>
      }
    >
      {(pairing) => {
        /** The stage fonts, when the heading and body fonts both exist. */
        const stageFonts = () => {
          const heading = find(pairing().heading);
          const body = find(pairing().body);
          const accent = find(pairing().accent);
          if (!heading || !body) return undefined;
          return {
            heading: styleFor(heading),
            body: styleFor(body),
            accent: accent ? styleFor(accent) : undefined,
          };
        };
        const change = (next: Pairing) => {
          const { accent: nextAccent, ...rest } = next;
          props.onPairingChange(nextAccent ? { ...rest, accent: nextAccent } : rest);
        };
        return (
          <div class="pairings">
            <div class="pairings__controls">
              <Select
                label="Heading"
                value={pairing().heading}
                options={options()}
                onChange={(id) => {
                  change({ ...pairing(), heading: id });
                }}
              />
              <IconButton
                class="pairings__swap"
                icon={ArrowLeftRight}
                label="Swap heading and body"
                variant="secondary"
                onClick={() => {
                  change(swap(pairing()));
                }}
              />
              <Select
                label="Body"
                value={pairing().body}
                options={options()}
                onChange={(id) => {
                  change({ ...pairing(), body: id });
                }}
              />
              <Select
                label="Accent"
                value={pairing().accent ?? ''}
                options={[{ value: '', label: 'Same as body' }, ...options()]}
                onChange={(id) => {
                  change({ ...pairing(), accent: id || undefined });
                }}
              />
              <Select
                label="Layout"
                value={scenario().id}
                options={SCENARIOS.map((entry) => ({ value: entry.id, label: entry.label }))}
                onChange={(id) => {
                  props.onScenarioChange(id);
                }}
              />
              <Button
                class="pairings__save"
                variant="secondary"
                onClick={() => {
                  props.onSave(pairing());
                }}
              >
                Save pairing
              </Button>
            </div>

            <Show when={props.onShare}>{(onShare) => <ShareButton onShare={onShare()} />}</Show>
            <Show when={props.onExportImage}>
              {(onExportImage) => (
                <div class="workbench__export">
                  <ExportImageButton
                    target={() => stageArea?.querySelector<HTMLElement>('.stage') ?? undefined}
                    onExport={onExportImage()}
                  />
                </div>
              )}
            </Show>
            <div ref={stageArea}>
              <Show when={stageFonts()}>
                {(fonts) => <Stage scenario={scenario()} fonts={fonts()} text={props.text} />}
              </Show>
            </div>

            <Show when={props.saved.length > 0}>
              <section class="pairings__saved" aria-label="Saved pairings">
                <h2 class="pairings__title">Saved pairings</h2>
                <ul class="pairings__list">
                  <For each={props.saved}>
                    {(saved) => {
                      const name = () => pairingName(saved, nameOf);
                      return (
                        <li class="pairings__item">
                          <button
                            type="button"
                            class="pairings__open"
                            aria-label={`Open ${name()}`}
                            onClick={() => {
                              change({
                                heading: saved.heading,
                                body: saved.body,
                                accent: saved.accent,
                              });
                            }}
                          >
                            {name()}
                          </button>
                          <IconButton
                            icon={Trash2}
                            size="sm"
                            label={`Remove ${name()}`}
                            onClick={() => {
                              props.onRemove(saved.id);
                            }}
                          />
                        </li>
                      );
                    }}
                  </For>
                </ul>
              </section>
            </Show>
          </div>
        );
      }}
    </Show>
  );
}
