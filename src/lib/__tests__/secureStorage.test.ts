import { describe, expect, it } from '@jest/globals';

import { CHUNK_SIZE, createChunkedSecureStorage, splitIntoChunks, toSecureStoreKey } from '../secureStorage';

function fakeSecureStore() {
  const data = new Map<string, string>();
  return {
    data,
    store: {
      getItemAsync: async (key: string) => data.get(key) ?? null,
      setItemAsync: async (key: string, value: string) => {
        if (!/^[\w.-]+$/.test(key)) throw new Error(`Invalid key ${key}`);
        if (value.length > 2048) throw new Error('Value too large');
        data.set(key, value);
      },
      deleteItemAsync: async (key: string) => {
        data.delete(key);
      },
    },
  };
}

describe('chunked secure storage (session persistence)', () => {
  it('round-trips a session larger than the platform limit', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    const session = JSON.stringify({ access_token: 'a'.repeat(5000), refresh_token: 'r', user: { id: 'u1' } });

    await storage.setItem('sb-project-auth-token', session);

    expect(await storage.getItem('sb-project-auth-token')).toBe(session);
    expect(data.get('sb-project-auth-token.n')).toBe(String(Math.ceil(session.length / CHUNK_SIZE)));
  });

  it('removes chunks left over from a longer previous value', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('key', 'x'.repeat(CHUNK_SIZE * 3));
    await storage.setItem('key', 'short');

    expect(await storage.getItem('key')).toBe('short');
    expect([...data.keys()].sort()).toEqual(['key.0', 'key.n']);
  });

  it('clears every chunk on removal (logout)', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('key', 'y'.repeat(CHUNK_SIZE * 2 + 1));
    await storage.removeItem('key');

    expect(data.size).toBe(0);
    expect(await storage.getItem('key')).toBeNull();
  });

  it('treats a partially written value as absent', async () => {
    const { store, data } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('key', 'z'.repeat(CHUNK_SIZE * 2));
    data.delete('key.1');

    expect(await storage.getItem('key')).toBeNull();
  });

  it('sanitises keys SecureStore would reject', async () => {
    expect(toSecureStoreKey('sb:project/auth token')).toBe('sb_project_auth_token');
    const { store } = fakeSecureStore();
    const storage = createChunkedSecureStorage(store);
    await storage.setItem('a key:with/odd chars', 'value');
    expect(await storage.getItem('a key:with/odd chars')).toBe('value');
  });

  it('splits strings evenly', () => {
    expect(splitIntoChunks('')).toEqual(['']);
    expect(splitIntoChunks('abcdef', 4)).toEqual(['abcd', 'ef']);
  });
});
