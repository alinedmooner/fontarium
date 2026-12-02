import { createContext, useContext } from 'solid-js';

import { createFetchApiClient, type ApiClient } from '../../platform/api-client';

/** The server API. Defaults to `fetch`; tests provide a fake. */
export const ApiContext = createContext<ApiClient>(createFetchApiClient());

/**
 * Reads the server API from context.
 *
 * @returns The client.
 */
export function useApi(): ApiClient {
  return useContext(ApiContext);
}
