/**
 * SHA-256 of some bytes as lowercase hex, using Web Crypto.
 *
 * Fonts are identified by their content: the same file dropped twice has the
 * same id, and the id doubles as the storage key and, later, the server hash.
 *
 * @param bytes - The data to hash.
 * @returns 64 hex characters.
 */
export async function sha256Hex(bytes: BufferSource): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
