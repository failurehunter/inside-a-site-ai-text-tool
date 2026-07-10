export const defaultConfig = {
  defaultProvider: 'gemini',
  providers: {
    gemini: {
      model: 'gemini-3.1-flash-lite',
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
