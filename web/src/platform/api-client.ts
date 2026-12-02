import type { CollectionResource } from './api/generated/CollectionResource';
import type { FontResource } from './api/generated/FontResource';
import type { Me } from './api/generated/Me';
import type { PublicFont } from './api/generated/PublicFont';
import type { ShareCreated } from './api/generated/ShareCreated';
import type { SharedView } from './api/generated/SharedView';
import type { ShareInput } from './api/generated/ShareInput';
import type { SubsetInput } from './api/generated/SubsetInput';

/** A request to the Fontarium server failed. `message` is for the user. */
export class ApiRequestError extends Error {
  /** Stable code from the server, or `offline` / `unexpected`. */
  readonly code: string;
  /** HTTP status, or 0 when the server was not reached. */
  readonly status: number;

  /**
   * @param code - Machine-readable reason.
   * @param message - Readable explanation.
   * @param status - HTTP status.
   */
  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
    this.status = status;
  }
}

/** Port for the server API. Tests pass a fake. */
export interface ApiClient {
  /** Uploads a font; idempotent per file. */
  uploadFont: (bytes: ArrayBuffer, fileName: string) => Promise<FontResource>;
  /** Creates a private share link. */
  createShare: (input: ShareInput) => Promise<ShareCreated>;
  /** Opens a share link. */
  getShare: (slug: string) => Promise<SharedView>;
  /** Who is signed in, and whether sign-in is offered. */
  getMe: () => Promise<Me>;
  /** Ends the session. */
  signOut: () => Promise<void>;
  /** The visitor's fonts on the server. */
  listFonts: () => Promise<FontResource[]>;
  /** The account's collections. */
  listCollections: () => Promise<CollectionResource[]>;
  /** Creates an empty collection. */
  createCollection: (name: string) => Promise<CollectionResource>;
  /** Renames a collection. */
  renameCollection: (id: string, name: string) => Promise<CollectionResource>;
  /** Deletes a collection. */
  deleteCollection: (id: string) => Promise<void>;
  /** Adds a server font to a collection. */
  addToCollection: (id: string, fontId: string) => Promise<void>;
  /** Takes a server font out of a collection. */
  removeFromCollection: (id: string, fontId: string) => Promise<void>;
  /** Puts one of the account's fonts in the gallery. */
  publishFont: (id: string, declareRights: boolean) => Promise<FontResource>;
  /** Makes one of the account's fonts private. */
  unpublishFont: (id: string) => Promise<FontResource>;
  /** The public gallery. */
  listPublicFonts: () => Promise<PublicFont[]>;
  /** A WOFF2 subset of one of the visitor's fonts. */
  subsetFont: (id: string, input: SubsetInput) => Promise<Blob>;
}

/**
 * Whether a parsed body is the server's error envelope.
 *
 * @param body - Parsed JSON.
 * @returns True for `{ error: { code, message } }`.
 */
function isEnvelope(body: unknown): body is { error: { code: string; message: string } } {
  if (typeof body !== 'object' || body === null || !('error' in body)) return false;
  const { error } = body;
  return typeof error === 'object' && error !== null && 'code' in error && 'message' in error;
}

/**
 * Request options for a JSON body.
 *
 * @param method - HTTP method.
 * @param body - Value to send.
 * @returns Fetch options.
 */
function json(method: string, body: unknown): RequestInit {
  return { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
}

/**
 * Path of one server font.
 *
 * @param id - Font id.
 * @returns The path.
 */
function fontPath(id: string): string {
  return `/api/fonts/${encodeURIComponent(id)}`;
}

/**
 * Path of one collection.
 *
 * @param id - Collection id.
 * @returns The path.
 */
function collectionPath(id: string): string {
  return `/api/collections/${encodeURIComponent(id)}`;
}

/**
 * {@link ApiClient} over `fetch`, same-origin (the Rust server serves both
 * the app and the API; Vite proxies `/api` in development).
 *
 * @param fetcher - The fetch function; injectable for tests.
 * @returns The client.
 */
export function createFetchApiClient(
  fetcher: typeof fetch = (input, init) => fetch(input, init),
): ApiClient {
  /**
   * Sends a request and returns the successful response; error envelopes and
   * network failures become {@link ApiRequestError}s.
   *
   * @param url - Same-origin path.
   * @param init - Fetch options.
   * @returns The response, status 2xx.
   */
  const send = async (url: string, init?: RequestInit): Promise<Response> => {
    let response: Response;
    try {
      response = await fetcher(url, { credentials: 'same-origin', ...init });
    } catch {
      throw new ApiRequestError('offline', 'The Fontarium server could not be reached.', 0);
    }
    if (response.ok) return response;
    const body: unknown = await response.json().catch(() => undefined);
    if (isEnvelope(body)) {
      throw new ApiRequestError(body.error.code, body.error.message, response.status);
    }
    throw new ApiRequestError('unexpected', 'The server answered with an error.', response.status);
  };

  const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
    const response = await send(url, init);
    return (await response.json().catch(() => undefined)) as T;
  };

  return {
    uploadFont(bytes, fileName) {
      const form = new FormData();
      form.append('file', new File([bytes], fileName));
      return request<FontResource>('/api/fonts', { method: 'POST', body: form });
    },
    createShare(input) {
      return request<ShareCreated>('/api/shares', json('POST', input));
    },
    getShare(slug) {
      return request<SharedView>(`/api/shares/${encodeURIComponent(slug)}`);
    },
    getMe() {
      return request<Me>('/api/me');
    },
    async signOut() {
      await request<undefined>('/auth/logout', { method: 'POST' });
    },
    listFonts() {
      return request<FontResource[]>('/api/fonts');
    },
    listCollections() {
      return request<CollectionResource[]>('/api/collections');
    },
    createCollection(name) {
      return request<CollectionResource>('/api/collections', json('POST', { name }));
    },
    renameCollection(id, name) {
      return request<CollectionResource>(collectionPath(id), json('PATCH', { name }));
    },
    async deleteCollection(id) {
      await request<undefined>(collectionPath(id), { method: 'DELETE' });
    },
    async addToCollection(id, fontId) {
      await request<undefined>(`${collectionPath(id)}/fonts/${encodeURIComponent(fontId)}`, {
        method: 'PUT',
      });
    },
    publishFont(id, declareRights) {
      return request<FontResource>(`${fontPath(id)}/publish`, json('POST', { declareRights }));
    },
    unpublishFont(id) {
      return request<FontResource>(`${fontPath(id)}/unpublish`, { method: 'POST' });
    },
    async subsetFont(id, input) {
      const response = await send(`${fontPath(id)}/subset`, json('POST', input));
      return response.blob();
    },
    listPublicFonts() {
      return request<PublicFont[]>('/api/public/fonts');
    },
    async removeFromCollection(id, fontId) {
      await request<undefined>(`${collectionPath(id)}/fonts/${encodeURIComponent(fontId)}`, {
        method: 'DELETE',
      });
    },
  };
}
