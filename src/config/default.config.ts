export const defaultConfig = {
  defaultProvider: 'gemini',
  providers: {
    gemini: {
      model: 'gemini-2.0-flash-lite',
      timeout: 30000,
    },
    deepseek: {
      model: 'deepseek-chat',
      timeout: 30000,
    },
    qwen: {
      model: 'qwen-plus',
      timeout: 30000,
    },
  },
  cache: {
    ttl: 3600000,
  },
  limits: {
    maxTextLength: 10000,
    maxBlocks: 50,
  },
  connectDomains: [
    'api.gemini.com',
    'api.deepseek.com',
    'api.qwen.ai',
  ],
} as const;
