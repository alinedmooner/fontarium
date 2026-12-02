import type { ScenarioProps } from './registry';

/**
 * Body scenario: long-form reading at 18/30 on a 65-character measure, plus
 * the pieces that expose weak body faces: quotes, lists, figures, small print.
 *
 * @param props - Sample text.
 */
export function BodyText(props: ScenarioProps) {
  return (
    <div class="sc-body-text sc-body">
      <p class="sc-body-text__lead sc-heading">{props.text.headline}</p>
      <p>{props.text.paragraph}</p>
      <blockquote class="sc-body-text__quote">
        “Typography exists to honour content.” The line is easy to agree with and hard to set.
      </blockquote>
      <p>
        Test the details a paragraph hides: <em>italics where the font has none</em>,{' '}
        <strong>bold that may be synthesised</strong>, and punctuation like “quotes”, ‘apostrophes’,
        dashes – and — ellipses…
      </p>
      <ul>
        <li>Figures in a sentence: 1,234,567.89 and 0123456789.</li>
        <li>Prices and units: €45.00, $1,299, 18 kg, 3 × 4 m².</li>
        <li>Fractions and ordinals: ½, ¾, 1st, 2nd, 3rd.</li>
      </ul>
      <p class="sc-body-text__small">
        Small print at 14 pixels: terms, captions and footnotes must stay readable here too.
      </p>
    </div>
  );
}
