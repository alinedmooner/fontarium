import type { FontLibrary } from '../library/library';
import { scenarioById } from '../scenarios/registry';
import { saveFile } from '../subset/subset';
import { exportImage, imageFileName, type EmbeddedFont } from './export-image';

/**
 * An export handler for a view of library fonts: embeds those fonts and
 * names the image after the scenario and the fonts.
 *
 * @param library - The browser library.
 * @param ids - Library ids of the fonts in view; unknown ids are skipped.
 * @param scenarioId - The scenario shown.
 * @returns A handler for `onExportImage`.
 */
export function libraryImageExport(
  library: Pick<FontLibrary, 'find' | 'bytes'>,
  ids: readonly string[],
  scenarioId: string | undefined,
): (node: HTMLElement) => Promise<void> {
  return (node) => {
    const entries = [...new Set(ids)].flatMap((id) => {
      const entry = library.find(id);
      const bytes = library.bytes(id);
      return entry && bytes ? [{ entry, bytes }] : [];
    });
    const fonts: EmbeddedFont[] = entries.map(({ entry, bytes }) => ({
      family: entry.cssFamily,
      bytes,
    }));
    const name = imageFileName(
      scenarioById(scenarioId).label,
      entries.map(({ entry }) => entry.name),
    );
    return exportImage(node, fonts, name, saveFile);
  };
}
