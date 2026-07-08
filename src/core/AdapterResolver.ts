import type { SiteAdapter } from './SiteAdapter';

export class AdapterResolver {
  private adapters: SiteAdapter[] = [];

  register(adapter: SiteAdapter): void {
    this.adapters.push(adapter);
  }

  resolve(): SiteAdapter | null {
    for (const adapter of this.adapters) {
      if (adapter.match()) return adapter;
    }
    return null;
  }
}
