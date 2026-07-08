import type { NormalizedTextObject } from '../core';

const NOISE_TAGS = new Set(['nav', 'aside', 'header', 'footer']);
const NOISE_PATTERN = /nav|menu|ad|cookie|banner|sidebar|footer|header/i;
const COMMON_RU = ['что', 'это', 'не', 'на', 'я', 'как', 'так', 'его', 'но', 'они'];
const MIN_TEXT_LENGTH = 20;
const MIN_DENSITY = 2;

interface ScoredBlock {
  el: Element;
  score: number;
}

export class GenericExtractor {
  private mo: MutationObserver | null = null;
  private io: IntersectionObserver | null = null;
  private lastBlocks: NormalizedTextObject[] = [];

  extractText(): NormalizedTextObject[] {
    this.lastBlocks = this.doExtract();
    return this.lastBlocks;
  }

  getCurrentBlock(): NormalizedTextObject | null {
    if (this.lastBlocks.length === 0) this.extractText();
    if (this.lastBlocks.length === 0) return null;
    const viewportCenter = window.innerHeight / 2;
    let closest = this.lastBlocks[0];
    let minDist = Infinity;
    for (const block of this.lastBlocks) {
      const rect = block.position;
      if (!rect) continue;
      const blockCenter = rect.top + rect.height / 2;
      const dist = Math.abs(blockCenter - viewportCenter);
      if (dist < minDist) { minDist = dist; closest = block; }
    }
    return closest;
  }

  getVisibleBlocks(): NormalizedTextObject[] {
    if (this.lastBlocks.length === 0) this.extractText();
    const viewH = window.innerHeight;
    const viewW = window.innerWidth;
    return this.lastBlocks.filter(b => {
      if (!b.position) return false;
      const r = b.position;
      return r.top < viewH && r.bottom > 0 && r.left < viewW && r.right > 0;
    });
  }

  private doExtract(): NormalizedTextObject[] {
    const raw = this.collectBlocks();
    const clean = this.filterNoise(raw);
    const scored = this.score(clean);
    const merged = this.merge(scored);
    return this.finalize(merged);
  }

  observeChanges(callback: () => void): () => void {
    this.mo = new MutationObserver(callback);
    this.mo.observe(document.body, { childList: true, subtree: true });
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) callback();
      });
      document.querySelectorAll('[data-lazy]').forEach(el => this.io!.observe(el));
    }
    return () => {
      this.mo?.disconnect();
      this.io?.disconnect();
    };
  }

  private collectBlocks(): Element[] {
    const candidates = document.body.querySelectorAll<HTMLElement>(
      'p, div, article, section, blockquote, li, td, th, h1, h2, h3, h4, h5, h6, span',
    );
    return Array.from(candidates).filter(el => {
      if (!this.isVisible(el)) return false;
      if ((el.textContent ?? '').trim().length < MIN_TEXT_LENGTH) return false;
      return this.hasDirectText(el);
    });
  }

  private isVisible(el: HTMLElement): boolean {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    const style = getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  }

  private hasDirectText(el: Element): boolean {
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) return true;
    }
    return false;
  }

  private filterNoise(blocks: Element[]): Element[] {
    return blocks.filter(el => {
      const parent = el.closest('nav, aside, header, footer');
      if (parent) return false;
      const id = (el.id ?? '').toLowerCase();
      const cls = (el.className ?? '').toLowerCase();
      if (NOISE_PATTERN.test(id) || NOISE_PATTERN.test(cls)) return false;
      return true;
    });
  }

  private score(blocks: Element[]): ScoredBlock[] {
    return blocks.map(el => {
      const text = el.textContent?.trim() ?? '';
      const descendants = el.querySelectorAll('*').length;
      const links = el.querySelectorAll('a').length;
      const density = descendants > 0 ? text.length / descendants : text.length;
      const linkRatio = links / Math.max(descendants, 1);
      return {
        el,
        score: density * (1 - linkRatio * 0.5),
      };
    }).filter(s => s.score > MIN_DENSITY);
  }

  private merge(scored: ScoredBlock[]): Element[] {
    const sorted = [...scored].sort((a, b) => {
      const pos = a.el.compareDocumentPosition(b.el);
      return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    const merged: Element[] = [];
    for (const item of sorted) {
      const prev = merged[merged.length - 1];
      if (prev && this.isCloseSibling(prev, item.el)) continue;
      merged.push(item.el);
    }
    return merged;
  }

  private isCloseSibling(a: Element, b: Element): boolean {
    const aP = a.parentElement;
    const bP = b.parentElement;
    if (!aP || !bP) return false;
    if (aP === bP) return true;
    const aGP = aP.parentElement;
    const bGP = bP.parentElement;
    if (aGP && aGP === bGP) return true;
    if (aP === bGP || bP === aGP) return true;
    return false;
  }

  private finalize(blocks: Element[]): NormalizedTextObject[] {
    return blocks.map((el, i) => ({
      id: `gen-${i}-${Date.now()}`,
      text: this.normalizeText(el.textContent ?? ''),
      language: this.detectLanguage(el),
      position: el.getBoundingClientRect(),
      score: 0,
      sourceNode: el,
    }));
  }

  private normalizeText(text: string): string {
    return text.trim().replace(/\s+/g, ' ');
  }

  private detectLanguage(el: Element): string {
    const lang = el.closest('[lang]')?.getAttribute('lang');
    if (lang) return lang.split('-')[0];
    const text = el.textContent?.toLowerCase() ?? '';
    const ruScore = COMMON_RU.filter(w => text.includes(w)).length;
    if (ruScore >= 2) return 'ru';
    return navigator.language?.split('-')[0] ?? 'en';
  }
}
