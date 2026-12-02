import { createRoot, flush } from 'solid-js';
import { describe, expect, test, vi } from 'vitest';

import type { ApiClient } from '../platform/api-client';
import { createFakeApi } from '../platform/fake-api';
import { createAccount } from './account';

function api(me: Awaited<ReturnType<ApiClient['getMe']>> | Error): ApiClient {
  return {
    ...createFakeApi(),
    getMe: vi.fn(() => (me instanceof Error ? Promise.reject(me) : Promise.resolve(me))),
    signOut: vi.fn(() => Promise.resolve()),
  };
}

describe('createAccount', () => {
  test('starts unknown, then reflects the server', async () => {
    const { account, dispose } = createRoot((dispose) => ({
      account: createAccount(
        api({ user: { login: 'ada', name: null, avatarUrl: null }, signInAvailable: true }),
      ),
      dispose,
    }));
    expect(account.state()).toEqual({ status: 'unknown' });
    await account.loaded;
    flush();
    expect(account.state()).toEqual({
      status: 'signed-in',
      login: 'ada',
      name: null,
      avatarUrl: null,
    });
    dispose();
  });

  test('treats an unreachable server as signed out without sign-in', async () => {
    const { account, dispose } = createRoot((dispose) => ({
      account: createAccount(api(new Error('offline'))),
      dispose,
    }));
    await account.loaded;
    flush();
    expect(account.state()).toEqual({ status: 'signed-out', signInAvailable: false });
    dispose();
  });

  test('signs out', async () => {
    const client = api({
      user: { login: 'ada', name: null, avatarUrl: null },
      signInAvailable: true,
    });
    const { account, dispose } = createRoot((dispose) => ({
      account: createAccount(client),
      dispose,
    }));
    await account.loaded;
    await account.signOut();
    flush();
    expect(client.signOut).toHaveBeenCalledOnce();
    expect(account.state()).toEqual({ status: 'signed-out', signInAvailable: true });
    dispose();
  });
});
