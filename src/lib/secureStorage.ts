import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Key-value storage for auth sessions and small app flags.
 *
 * - iOS / Android: values are encrypted by `expo-secure-store` (Keychain / Android Keystore).
 *   Some platforms reject large values, and a Supabase session is a few kilobytes, so each value
 *   is split into chunks stored under `<key>.0`, `<key>.1`, ... with the chunk count in `<key>.n`.
 * - Web: the browser's `localStorage` (no secure enclave exists there).
 *
 * The interface matches what `@supabase/supabase-js` expects for `auth.storage`.
 */
export type KeyValueStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

/** Stays well below the ~2048 byte limit some iOS releases enforce. */
export const CHUNK_SIZE = 1800;

const countKey = (key: string) => `${key}.n`;
const chunkKey = (key: string, index: number) => `${key}.${index}`;

/** SecureStore only accepts alphanumerics, `.`, `-` and `_` in keys. */
export function toSecureStoreKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

export function splitIntoChunks(value: string, size = CHUNK_SIZE): string[] {
  if (value.length === 0) return [''];
  const chunks: string[] = [];
  for (let start = 0; start < value.length; start += size) {
    chunks.push(value.slice(start, start + size));
  }
  return chunks;
}

type SecureStoreLike = Pick<typeof SecureStore, 'getItemAsync' | 'setItemAsync' | 'deleteItemAsync'>;

/** Exported for tests; the app uses `secureStorage` below. */
export function createChunkedSecureStorage(store: SecureStoreLike): KeyValueStorage {
  async function readCount(key: string): Promise<number> {
    const raw = await store.getItemAsync(countKey(key));
    const count = raw === null ? 0 : Number.parseInt(raw, 10);
    return Number.isFinite(count) && count > 0 ? count : 0;
  }

  async function removeChunks(key: string, from: number, to: number) {
    for (let index = from; index < to; index += 1) {
      await store.deleteItemAsync(chunkKey(key, index));
    }
  }

  return {
    async getItem(rawKey) {
      const key = toSecureStoreKey(rawKey);
      const count = await readCount(key);
      if (count === 0) return null;
      const parts: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const part = await store.getItemAsync(chunkKey(key, index));
        // A missing chunk means a partial write: treat the value as absent instead of corrupt.
        if (part === null) return null;
        parts.push(part);
      }
      return parts.join('');
    },
    async setItem(rawKey, value) {
      const key = toSecureStoreKey(rawKey);
      const previousCount = await readCount(key);
      const chunks = splitIntoChunks(value);
      for (const [index, chunk] of chunks.entries()) {
        await store.setItemAsync(chunkKey(key, index), chunk);
      }
      await store.setItemAsync(countKey(key), String(chunks.length));
      await removeChunks(key, chunks.length, previousCount);
    },
    async removeItem(rawKey) {
      const key = toSecureStoreKey(rawKey);
      const count = await readCount(key);
      await store.deleteItemAsync(countKey(key));
      await removeChunks(key, 0, count);
    },
  };
}

const webStorage: KeyValueStorage = {
  async getItem(key) {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  },
  async setItem(key, value) {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  },
  async removeItem(key) {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(key);
  },
};

export const secureStorage: KeyValueStorage =
  Platform.OS === 'web' ? webStorage : createChunkedSecureStorage(SecureStore);
