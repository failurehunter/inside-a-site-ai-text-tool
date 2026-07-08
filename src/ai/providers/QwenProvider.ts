import { BaseProvider } from '../BaseProvider';
import type { NormalizedTextObject, ResultObject, TaskType } from '../../core';

export class QwenProvider extends BaseProvider {
  constructor(config: { model: string; timeout: number; apiKey: string }) {
    super(config);
  }

  async process(textObject: NormalizedTextObject, task: TaskType): Promise<ResultObject> {
    const prompt = this.buildPrompt(task, textObject.text);
    const raw = await this.apiRequest({
      model: this.model,
      messages: [{ role: 'user', content: prompt }],
    });
    return {
      taskType: task,
      output: this.parseResponse(raw),
      sourceId: textObject.id,
      provider: 'qwen',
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
      return json.choices?.[0]?.message?.content?.trim() ?? raw;
    } catch {
      return raw.trim();
    }
  }

  protected getApiUrl(): string {
    return 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions';
  }

  protected getAuthHeaders(): Record<string, string> {
    return { Authorization: `Bearer ${this.apiKey}` };
  }
}
