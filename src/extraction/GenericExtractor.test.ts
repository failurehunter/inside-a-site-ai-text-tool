import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GenericExtractor } from './GenericExtractor';

function visibleRect(): DOMRect {
  return { x: 0, y: 0, width: 200, height: 30, top: 0, right: 200, bottom: 30, left: 0 } as DOMRect;
}

function mockVisible(el: HTMLElement): void {
  el.getBoundingClientRect = vi.fn(visibleRect);
}

describe('GenericExtractor', () => {
  let extractor: GenericExtractor;

  beforeEach(() => {
    document.body.innerHTML = '';
    extractor = new GenericExtractor();
  });

  it('returns empty array when no text on page', () => {
    document.body.innerHTML = '<div></div>';
    expect(extractor.extractText()).toHaveLength(0);
  });

  it('extracts visible paragraph text', () => {
    document.body.innerHTML = `
      <p>This is a paragraph with enough text to pass the minimum length filter for extraction testing purposes.</p>
    `;
    const p = document.querySelector('p') as HTMLElement;
    mockVisible(p);

    const blocks = extractor.extractText();
    expect(blocks.length).toBeGreaterThanOrEqual(1);
    expect(blocks[0].text).toContain('paragraph');
  });

  it('filters out nav elements', () => {
    document.body.innerHTML = `
      <nav><p>Navigation link text here that is long enough to pass filter but should be removed.</p></nav>
      <article><p>Article content with enough text to be extracted as a valid content block.</p></article>
    `;
    const navP = document.querySelector('nav p') as HTMLElement;
    const articleP = document.querySelector('article p') as HTMLElement;
    mockVisible(navP);
    mockVisible(articleP);

    const blocks = extractor.extractText();
    expect(blocks.length).toBe(1);
    expect(blocks[0].text).toContain('Article');
  });

  it('detects language from lang attribute', () => {
    document.documentElement.setAttribute('lang', 'ru');
    document.body.innerHTML = `
      <p>Это достаточное количество текста на русском языке для проверки определения языка.</p>
    `;
    const p = document.querySelector('p') as HTMLElement;
    mockVisible(p);

    const blocks = extractor.extractText();
    expect(blocks[0].language).toBe('ru');
  });

  it('getVisibleBlocks returns blocks in viewport', () => {
    document.body.innerHTML = `
      <p style="position:absolute;top:0">Short text but long enough for extraction test.</p>
      <p style="position:absolute;top:10000px">Way below with more text to test viewport filtering.</p>
    `;
    const ps = document.querySelectorAll('p') as unknown as HTMLElement[];
    ps.forEach(mockVisible);

    extractor.extractText();
    const visible = extractor.getVisibleBlocks();
    expect(visible.length).toBeGreaterThanOrEqual(1);
  });

  it('getCurrentBlock returns closest to viewport center', () => {
    document.body.innerHTML = `
      <p style="position:absolute;top:0">Top block with enough text to pass the filter for testing.</p>
      <p style="position:absolute;top:500px">Middle block content here for viewport center testing.</p>
    `;
    const ps = document.querySelectorAll('p') as unknown as HTMLElement[];
    ps.forEach(mockVisible);

    extractor.extractText();
    const block = extractor.getCurrentBlock();
    expect(block).not.toBeNull();
  });

  it('hides display:none elements', () => {
    document.body.innerHTML = `
      <p style="display:none">Hidden text that should not appear here in extraction results.</p>
      <p>Visible text that should be found by the extractor during testing.</p>
    `;
    const visibleP = document.querySelector('p:last-child') as HTMLElement;
    mockVisible(visibleP);

    const blocks = extractor.extractText();
    expect(blocks.length).toBe(1);
    expect(blocks[0].text).toContain('Visible');
  });
});
