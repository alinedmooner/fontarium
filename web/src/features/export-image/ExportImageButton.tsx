import { ImageDown } from 'lucide';
import { Show, createSignal } from 'solid-js';

import { Button } from '../../ui/Button';

/** Props for {@link ExportImageButton}. */
export interface ExportImageButtonProps {
  /** The element to export, read when pressed. */
  target: () => HTMLElement | undefined;
  /** Exports it. */
  onExport: (node: HTMLElement) => Promise<void>;
}

/**
 * "Export image": saves what is on the stage as a PNG.
 *
 * @param props - See {@link ExportImageButtonProps}.
 */
export function ExportImageButton(props: ExportImageButtonProps) {
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string>();

  const run = async () => {
    const node = props.target();
    if (!node) return;
    setBusy(true);
    setError(undefined);
    try {
      await props.onExport(node);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The image could not be made.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        variant="secondary"
        icon={ImageDown}
        loading={busy()}
        onClick={() => {
          void run();
        }}
      >
        Export image
      </Button>
      <Show when={error()}>
        {(message) => (
          <p class="share__error" role="alert">
            {message()}
          </p>
        )}
      </Show>
    </>
  );
}
