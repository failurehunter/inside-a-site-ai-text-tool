import type { NormalizedTextObject } from './NormalizedTextObject';

export interface SiteAdapter {
  match(): boolean;
  extractText(): NormalizedTextObject[];
  getCurrentBlock(): NormalizedTextObject | null;
  getVisibleBlocks(): NormalizedTextObject[];
  observeChanges(callback: () => void): () => void;

  extractTitle?(): string;
  extractMetadata?(): Record<string, string>;
  extractLanguage?(): string;
  extractComments?(): NormalizedTextObject[];
}
