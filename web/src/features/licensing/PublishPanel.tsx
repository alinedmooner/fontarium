import { Check, Globe, Lock } from 'lucide';
import { Match, Switch, createSignal, createUniqueId } from 'solid-js';

import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import type { PublishEligibility } from './eligibility';
import './licensing.css';

/** Props for {@link PublishPanel}. */
export interface PublishPanelProps {
  /** What the licence and `fsType` allow. */
  eligibility: PublishEligibility;
  /** Current visibility on the server; `private` until uploaded. */
  visibility: 'private' | 'public';
  /** A request is running. */
  busy: boolean;
  /** Publishes; receives whether the owner declared their rights. */
  onPublish: (declareRights: boolean) => void;
  /** Makes the font private again. */
  onUnpublish: () => void;
}

/**
 * Publishing a font to the public gallery. Explains what the licence allows,
 * asks for a declaration when no free licence is detected, and never offers
 * publishing for fonts that forbid embedding. Presentational.
 *
 * @param props - See {@link PublishPanelProps}.
 */
export function PublishPanel(props: PublishPanelProps) {
  const id = createUniqueId();
  const [declared, setDeclared] = createSignal(false);
  const needsDeclaration = () => props.eligibility.status === 'needs-declaration';

  return (
    <div class="publish">
      <Switch>
        <Match when={props.visibility === 'public'}>
          <p class="publish__status">
            <Icon icon={Globe} />
            Public in the gallery.
          </p>
          <p class="muted publish__note">
            Anyone can see and preview it. Nobody can download the file.
          </p>
          <Button
            variant="secondary"
            icon={Lock}
            loading={props.busy}
            onClick={() => {
              props.onUnpublish();
            }}
          >
            Make private
          </Button>
        </Match>
        <Match when={props.eligibility.status === 'restricted'}>
          <p class="muted publish__note">
            This font forbids embedding (fsType), so it stays private. You can still preview and
            share it with a private link.
          </p>
        </Match>
        <Match when={true}>
          <p class="muted publish__note">
            {props.eligibility.status === 'free'
              ? `Private. The ${props.eligibility.license} allows redistribution, so you can publish it to the gallery.`
              : 'Private. No free licence was detected in this font. Publish it only if you have the right to redistribute it.'}
          </p>
          {needsDeclaration() && (
            <label class="al-check" for={id}>
              <input
                id={id}
                type="checkbox"
                checked={declared()}
                onChange={(event) => setDeclared(event.currentTarget.checked)}
              />
              <span class="al-check__box" aria-hidden="true">
                <Icon icon={Check} />
              </span>
              <span>I have the right to redistribute this font.</span>
            </label>
          )}
          <Button
            variant="secondary"
            icon={Globe}
            loading={props.busy}
            disabled={needsDeclaration() && !declared()}
            onClick={() => {
              props.onPublish(needsDeclaration());
            }}
          >
            Publish to the gallery
          </Button>
        </Match>
      </Switch>
    </div>
  );
}
