import { BaseAdapter } from '../BaseAdapter';
import type { NormalizedTextObject } from '../../core';

const SKIP_SECTIONS = ['references', 'see also', 'external links', 'further reading', 'notes', 'footnotes', 'bibliography', 'sources'];
const SKIP_CONTAINERS = '.navbox, .vertical-navbox, .mw-empty-elt, #toc, .infobox';

const SELECTORS = [
  '.mw-parser-output section p, .mw-parser-output section li, .mw-parser-output section td, .mw-parser-output section th, .mw-parser-output section dd, .mw-parser-output section dt, .mw-parser-output section h2, .mw-parser-output section h3, .mw-parser-output section h4',
  '.mw-parser-output p:not(.mw-empty-elt), .mw-parser-output li, .mw-parser-output td, .mw-parser-output th, .mw-parser-output dd, .mw-parser-output dt, .mw-parser-output h2, .mw-parser-output h3, .mw-parser-output h4',
];

function contentContainer(): Element | null {
  const mw = document.querySelector('#mw-content-text');
  if (mw) { const all = mw.querySelectorAll('.mw-parser-output'); return all[all.length - 1] ?? null; }
  return document.querySelector('.mw-parser-output');
}

function inSkipSection(el: Element): boolean {
  const section = el.closest('section');
  if (!section) return false;
  const heading = section.querySelector('h2, h3, h4, h5, h6');
  if (!heading) return false;
  const text = heading.textContent?.toLowerCase().trim() ?? '';
  return SKIP_SECTIONS.some(s => text.includes(s));
}

function inSkipContainer(el: Element): boolean {
  return !!el.closest(SKIP_CONTAINERS);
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
    const filtered = blocks.filter(el => !inSkipSection(el) && !inSkipContainer(el));
    const visible = this.filterVisible(filtered).filter(el => (el.textContent ?? '').trim().length >= 20);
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
