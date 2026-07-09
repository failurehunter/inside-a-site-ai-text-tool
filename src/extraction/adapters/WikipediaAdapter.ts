import { BaseAdapter } from '../BaseAdapter';
import type { NormalizedTextObject } from '../../core';

const SELECTORS = [
  '.mw-parser-output > section > p:not(.mw-empty-elt)',
  '.mw-parser-output > section > h2, .mw-parser-output > section > h3, .mw-parser-output > section > h4',
  '.mw-parser-output p:not(.mw-empty-elt)',
  '.mw-parser-output h2, .mw-parser-output h3, .mw-parser-output h4',
];
function contentContainer(): Element | null {
  const mw = document.querySelector('#mw-content-text');
  if (mw) { const all = mw.querySelectorAll('.mw-parser-output'); return all[all.length - 1] ?? null; }
  return document.querySelector('.mw-parser-output');
}
export class WikipediaAdapter extends BaseAdapter {
  match(): boolean {
    return /\.wikipedia\.org$/.test(location.hostname);
  }
  extractText(): NormalizedTextObject[] {
    const container = contentContainer();
    if (!container) return [];
    let blocks: Element[] = [];
    for (const sel of SELECTORS) {
      const found = container.querySelectorAll<HTMLElement>(sel);
      if (found.length > 0) { blocks = Array.from(found); break; }
    }
    const visible = this.filterVisible(blocks).filter(el => (el.textContent ?? '').trim().length >= 20);
    return visible.map((el, i) => ({
      id: this.createBlockId('wiki', i),
      text: this.normalizeText(el.textContent ?? ''),
      language: this.detectLanguage(el.textContent ?? ''),
      position: el.getBoundingClientRect(),
      score: 1,
      sourceNode: el,
    }));
  }
  getCurrentBlock(): NormalizedTextObject | null {
    const blocks = this.extractText();
    if (!blocks.length) return null;
    const mid = window.innerHeight / 2;
    return blocks.reduce((a, b) => {
      const da = Math.abs((a.position?.top ?? 0) - mid);
      const db = Math.abs((b.position?.top ?? 0) - mid);
      return da < db ? a : b;
    });
  }
  getVisibleBlocks(): NormalizedTextObject[] {
    return this.extractText().filter(b => {
      const r = b.position;
      return r !== null && r.top < window.innerHeight && r.bottom > 0;
    });
  }
}
