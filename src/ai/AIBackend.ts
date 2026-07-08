import type { NormalizedTextObject, ResultObject, TaskType, AIProvider } from '../core';
import { Cache } from './Cache';
import { RateLimitError } from './RateLimitError';
import { GeminiProvider } from './providers/GeminiProvider';
import { DeepSeekProvider } from './providers/DeepSeekProvider';
import { QwenProvider } from './providers/QwenProvider';

interface ProviderConfig {
  model: string;
  timeout: number;
}

export class AIBackend {
  private providers: AIProvider[] = [];
  private cache: Cache;
  private fallbackOrder: string[];

  constructor(config: {
    defaultProvider: string;
    providers: Record<string, ProviderConfig>;
    cacheTTL: number;
    apiKeys: Record<string, string>;
  }) {
    this.cache = new Cache(config.cacheTTL);
    this.fallbackOrder = [config.defaultProvider, ...Object.keys(config.providers).filter(p => p !== config.defaultProvider)];

    const providerMap: Record<string, new (c: { model: string; timeout: number; apiKey: string }) => AIProvider> = {
      gemini: GeminiProvider,
      deepseek: DeepSeekProvider,
      qwen: QwenProvider,
    };

    for (const name of this.fallbackOrder) {
      const ProviderCtor = providerMap[name];
      if (!ProviderCtor) continue;
      const cfg = config.providers[name];
      if (!cfg) continue;
      const key = config.apiKeys[name];
      if (!key) continue;
      this.providers.push(new ProviderCtor({ ...cfg, apiKey: key }));
    }
  }

  async process(textObject: NormalizedTextObject, task: TaskType, targetLang?: string): Promise<ResultObject> {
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
    for (const provider of this.providers) {
      try {
        const result = await provider.process(textObject, task);
        this.cache.set(cacheKey, result.output);
        return result;
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        if (err instanceof RateLimitError) continue;
        throw lastError;
      }
    }

    throw lastError ?? new Error('No providers available');
  }
}
