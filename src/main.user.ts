import { AdapterResolver } from './core/AdapterResolver';
import { TextAPI } from './extraction/TextAPI';
import { WikipediaAdapter } from './extraction/adapters/WikipediaAdapter';
import { AIBackend } from './ai/AIBackend';
import { FloatingWindow } from './ui/FloatingWindow';
import { registerHotkeys } from './ui/hotkeys';
import { defaultConfig } from './config/default.config';
import type { TaskType } from './core/TaskType';

const CONTEXT_TASKS: TaskType[] = ['summarize', 'semanticTags'];

(function () {
  if (document.getElementById('ias-window')) return;

  const resolver = new AdapterResolver();
  resolver.register(new WikipediaAdapter());

  const textApi = new TextAPI(resolver);

  const aiBackend = new AIBackend({
    defaultProvider: defaultConfig.defaultProvider,
    providers: defaultConfig.providers,
    cacheTTL: defaultConfig.cache.ttl,
  });

  const ui = new FloatingWindow();

  ui.onSaveSettings((settings) => {
    for (const [key, value] of Object.entries(settings)) {
      GM_setValue(key, value);
    }
  });

  const handleTask = async (task: TaskType) => {
    const allBlocks = textApi.extractBlocks();
    if (allBlocks.length === 0) {
      ui.showError('No text found on page');
      return;
    }

    const target = CONTEXT_TASKS.includes(task)
      ? { id: 'combined', text: allBlocks.map(b => b.text).join('\n\n'), language: '', position: null, score: 1 }
      : textApi.getCurrentBlock() ?? allBlocks[0];
    ui.showLoading();

    try {
      const result = await aiBackend.process(target, task);
      ui.show(result, `[${task}]\n${target.text}`);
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
