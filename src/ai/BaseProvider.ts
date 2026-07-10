import type { AIProvider, NormalizedTextObject, ResultObject, TaskType } from '../core';
import { RateLimitError } from './RateLimitError';

export abstract class BaseProvider implements AIProvider {
  protected apiKey: string;
  protected model: string;
  protected timeout: number;

  constructor(config: { model: string; timeout: number; apiKey: string }) {
    this.model = config.model;
    this.timeout = config.timeout;
    this.apiKey = config.apiKey;
  }

  setApiKey(key: string): void {
    this.apiKey = key;
  }

  abstract process(textObject: NormalizedTextObject, task: TaskType): Promise<ResultObject>;

  protected abstract buildPrompt(task: TaskType, text: string): string;
  protected abstract parseResponse(raw: string): string;
  protected abstract getApiUrl(): string;

  protected async apiRequest(payload: Record<string, unknown>): Promise<string> {
    return new Promise((resolve, reject) => {
      const aborted = { aborted: false };
      const req = GM.xmlHttpRequest({
        url: this.getApiUrl(),
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        data: JSON.stringify(payload),
        timeout: this.timeout,
        onload: (resp) => {
          if (resp.status === 429) {
            reject(this.parseRateLimit(resp.responseText));
            return;
          }
          if (resp.status >= 400) {
            reject(new Error(this.parseError(resp.responseText) ?? `${this.constructor.name} HTTP ${resp.status}`));
            return;
          }
          resolve(resp.responseText);
        },
        onerror: () => { if (!aborted.aborted) reject(new Error('Network error')); },
        ontimeout: () => { aborted.aborted = true; reject(new Error('Request timeout')); },
      });
    });
  }

  protected abstract getAuthHeaders(): Record<string, string>;

  protected parseError(body: string): string | null {
    try { return JSON.parse(body).error?.message ?? null; }
    catch { return null; }
  }

  private parseRateLimit(body: string): RateLimitError {
    let retryAfter = 30;
    try {
      const json = JSON.parse(body);
      const detail = json.error?.details?.find((d: { '@type'?: string }) => d['@type']?.includes('RetryInfo'));
      if (detail?.retryDelay) {
        const m = String(detail.retryDelay).match(/(\d+)s/);
        if (m) retryAfter = parseInt(m[1]);
      }
    } catch {}
    return new RateLimitError(this.constructor.name, retryAfter);
  }
}
