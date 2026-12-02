import { Check, Copy } from 'lucide';
import { createSignal } from 'solid-js';

import { Button } from '../../ui/Button';
import './export-css.css';

/** Props for {@link CssExport}. */
export interface CssExportProps {
  /** The stylesheet. */
  css: string;
  /** One sentence on how to use it. Defaults to where the font files go. */
  note?: string;
}

/**
 * A stylesheet to copy, with where its font files go. Presentational.
 *
 * @param props - See {@link CssExportProps}.
 */
export function CssExport(props: CssExportProps) {
  const [copied, setCopied] = createSignal(false);
  return (
    <section class="css-export" aria-label="CSS">
      <div class="css-export__bar">
        <p class="muted css-export__note">
          {props.note ??
            'Put the WOFF2 files in a fonts folder next to this stylesheet. Download them from each font’s details.'}
        </p>
        <Button
          variant="secondary"
          size="sm"
          icon={copied() ? Check : Copy}
          onClick={() => {
            void navigator.clipboard.writeText(props.css).then(() => setCopied(true));
          }}
        >
          {copied() ? 'Copied' : 'Copy CSS'}
        </Button>
      </div>
      <pre class="css-export__code">
        <code>{props.css}</code>
      </pre>
    </section>
  );
}
