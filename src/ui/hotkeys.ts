import type { TaskType } from '../core';

type HotkeyMap = Record<string, TaskType>;

const DEFAULTS: HotkeyMap = {
  'alt+t': 'translate',
  'alt+s': 'summarize',
  'alt+k': 'keywords',
  'alt+g': 'semanticTags',
  'alt+n': 'normalize',
};

export function registerHotkeys(handler: (task: TaskType) => void, map?: HotkeyMap): () => void {
  const active = map ?? DEFAULTS;

  const listener = (e: KeyboardEvent) => {
    const key = [
      e.altKey ? 'alt' : '',
      e.ctrlKey ? 'ctrl' : '',
      e.shiftKey ? 'shift' : '',
      e.key.toLowerCase(),
    ].filter(Boolean).join('+');

    const task = active[key];
    if (task) {
      e.preventDefault();
      e.stopPropagation();
      handler(task);
    }
  };

  document.addEventListener('keydown', listener, true);
  return () => document.removeEventListener('keydown', listener, true);
}
