import { For, Show } from 'solid-js';

import { Select } from '../../ui/Field';
import { CssExport } from '../export-css/CssExport';
import { DEFAULT_RATIO, RATIOS, ratioById, scaleCss, typeScale } from './scale';
import './typescale.css';

/** A font the scale can be set in. */
export interface ScaleFont {
  /** Library id. */
  id: string;
  /** Family and style. */
  name: string;
  /** CSS family it is registered under. */
  cssFamily: string;
}

/** Props for {@link TypeScaleView}. */
export interface TypeScaleViewProps {
  /** Fonts to choose from. */
  fonts: readonly ScaleFont[];
  /** Chosen font; the first when missing or unknown. */
  fontId: string | undefined;
  /** Base size in pixels. */
  base: number;
  /** Chosen ratio id; major third when unknown. */
  ratioId: string | undefined;
  /** Asks for another font. */
  onFontChange: (id: string) => void;
  /** Asks for another base size. */
  onBaseChange: (base: number) => void;
  /** Asks for another ratio. */
  onRatioChange: (id: string) => void;
}

/** Base sizes offered, in pixels. */
const BASES = [14, 15, 16, 17, 18, 20] as const;

/** Sample set at every step. */
const SAMPLE = 'Type that carries the page.';

/**
 * Type scale tool: a modular scale from a base size and a ratio, set in one
 * of your fonts, with its CSS. Presentational; the route owns the state.
 *
 * @param props - See {@link TypeScaleViewProps}.
 */
export function TypeScaleView(props: TypeScaleViewProps) {
  const font = () => props.fonts.find((entry) => entry.id === props.fontId) ?? props.fonts[0];
  const ratio = () => ratioById(props.ratioId) ?? DEFAULT_RATIO;
  const steps = () => typeScale({ base: props.base, ratio: ratio().value, from: -2, to: 5 });

  return (
    <Show
      when={font()}
      fallback={
        <p class="muted">
          There is nothing to set yet. <a href="/">Add fonts in the library</a>
        </p>
      }
    >
      {(current) => (
        <div class="typescale">
          <div class="typescale__controls">
            <Select
              label="Font"
              value={current().id}
              options={props.fonts.map((entry) => ({ value: entry.id, label: entry.name }))}
              onChange={(id) => {
                props.onFontChange(id);
              }}
            />
            <Select
              label="Base size"
              value={String(props.base)}
              options={BASES.map((base) => ({ value: String(base), label: `${String(base)} px` }))}
              onChange={(value) => {
                props.onBaseChange(Number(value));
              }}
            />
            <Select
              label="Ratio"
              value={ratio().id}
              options={RATIOS.map((entry) => ({
                value: entry.id,
                label: `${entry.name} · ${String(entry.value)}`,
              }))}
              onChange={(id) => {
                props.onRatioChange(id);
              }}
            />
          </div>
          <ol class="typescale__steps" reversed>
            <For each={[...steps()].reverse()}>
              {(step) => (
                <li class="typescale__step">
                  <span class="al-eyebrow typescale__label">{`Step ${String(step.step)} · ${String(step.px)} px`}</span>
                  <p
                    class="typescale__sample"
                    style={{
                      'font-family': `"${current().cssFamily}", system-ui, sans-serif`,
                      'font-size': `${String(step.px)}px`,
                    }}
                  >
                    {SAMPLE}
                  </p>
                </li>
              )}
            </For>
          </ol>
          <CssExport css={scaleCss(steps())} note="Use a step with font-size: var(--step-2);" />
        </div>
      )}
    </Show>
  );
}
