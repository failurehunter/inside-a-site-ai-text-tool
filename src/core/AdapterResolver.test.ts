import { describe, it, expect } from 'vitest';
import { AdapterResolver } from './AdapterResolver';
import type { SiteAdapter, NormalizedTextObject } from './index';

function makeMockAdapter(host: string, matches: boolean): SiteAdapter {
  return {
    match: () => location.hostname.includes(host),
    extractText: (): NormalizedTextObject[] => [],
    getCurrentBlock: () => null,
    getVisibleBlocks: (): NormalizedTextObject[] => [],
    observeChanges: () => () => {},
  };
}

describe('AdapterResolver', () => {
  it('returns null when no adapter matches', () => {
    const r = new AdapterResolver();
    r.register(makeMockAdapter('example.com', false));
    expect(r.resolve()).toBeNull();
  });

  it('returns matching adapter', () => {
    Object.defineProperty(window, 'location', {
      value: { hostname: 'en.wikipedia.org' },
      writable: true,
    });
    const r = new AdapterResolver();
    const wiki = makeMockAdapter('wikipedia', true);
    r.register(wiki);
    expect(r.resolve()).toBe(wiki);
  });

  it('returns first match', () => {
    Object.defineProperty(window, 'location', {
      value: { hostname: 'en.wikipedia.org' },
      writable: true,
    });
    const r = new AdapterResolver();
    const a = makeMockAdapter('wikipedia', true);
    const b = makeMockAdapter('example', false);
    r.register(b);
    r.register(a);
    expect(r.resolve()).toBe(a);
  });
});
