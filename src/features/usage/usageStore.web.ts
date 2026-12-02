/**
 * Where the usage record lives in a browser: this site's local storage. The
 * native half is usageStore.ts. See usage.ts.
 */
const KEY = 'log_usage';

const storage = (): Storage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export const usageStore = {
  async read(): Promise<{ ok: boolean; value: string | null }> {
    const s = storage();
    if (!s) return { ok: false, value: null };
    try {
      return { ok: true, value: s.getItem(KEY) };
    } catch {
      return { ok: false, value: null };
    }
  },
  async write(value: string): Promise<boolean> {
    const s = storage();
    if (!s) return false;
    try {
      s.setItem(KEY, value);
      return s.getItem(KEY) !== null;
    } catch {
      return false;
    }
  },
};
