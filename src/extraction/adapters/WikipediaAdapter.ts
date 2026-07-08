import { BaseAdapter } from '../BaseAdapter';
import type { NormalizedTextObject } from '../../core';

const SELECTORS = [
  '.mw-parser-output > section > p',
  '.mw-parser-output > section > h2, .mw-parser-output > section > h3, .mw-parser-output > section > h4',
  '.mw-parser-output p, .mw-parser-output h2, .mw-parser-output h3, .mw-parser-output h4',
];

export class WikipediaAdapter extends BaseAdapter {
  match(): boolean {
    return /\.wikipedia\.org$/.test(location.hostname);
  }

  extractText(): NormalizedTextObject[] {
    const container = document.querySelector('#mw-content-text, .mw-parser-output');
    if (!container) return [];

    const blocks: Element[] = [];
    for (const sel of SELECTORS) {
      const found = container.querySelectorAll<HTMLElement>(sel);
      blocks.push(...Array.from(found));
    }

    const visible = this.filterVisible(blocks);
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
    if (blocks.length === 0) return null;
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
