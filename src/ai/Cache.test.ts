import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Cache } from './Cache';

const store = new Map<string, string>();

(globalThis as any).GM_getValue = vi.fn((key: string, def?: string) => store.get(key) ?? def ?? '');
(globalThis as any).GM_setValue = vi.fn((key: string, val: string) => { store.set(key, val); });
(globalThis as any).GM_deleteValue = vi.fn((key: string) => { store.delete(key); });

describe('Cache', () => {
  let cache: Cache;

  beforeEach(() => {
    store.clear();
    cache = new Cache(1000);
  });

  it('stores and retrieves a value', () => {
    const key = cache.makeKey('hello', 'translate');
    cache.set(key, 'world');
    expect(cache.get(key)).toBe('world');
  });

  it('returns null for missing key', () => {
    expect(cache.get('nonexistent')).toBeNull();
  });

  it('returns null after TTL expiry', () => {
    vi.useFakeTimers();
    const key = cache.makeKey('hello', 'translate');
    cache.set(key, 'world');
    vi.advanceTimersByTime(1500);
    expect(cache.get(key)).toBeNull();
    vi.useRealTimers();
  });

  it('generates unique keys for different inputs', () => {
    const k1 = cache.makeKey('hello', 'translate');
    const k2 = cache.makeKey('world', 'translate');
    const k3 = cache.makeKey('hello', 'summarize');
    expect(k1).not.toBe(k2);
    expect(k1).not.toBe(k3);
  });
});
