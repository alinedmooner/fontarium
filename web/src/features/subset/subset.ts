import type { SubsetInput } from '../../platform/api/generated/SubsetInput';
import type { ApiClient } from '../../platform/api-client';
import type { CollectableFont } from '../collections/collections';

/** Saves a file for the user. Tests pass a fake. */
export type SaveFile = (file: Blob, fileName: string) => void;

/**
 * Saves a file through a temporary link, the way browsers download blobs.
 *
 * @param file - The file.
 * @param fileName - Suggested name.
 */
export const saveFile: SaveFile = (file, fileName) => {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Let the click start the download before releasing the URL.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
};

/**
 * Uploads a library font (the server ignores repeats), asks for a subset and
 * saves it.
 *
 * @param api - The server API.
 * @param save - How to save the file.
 * @param font - The library font.
 * @param name - Family and style, for the file name.
 * @param input - What to keep.
 * @returns The subset's size in bytes.
 */
export async function downloadSubset(
  api: ApiClient,
  save: SaveFile,
  font: CollectableFont,
  name: string,
  input: SubsetInput,
): Promise<number> {
  const stored = await api.uploadFont(font.bytes, font.fileName);
  const file = await api.subsetFont(stored.id, input);
  const base = name.trim().split(/\s+/).join('-');
  save(file, `${base}-subset.woff2`);
  return file.size;
}
