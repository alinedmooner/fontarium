import { dynamic } from '@solidjs/web';

import { stageStyle, type StageFonts } from './font-style';
import type { Scenario } from './registry';
import type { SampleText } from './sample-text';
import './scenarios.css';

/** Props for {@link Stage}. */
export interface StageProps {
  /** The layout to render. */
  scenario: Scenario;
  /** Heading and body fonts. */
  fonts: StageFonts;
  /** Sample text. */
  text: SampleText;
  /** Accessible name; defaults to "<scenario> preview". */
  label?: string;
}

/**
 * Frame for a scenario: a labelled region that sets the heading and body
 * fonts as custom properties, so the scenario stays font-agnostic.
 *
 * @param props - See {@link StageProps}.
 */
export function Stage(props: StageProps) {
  const Layout = dynamic(() => props.scenario.component);
  return (
    <section
      class="stage"
      aria-label={props.label ?? `${props.scenario.label} preview`}
      style={stageStyle(props.fonts)}
    >
      <Layout text={props.text} />
    </section>
  );
}
