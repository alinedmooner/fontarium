import { For, Match, Show, Switch } from 'solid-js';

import type { SharedFont } from '../../platform/api/generated/SharedFont';
import type { SharedView as View } from '../../platform/api/generated/SharedView';
import type { FontStyle } from '../scenarios/font-style';
import { scenarioById } from '../scenarios/registry';
import { Stage } from '../scenarios/Stage';
import './share.css';

/** Props for {@link SharedView}. */
export interface SharedViewProps {
  /** The share as the server returned it. */
  view: View;
  /** CSS family a font was loaded under, by WOFF2 URL. */
  familyOf: (woff2Url: string) => string;
}

/**
 * Read-only rendering of a shared pairing or comparison, using the same
 * scenarios as the editor. Presentational: the route loads the fonts.
 *
 * @param props - See {@link SharedViewProps}.
 */
export function SharedView(props: SharedViewProps) {
  const scenario = () => scenarioById(props.view.scenario);
  const style = (font: SharedFont): FontStyle => ({
    family: props.familyOf(font.woff2Url),
    variation: font.variation,
    features: font.features,
  });
  const role = (name: SharedFont['role']) => props.view.fonts.find((font) => font.role === name);

  return (
    <Show
      when={props.view.fonts.length > 0}
      fallback={<p class="muted shared__empty">The fonts in this link are no longer available.</p>}
    >
      <Switch>
        <Match when={props.view.kind === 'pairing'}>
          <Show when={role('heading') && role('body') ? role('body') : undefined}>
            {(body) => {
              const heading = () => role('heading') ?? body();
              const accent = () => {
                const font = role('accent');
                return font ? style(font) : undefined;
              };
              return (
                <Stage
                  scenario={scenario()}
                  fonts={{ heading: style(heading()), body: style(body()), accent: accent() }}
                  text={props.view.text}
                />
              );
            }}
          </Show>
        </Match>
        <Match when={props.view.kind === 'comparison'}>
          <ul class="compare__grid">
            <For each={props.view.fonts}>
              {(font) => (
                <li class="compare__item">
                  <p class="compare__name">{`${font.family} ${font.style}`}</p>
                  <Stage
                    label={`${font.family} ${font.style} · ${scenario().label}`}
                    scenario={scenario()}
                    fonts={{ heading: style(font), body: style(font) }}
                    text={props.view.text}
                  />
                </li>
              )}
            </For>
          </ul>
        </Match>
      </Switch>
    </Show>
  );
}
