import { AdapterResolver } from '../core/AdapterResolver';
import type { NormalizedTextObject } from '../core';
import { GenericExtractor } from './GenericExtractor';

interface TextExtractor {
  extractText(): NormalizedTextObject[];
  getCurrentBlock(): NormalizedTextObject | null;
  getVisibleBlocks(): NormalizedTextObject[];
  observeChanges(callback: () => void): () => void;
}

export class TextAPI {
  private resolver: AdapterResolver;
  private extractor: TextExtractor | null = null;

  constructor(resolver: AdapterResolver) {
    this.resolver = resolver;
  }

  private getExtractor(): TextExtractor {
    if (!this.extractor) {
      this.extractor = this.resolver.resolve() ?? new GenericExtractor();
    }
    return this.extractor;
  }

  extractBlocks(): NormalizedTextObject[] {
    return this.getExtractor().extractText();
  }

  getCurrentBlock(): NormalizedTextObject | null {
    return this.getExtractor().getCurrentBlock();
  }

  getVisibleBlocks(): NormalizedTextObject[] {
    return this.getExtractor().getVisibleBlocks();
  }

  observeChanges(callback: () => void): () => void {
    return this.getExtractor().observeChanges(callback);
  }
}
