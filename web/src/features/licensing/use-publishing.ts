import { createSignal } from 'solid-js';

import type { FontResource } from '../../platform/api/generated/FontResource';
import type { ApiClient } from '../../platform/api-client';
import type { CollectableFont } from '../collections/collections';

/** Publishing one library font, as a reactive primitive. */
export interface PublishingController {
  /** The font on the server, once uploaded. */
  serverFont: () => FontResource | undefined;
  /** A request is running. */
  busy: () => boolean;
  /** The last error, for the user. */
  error: () => string | undefined;
  /** Looks the font up on the server. */
  refresh: () => Promise<void>;
  /** Uploads the font if needed, then publishes it. */
  publish: (font: CollectableFont, declareRights: boolean) => Promise<void>;
  /** Makes the font private. */
  unpublish: () => Promise<void>;
}

/**
 * Publishing state for one library font (keyed by its hash). Call the
 * actions from event handlers.
 *
 * @param api - The server API.
 * @param hash - The font's content hash, which is its library id.
 * @returns The controller.
 */
export function createPublishing(api: ApiClient, hash: () => string): PublishingController {
  const [serverFont, setServerFont] = createSignal<FontResource>();
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string>();

  /**
   * Runs a request with the busy flag and a readable error.
   *
   * @param action - The request.
   */
  const run = async (action: () => Promise<FontResource | undefined>) => {
    setBusy(true);
    setError(undefined);
    try {
      setServerFont(await action());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  return {
    serverFont,
    busy,
    error,
    refresh() {
      const wanted = hash();
      return run(async () => (await api.listFonts()).find((font) => font.hash === wanted));
    },
    publish(font, declareRights) {
      const known = serverFont();
      return run(async () => {
        const stored = known ?? (await api.uploadFont(font.bytes, font.fileName));
        return api.publishFont(stored.id, declareRights);
      });
    },
    unpublish() {
      const known = serverFont();
      return run(async () => (known ? api.unpublishFont(known.id) : undefined));
    },
  };
}
