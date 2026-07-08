import { BaseProvider } from '../BaseProvider';
import type { NormalizedTextObject, ResultObject, TaskType } from '../../core';

export class GeminiProvider extends BaseProvider {
  constructor(config: { model: string; timeout: number; apiKey: string }) {
    super(config);
  }

  async process(textObject: NormalizedTextObject, task: TaskType): Promise<ResultObject> {
    const prompt = this.buildPrompt(task, textObject.text);
    const raw = await this.apiRequest({
      contents: [{ parts: [{ text: prompt }] }],
    });
    return {
      taskType: task,
      output: this.parseResponse(raw),
      sourceId: textObject.id,
      provider: 'gemini',
      cached: false,
    };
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

  protected parseResponse(raw: string): string {
    try {
      const json = JSON.parse(raw);
      return json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? raw;
    } catch {
      return raw.trim();
    }
  }

  protected getApiUrl(): string {
    return `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
  }

  protected getAuthHeaders(): Record<string, string> {
    return {};
  }
}
