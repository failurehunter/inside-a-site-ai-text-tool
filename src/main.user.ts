import { AdapterResolver } from './core/AdapterResolver';
import { TextAPI } from './extraction/TextAPI';
import { WikipediaAdapter } from './extraction/adapters/WikipediaAdapter';
import { AIBackend } from './ai/AIBackend';
import { FloatingWindow } from './ui/FloatingWindow';
import { registerHotkeys } from './ui/hotkeys';
import { defaultConfig } from './config/default.config';

(function () {
  if (document.getElementById('ias-window')) return;

  const resolver = new AdapterResolver();
  resolver.register(new WikipediaAdapter());

  const textApi = new TextAPI(resolver);

  const aiBackend = new AIBackend({
    defaultProvider: defaultConfig.defaultProvider,
    providers: defaultConfig.providers,
    cacheTTL: defaultConfig.cache.ttl,
    apiKeys: {
      gemini: GM_getValue('ias_api_key_gemini', ''),
      deepseek: GM_getValue('ias_api_key_deepseek', ''),
      qwen: GM_getValue('ias_api_key_qwen', ''),
    },
  });

  const ui = new FloatingWindow();

  const handleTask = async (task: import('./core/TaskType').TaskType) => {
    const blocks = textApi.getVisibleBlocks();
    if (blocks.length === 0) {
      ui.showError('No text found on page');
      return;
    }

    const target = textApi.getCurrentBlock() ?? blocks[0];
    ui.showLoading();

    try {
      const result = await aiBackend.process(target, task);
      ui.show(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      ui.showError(msg);
    }
  };

  ui.onAction(handleTask);

  const unregister = registerHotkeys(handleTask);
  textApi.observeChanges(() => { /* re-extract on DOM changes */ });

  window.addEventListener('unload', () => {
    unregister();
    ui.destroy();
  });

  ui.show({
    taskType: 'normalize',
    output: 'AI Summarizer ready. Click an action or use Alt+T/S/K/G/N',
    sourceId: '',
    provider: 'system',
    cached: false,
  });
})();
