import { ArrowUpRight, Trash2 } from 'lucide';
import { Show } from 'solid-js';

import { formatBytes, plural } from '../../lib/format';
import { Badge } from '../../ui/Badge';
import { IconButton } from '../../ui/Button';
import { Card } from '../../ui/Card';
import { Icon } from '../../ui/Icon';
import type { FontEntry } from './font-entry';
import { EMBEDDING_LABELS, LICENSE_LABELS, formatSummary } from './labels';
import './library.css';

/** Props for {@link FontCard}. */
export interface FontCardProps {
  /** The font to show. */
  font: FontEntry;
  /** Called when the user removes the font. */
  onRemove: () => void;
}

/**
 * Library card: a specimen set in the font, its name and file facts, licence
 * and embedding badges, and actions.
 *
 * @param props - See {@link FontCardProps}.
 */
export function FontCard(props: FontCardProps) {
  const info = () => props.font.info;
  const license = () => LICENSE_LABELS[info().license.kind];
  const embedding = () => EMBEDDING_LABELS[info().embedding.permission];

  return (
    <Card
      class="font-card"
      media={
        <div
          class="font-card__specimen"
          data-testid="specimen"
          style={{ 'font-family': `"${props.font.cssFamily}"` }}
          aria-hidden="true"
        >
          Aa
        </div>
      }
      eyebrow={formatSummary(info())}
      title={info().family}
      description={info().style}
      meta={`${formatBytes(props.font.size)} · ${plural(info().glyphCount, 'glyph', 'glyphs')}`}
      footer={
        <>
          <div class="al-cluster font-card__badges">
            <Badge tone={license().tone} small>
              {license().short}
            </Badge>
            <Show when={embedding().tone}>
              {(tone) => (
                <Badge tone={tone()} small>
                  {embedding().label}
                </Badge>
              )}
            </Show>
          </div>
          <div class="font-card__actions">
            <a
              class="al-btn al-btn--secondary al-btn--sm"
              href={`/preview?font=${props.font.id}`}
              aria-label={`Preview ${props.font.name}`}
            >
              <span class="al-btn__label">Preview</span>
            </a>
            <a
              class="al-btn al-btn--link al-btn--sm"
              href={`/fonts/${props.font.id}`}
              aria-label={`Details for ${props.font.name}`}
            >
              <span class="al-btn__label">Details</span>
              <Icon icon={ArrowUpRight} class="al-icon--trail" />
            </a>
            <IconButton
              icon={Trash2}
              size="sm"
              label={`Remove ${props.font.name}`}
              onClick={() => {
                props.onRemove();
              }}
            />
          </div>
        </>
      }
    />
  );
}
