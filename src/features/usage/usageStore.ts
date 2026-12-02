/**
 * Where the usage record lives on iOS and Android: the keychain, by way of
 * expo-secure-store, the same store the sync cursors use. Not because it is a
 * secret (it holds a switch and a week of open times) but because it is the
 * small key-value store this app already has on device. See usage.ts.
 */
import * as SecureStore from 'expo-secure-store';

const KEY = 'log_usage';

export const usageStore = {
  async read(): Promise<{ ok: boolean; value: string | null }> {
    try {
      return { ok: true, value: await SecureStore.getItemAsync(KEY) };
    } catch {
      return { ok: false, value: null };
    }
  },
  async write(value: string): Promise<boolean> {
    try {
      await SecureStore.setItemAsync(KEY, value);
      return true;
    } catch {
      return false;
    }
  },
};
