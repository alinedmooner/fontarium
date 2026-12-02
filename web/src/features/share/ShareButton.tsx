import { Check, Copy, Link } from 'lucide';
import { Show, createSignal, createUniqueId } from 'solid-js';

import { Button } from '../../ui/Button';
import './share.css';

/** Props for {@link ShareButton}. */
export interface ShareButtonProps {
  /** Creates the link; resolves to its absolute URL. */
  onShare: () => Promise<string>;
}

/**
 * "Share link": uploads the view's fonts, then shows the private link ready
 * to copy. Says up front that sharing uploads fonts, since everything else in
 * Fontarium stays in the browser.
 *
 * @param props - See {@link ShareButtonProps}.
 */
export function ShareButton(props: ShareButtonProps) {
  const id = createUniqueId();
  const [busy, setBusy] = createSignal(false);
  const [link, setLink] = createSignal<string>();
  const [copied, setCopied] = createSignal(false);
  const [error, setError] = createSignal<string>();

  const share = async () => {
    setBusy(true);
    setError(undefined);
    setCopied(false);
    try {
      setLink(await props.onShare());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The link could not be created.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div class="share">
      <div class="share__row">
        <Button
          variant="secondary"
          icon={Link}
          loading={busy()}
          onClick={() => {
            void share();
          }}
        >
          Share link
        </Button>
        <p class="share__note">
          Sharing uploads the fonts in this view to your private space. Only people with the link
          can see it.
        </p>
      </div>
      <Show when={link()}>
        {(url) => (
          <div class="share__result">
            <label class="al-field__label" for={id}>
              Private link
            </label>
            <div class="share__link">
              <div class="al-control">
                <input id={id} type="text" readonly value={url()} />
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={copied() ? Check : Copy}
                onClick={() => {
                  void navigator.clipboard.writeText(url()).then(() => setCopied(true));
                }}
              >
                {copied() ? 'Copied' : 'Copy link'}
              </Button>
            </div>
          </div>
        )}
      </Show>
      <Show when={error()}>
        {(message) => (
          <p class="share__error" role="alert">
            {message()}
          </p>
        )}
      </Show>
    </div>
  );
}
