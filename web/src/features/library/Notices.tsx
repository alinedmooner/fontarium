import { X } from 'lucide';
import { For, Show } from 'solid-js';

import { Badge } from '../../ui/Badge';
import { IconButton } from '../../ui/Button';
import type { Notice } from './library';
import './library.css';

/** Props for {@link Notices}. */
export interface NoticesProps {
  /** Messages to show. */
  notices: readonly Notice[];
  /** Called with the index of the notice to dismiss. */
  onDismiss: (index: number) => void;
}

/**
 * Messages about files that were skipped or could not be read, announced to
 * screen readers as they appear.
 *
 * @param props - See {@link NoticesProps}.
 */
export function Notices(props: NoticesProps) {
  return (
    <Show when={props.notices.length > 0}>
      <ul class="notices" role="alert">
        <For each={props.notices}>
          {(notice, index) => (
            <li class="notices__item">
              <Badge tone={notice.tone} small>
                {notice.tone === 'danger' ? 'Not added' : 'Skipped'}
              </Badge>
              <span class="notices__file">{notice.fileName}</span>
              <span class="notices__message">{notice.message}</span>
              <IconButton
                icon={X}
                size="sm"
                label={`Dismiss message about ${notice.fileName}`}
                onClick={() => {
                  props.onDismiss(index());
                }}
              />
            </li>
          )}
        </For>
      </ul>
    </Show>
  );
}
