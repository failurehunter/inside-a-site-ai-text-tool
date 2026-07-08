import type { SiteAdapter, NormalizedTextObject } from '../core';

export abstract class BaseAdapter implements SiteAdapter {
  abstract match(): boolean;
  abstract extractText(): NormalizedTextObject[];
  abstract getCurrentBlock(): NormalizedTextObject | null;
  abstract getVisibleBlocks(): NormalizedTextObject[];

  observeChanges(callback: () => void): () => void {
    const mo = new MutationObserver(callback);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }

  protected filterVisible(elements: Element[]): Element[] {
    return elements.filter(el => {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return false;
      const style = getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none';
    });
  }

  protected normalizeText(text: string): string {
    return text.trim().replace(/\s+/g, ' ');
  }

  protected detectLanguage(text: string): string {
    const lang = document.documentElement.getAttribute('lang');
    if (lang) return lang.split('-')[0];
    const ru = ['что', 'это', 'не', 'на', 'я', 'как', 'так', 'его', 'но', 'они'];
    const ruScore = ru.filter(w => text.toLowerCase().includes(w)).length;
    if (ruScore >= 2) return 'ru';
    return navigator.language?.split('-')[0] ?? 'en';
  }

  protected createBlockId(prefix: string, index: number): string {
    return `${prefix}-${Date.now()}-${index}`;
  }
}
