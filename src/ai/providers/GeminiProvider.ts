import { BaseProvider } from '../BaseProvider';
import { RateLimitError } from '../RateLimitError';
import type { NormalizedTextObject, ResultObject, TaskType } from '../../core';

export class GeminiProvider extends BaseProvider {
  constructor(config: { model: string; timeout: number; apiKey: string }) {
    super(config);
  }

  async process(textObject: NormalizedTextObject, task: TaskType): Promise<ResultObject> {
    const prompt = this.buildPrompt(task, textObject.text);
    const raw = await this.apiRequest({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: this.generationConfig(task),
    });
    return {
      taskType: task,
      output: this.validateAndParse(raw),
      sourceId: textObject.id,
      provider: 'gemini',
      cached: false,
    };
  }

  private generationConfig(task: TaskType): Record<string, number> {
    const deterministic: TaskType[] = ['translate', 'normalize'];
    const brief: TaskType[] = ['keywords', 'semanticTags'];
    return {
      temperature: deterministic.includes(task) ? 0.1 : 0.7,
      maxOutputTokens: brief.includes(task) ? 100 : 1024,
    };
  }

  private validateAndParse(raw: string): string {
    const json = JSON.parse(raw);
    if (!json.candidates?.length) {
      const reason = json.promptFeedback?.blockReason ?? 'unknown';
      throw new Error(`Content blocked by Gemini: ${reason}`);
    }
    const c = json.candidates[0];
    if (c.finishReason && c.finishReason !== 'STOP') {
      const reasons: Record<string, string> = {
        SAFETY: 'Blocked by safety filter',
        RECITATION: 'Blocked by recitation filter',
        MAX_TOKENS: 'Response truncated (max tokens)',
      };
      throw new Error(`Gemini: ${reasons[c.finishReason] ?? c.finishReason}`);
    }
    return c.content?.parts?.[0]?.text?.trim() ?? raw;
  }

  protected buildPrompt(task: TaskType, text: string): string {
    const instructions: Record<TaskType, string> = {
      translate: `Translate the following text to English. Return only the translation:\n\n${text}`,
      summarize: `Summarize the following text concisely:\n\n${text}`,
      keywords: `Extract 3-5 key keywords from this text. Return as comma-separated list:\n\n${text}`,
      semanticTags: `Generate 3-5 semantic tags for this text. Return as comma-separated list:\n\n${text}`,
      normalize: `Normalize this text: fix grammar, spelling, punctuation. Return only the corrected text:\n\n${text}`,
    };
    return instructions[task] ?? text;
  }

  protected parseResponse(_raw: string): string {
    throw new Error('Use validateAndParse instead');
  }

  protected getApiUrl(): string {
    return `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
  }

  protected getAuthHeaders(): Record<string, string> {
    return { 'X-goog-api-key': this.apiKey };
  }
}
