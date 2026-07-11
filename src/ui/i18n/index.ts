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
    settings: 'Настройки',
    save: 'Сохранить',
    cancel: 'Отмена',
    settingsSaved: 'Настройки сохранены',
    apiKeyLabel: 'API ключ {provider}',
    inputTab: 'Ввод',
    outputTab: 'Вывод',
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
    settings: 'Settings',
    save: 'Save',
    cancel: 'Cancel',
    settingsSaved: 'Settings saved',
    apiKeyLabel: '{provider} API key',
    inputTab: 'Input',
    outputTab: 'Output',
  },
};

export function detectLocale(): Locale {
  return navigator.language?.startsWith('ru') ? 'ru' : 'en';
}

export function t(key: string, locale?: Locale): string {
  const lang = locale ?? detectLocale();
  return messages[lang]?.[key] ?? messages.en[key] ?? key;
}
