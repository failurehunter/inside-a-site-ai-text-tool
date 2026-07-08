export type Locale = 'ru' | 'en';

const messages: Record<Locale, Record<string, string>> = {
  ru: {
    translate: 'Перевести',
    summarize: 'Суммировать',
    keywords: 'Ключевые слова',
    semanticTags: 'Теги',
    normalize: 'Нормализовать',
    close: 'Закрыть',
    pin: 'Закрепить',
    unpin: 'Открепить',
    collapse: 'Свернуть',
    expand: 'Развернуть',
    processing: 'Обработка...',
    error: 'Ошибка',
    noText: 'Нет текста',
    cached: 'из кэша',
  },
  en: {
    translate: 'Translate',
    summarize: 'Summarize',
    keywords: 'Keywords',
    semanticTags: 'Tags',
    normalize: 'Normalize',
    close: 'Close',
    pin: 'Pin',
    unpin: 'Unpin',
    collapse: 'Collapse',
    expand: 'Expand',
    processing: 'Processing...',
    error: 'Error',
    noText: 'No text',
    cached: 'cached',
  },
};

export function detectLocale(): Locale {
  return navigator.language?.startsWith('ru') ? 'ru' : 'en';
}

export function t(key: string, locale?: Locale): string {
  const lang = locale ?? detectLocale();
  return messages[lang]?.[key] ?? messages.en[key] ?? key;
}
