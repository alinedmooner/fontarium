import type { ShareInput } from '../../platform/api/generated/ShareInput';
import type { ApiClient } from '../../platform/api-client';

/** What sharing needs from the library: a font's bytes and file name by id. */
export interface ShareSource {
  /** Original bytes of a library font. */
  bytes: (id: string) => ArrayBuffer | undefined;
  /** File name of a library font. */
  fileName: (id: string) => string | undefined;
}

/**
 * Uploads the fonts a view uses (each once; the server ignores repeats) and
 * creates a private link to the view. Library ids are content hashes, so they
 * are also the server's font hashes.
 *
 * @param api - The server API.
 * @param source - Library access.
 * @param input - The view to share.
 * @param origin - Origin for the absolute link, e.g. `location.origin`.
 * @returns The absolute link.
 */
export async function shareLink(
  api: ApiClient,
  source: ShareSource,
  input: ShareInput,
  origin: string,
): Promise<string> {
  const ids = [...new Set(input.fonts.map((font) => font.hash))];
  for (const id of ids) {
    const bytes = source.bytes(id);
    if (!bytes) throw new Error('A font in this view is no longer in your library.');
    await api.uploadFont(bytes, source.fileName(id) ?? 'font');
  }
  const created = await api.createShare(input);
  return new URL(created.url, origin).toString();
}
