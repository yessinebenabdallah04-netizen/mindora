/**
 * Session persistence through the real supabase-js client and the app's secure storage adapter.
 * Only the network is faked: each test "reopens the app" by loading a fresh module instance.
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';

jest.mock('@/config/env', () => ({
  env: { supabaseUrl: 'https://mindora-test.supabase.co', supabasePublishableKey: 'sb_publishable_test' },
  isSupabaseConfigured: true,
}));

const STORAGE_PREFIX = 'sb-mindora-test-auth-token';
const store = (SecureStore as unknown as { __data: Map<string, string> }).__data;

function base64url(value: object) {
  return btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function fakeJwt(expiresAt: number) {
  return `${base64url({ alg: 'HS256', typ: 'JWT' })}.${base64url({ sub: 'user-1', exp: expiresAt, role: 'authenticated' })}.sig`;
}

const user = { id: 'user-1', aud: 'authenticated', email: 'amira@example.com', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };

function tokenResponse(expiresIn = 3600) {
  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;
  return {
    access_token: fakeJwt(expiresAt),
    token_type: 'bearer',
    expires_in: expiresIn,
    expires_at: expiresAt,
    refresh_token: 'refresh-1',
    user,
  };
}

type Route = (url: URL, init?: RequestInit) => { status: number; body?: unknown } | undefined;
let routes: Route[] = [];
const requests: string[] = [];

function json(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** Loads lib/supabase from scratch, as a cold app start does. */
function openApp(): SupabaseClient {
  let client: SupabaseClient | null = null;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- a fresh module instance per launch
    const { getSupabase } = require('@/lib/supabase') as typeof import('@/lib/supabase');
    client = getSupabase();
  });
  if (!client) throw new Error('Supabase should be configured in this test');
  return client;
}

beforeEach(() => {
  store.clear();
  routes = [];
  requests.length = 0;
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url);
    requests.push(`${init?.method ?? 'GET'} ${url.pathname}${url.search}`);
    for (const route of routes) {
      const result = route(url, init);
      if (result) return json(result.status, result.body);
    }
    return json(404, { code: 'not_found', msg: 'unexpected request' });
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('session persistence', () => {
  it('stores the session encrypted-at-rest and restores it on the next launch', async () => {
    routes.push((url) =>
      url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password'
        ? { status: 200, body: tokenResponse() }
        : undefined,
    );

    const first = openApp();
    const { data, error } = await first.auth.signInWithPassword({ email: 'amira@example.com', password: 'Str0ngPass' });
    expect(error).toBeNull();
    expect(data.session?.user.id).toBe('user-1');

    // Written through the chunked SecureStore adapter, never to plain storage.
    expect(store.get(`${STORAGE_PREFIX}.n`)).toBeDefined();
    expect(store.get(`${STORAGE_PREFIX}.0`)).toContain('refresh-1');

    const reopened = openApp();
    const restored = await reopened.auth.getSession();
    expect(restored.data.session?.user.email).toBe('amira@example.com');
    expect(requests.filter((request) => request.includes('grant_type=password'))).toHaveLength(1);
  });

  it('refreshes an expired access token with the stored refresh token', async () => {
    routes.push((url) =>
      url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'refresh_token'
        ? { status: 200, body: tokenResponse() }
        : undefined,
    );
    store.set(`${STORAGE_PREFIX}.0`, JSON.stringify(tokenResponse(-60)));
    store.set(`${STORAGE_PREFIX}.n`, '1');

    const { data } = await openApp().auth.getSession();
    expect(data.session).not.toBeNull();
    expect(data.session?.expires_at ?? 0).toBeGreaterThan(Date.now() / 1000);
    expect(requests.some((request) => request.includes('grant_type=refresh_token'))).toBe(true);
  });

  it('drops a session whose refresh token was revoked', async () => {
    routes.push((url) =>
      url.pathname === '/auth/v1/token'
        ? { status: 400, body: { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' } }
        : undefined,
    );
    store.set(`${STORAGE_PREFIX}.0`, JSON.stringify(tokenResponse(-60)));
    store.set(`${STORAGE_PREFIX}.n`, '1');

    const client = openApp();
    const events: string[] = [];
    client.auth.onAuthStateChange((event) => events.push(event));
    const { data } = await client.auth.getSession();

    expect(data.session).toBeNull();
    expect(store.size).toBe(0);
  });

  it('clears the stored session on logout, even offline', async () => {
    store.set(`${STORAGE_PREFIX}.0`, JSON.stringify(tokenResponse()));
    store.set(`${STORAGE_PREFIX}.n`, '1');
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));

    const client = openApp();
    await client.auth.signOut({ scope: 'local' });

    expect(store.size).toBe(0);
    expect((await openApp().auth.getSession()).data.session).toBeNull();
  });
});
