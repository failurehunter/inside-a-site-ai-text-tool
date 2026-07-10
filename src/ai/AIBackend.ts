import type { NormalizedTextObject, ResultObject, TaskType } from '../core';
import { Cache } from './Cache';
import { RateLimitError } from './RateLimitError';
import { BaseProvider } from './BaseProvider';
import { GeminiProvider } from './providers/GeminiProvider';
import { DeepSeekProvider } from './providers/DeepSeekProvider';
import { QwenProvider } from './providers/QwenProvider';

interface ProviderConfig {
  model: string;
  timeout: number;
}

const KEY_STORAGE: Record<string, string> = {
  gemini: 'ias_api_key_gemini',
  deepseek: 'ias_api_key_deepseek',
  qwen: 'ias_api_key_qwen',
};

export class AIBackend {
  private providers: Array<{ name: string; instance: BaseProvider }> = [];
  private cache: Cache;
  private fallbackOrder: string[];

  constructor(config: {
    defaultProvider: string;
    providers: Record<string, ProviderConfig>;
    cacheTTL: number;
  }) {
    this.cache = new Cache(config.cacheTTL);
    this.fallbackOrder = [
      config.defaultProvider,
      ...Object.keys(config.providers).filter(p => p !== config.defaultProvider),
    ];

    const providerMap: Record<string, new (c: { model: string; timeout: number; apiKey: string }) => BaseProvider> = {
      gemini: GeminiProvider,
      deepseek: DeepSeekProvider,
      qwen: QwenProvider,
    };

    for (const name of this.fallbackOrder) {
      const Ctor = providerMap[name];
      const cfg = config.providers[name];
      if (!Ctor || !cfg) continue;
      this.providers.push({ name, instance: new Ctor({ ...cfg, apiKey: '' }) });
    }
  }

  refreshKeys(): void {
    for (const { name, instance } of this.providers) {
      instance.setApiKey(GM_getValue(KEY_STORAGE[name], ''));
    }
  }

  async process(
    textObject: NormalizedTextObject,
    task: TaskType,
    targetLang?: string,
  ): Promise<ResultObject> {
    this.refreshKeys();

    const cacheKey = this.cache.makeKey(textObject.text, task, targetLang);
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return {
        taskType: task,
        output: cached,
        sourceId: textObject.id,
        provider: 'cache',
        cached: true,
      };
    }

    let lastError: Error | null = null;
    for (const { instance } of this.providers) {
      try {
        const result = await instance.process(textObject, task);
        this.cache.set(cacheKey, result.output);
        return result;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (err instanceof RateLimitError) continue;
        throw lastError;
      }
    }

    throw lastError ?? new Error('No providers available (set API key in ⚙ settings)');
  }
}
