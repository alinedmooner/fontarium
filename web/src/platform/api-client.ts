import type { FontResource } from './api/generated/FontResource';
import type { Me } from './api/generated/Me';
import type { ShareCreated } from './api/generated/ShareCreated';
import type { SharedView } from './api/generated/SharedView';
import type { ShareInput } from './api/generated/ShareInput';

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
 * {@link ApiClient} over `fetch`, same-origin (the Rust server serves both
 * the app and the API; Vite proxies `/api` in development).
 *
 * @param fetcher - The fetch function; injectable for tests.
 * @returns The client.
 */
export function createFetchApiClient(
  fetcher: typeof fetch = (input, init) => fetch(input, init),
): ApiClient {
  const request = async <T>(url: string, init?: RequestInit): Promise<T> => {
    let response: Response;
    try {
      response = await fetcher(url, { credentials: 'same-origin', ...init });
    } catch {
      throw new ApiRequestError('offline', 'The Fontarium server could not be reached.', 0);
    }
    const body: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      if (isEnvelope(body)) {
        throw new ApiRequestError(body.error.code, body.error.message, response.status);
      }
      throw new ApiRequestError(
        'unexpected',
        'The server answered with an error.',
        response.status,
      );
    }
    return body as T;
  };

  return {
    uploadFont(bytes, fileName) {
      const form = new FormData();
      form.append('file', new File([bytes], fileName));
      return request<FontResource>('/api/fonts', { method: 'POST', body: form });
    },
    createShare(input) {
      return request<ShareCreated>('/api/shares', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      });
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
  };
}
