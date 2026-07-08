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
            const retryAfter = parseInt(
              this.parseHeader(resp.responseHeaders, 'retry-after') ?? '30', 10,
            );
            reject(new RateLimitError(this.constructor.name, retryAfter));
            return;
          }
          if (resp.status >= 500) {
            reject(new Error(`${this.constructor.name} server error ${resp.status}`));
            return;
          }
          if (resp.status >= 200 && resp.status < 300) {
            resolve(resp.responseText);
          } else {
            reject(new Error(`${this.constructor.name} HTTP ${resp.status}`));
          }
        },
        onerror: () => { if (!aborted.aborted) reject(new Error('Network error')); },
        ontimeout: () => { aborted.aborted = true; reject(new Error('Request timeout')); },
      });
    });
  }

  protected abstract getAuthHeaders(): Record<string, string>;

  protected parseHeader(headers: string, name: string): string | null {
    const regex = new RegExp(`^${name}:\\s*(.+)`, 'im');
    const match = headers.match(regex);
    return match ? match[1].trim() : null;
  }
}
