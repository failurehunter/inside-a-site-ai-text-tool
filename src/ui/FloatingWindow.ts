import type { ResultObject, TaskType } from '../core';
import { t, detectLocale } from './i18n/index';
import type { Locale } from './i18n/index';

const STYLES = `
#ias-window {
  all: initial;
  position: fixed; z-index: 2147483647;
  top: 80px; right: 20px;
  width: 360px; max-height: 500px;
  background: #fff; color: #222;
  font: 14px/1.5 -apple-system, BlinkMacSystemFont, sans-serif;
  border: 1px solid #d0d0d0; border-radius: 8px;
  box-shadow: 0 4px 24px rgba(0,0,0,.15);
  display: none; overflow: hidden;
  font-size: 14px; line-height: 1.5;
  --ias-primary: #4f46e5; --ias-bg: #fff; --ias-text: #222; --ias-muted: #666;
}
#ias-window * { box-sizing: border-box; }
#ias-header {
  display: flex; align-items: center; gap: 4px;
  padding: 8px 12px; background: var(--ias-primary); color: #fff;
  cursor: grab; user-select: none;
}
#ias-header:active { cursor: grabbing; }
#ias-title { flex: 1; font-weight: 600; font-size: 13px; }
.ias-btn {
  background: none; border: none; color: #fff; opacity: .8;
  cursor: pointer; padding: 2px 6px; border-radius: 4px;
  font-size: 13px; line-height: 1;
}
.ias-btn:hover { opacity: 1; background: rgba(255,255,255,.15); }
#ias-body { padding: 12px; overflow-y: auto; max-height: 400px; }
#ias-body.loading { opacity: .5; pointer-events: none; }
#ias-body.error { color: #dc2626; }
#ias-text { white-space: pre-wrap; word-break: break-word; margin: 0 0 12px; }
#ias-actions { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 8px; }
#ias-settings { display: none; }
#ias-settings.open { display: block; }
#ias-settings label { display: block; margin-bottom: 8px; font-size: 12px; color: var(--ias-muted); }
#ias-settings input { width: 100%; padding: 6px 8px; border: 1px solid #d0d0d0; border-radius: 4px; font: 13px monospace; box-sizing: border-box; margin-top: 2px; }
#ias-settings .ias-save-btn { background: var(--ias-primary); color: #fff; border: none; padding: 6px 14px; border-radius: 4px; cursor: pointer; font-size: 12px; margin-right: 6px; }
#ias-settings .ias-cancel-btn { background: transparent; color: var(--ias-muted); border: 1px solid #d0d0d0; padding: 6px 14px; border-radius: 4px; cursor: pointer; font-size: 12px; }
#ias-settings .ias-settings-msg { font-size: 12px; margin-top: 6px; color: #16a34a; }
.ias-action {
  padding: 4px 10px; border: 1px solid var(--ias-primary); border-radius: 4px;
  background: transparent; color: var(--ias-primary); cursor: pointer;
  font-size: 12px;
}
.ias-action:hover { background: var(--ias-primary); color: #fff; }
.ias-action:disabled { opacity: .4; cursor: default; }
#ias-cache-badge {
  display: inline-block; font-size: 11px; color: var(--ias-muted);
  margin-left: 8px;
}
#ias-view-toggle { display: none; margin-bottom: 8px; }
#ias-view-toggle.show { display: flex; gap: 0; }
.ias-tab {
  padding: 3px 10px; border: 1px solid var(--ias-primary); cursor: pointer;
  font-size: 11px; background: transparent; color: var(--ias-muted);
}
.ias-tab:first-child { border-radius: 4px 0 0 4px; }
.ias-tab:last-child { border-radius: 0 4px 4px 0; }
.ias-tab.active { background: var(--ias-primary); color: #fff; }
.ias-tab:hover:not(.active) { background: rgba(79,70,229,.08); }
#ias-input-label {
  font-size: 11px; color: var(--ias-muted); margin-bottom: 4px; display: none;
}
`;

interface ActionHandler {
  (task: TaskType): void;
}

interface SettingsSaveHandler {
  (settings: Record<string, string>): void;
}

const SETTINGS_PROVIDERS = [
  { key: 'ias_api_key_gemini', name: 'Gemini' },
  { key: 'ias_api_key_deepseek', name: 'DeepSeek' },
  { key: 'ias_api_key_qwen', name: 'Qwen' },
];

export class FloatingWindow {
  private container: HTMLDivElement;
  private body: HTMLDivElement;
  private textArea: HTMLDivElement;
  private cacheBadge: HTMLSpanElement;
  private locale: Locale;
  private actionHandler: ActionHandler | null = null;
  private settingsSaveHandler: SettingsSaveHandler | null = null;
  private isPinned = false;
  private isCollapsed = false;
  private settingsEl: HTMLDivElement;
  private settingsInputs: Record<string, HTMLInputElement> = {};
  private settingsMsg: HTMLDivElement;
  private actionsEl: HTMLDivElement;
  private lastInputText = '';
  private lastOutputText = '';
  private showInputView = false;
  private toggleBar: HTMLDivElement;
  private inputLabel: HTMLDivElement;
  private tabInput: HTMLSpanElement;
  private tabOutput: HTMLSpanElement;

  constructor() {
    this.locale = detectLocale();
    this.injectStyles();

    this.container = document.createElement('div');
    this.container.id = 'ias-window';

    const header = document.createElement('div');
    header.id = 'ias-header';

    const title = document.createElement('span');
    title.id = 'ias-title';
    title.textContent = 'AI Summarizer';

    const settingsBtn = this.btn('⚙', 'settings', () => this.toggleSettings());
    const pinBtn = this.btn('📌', 'pin', () => this.togglePin());
    const collapseBtn = this.btn('−', 'collapse', () => this.toggleCollapse());
    const closeBtn = this.btn('✕', 'close', () => this.hide());

    header.append(title, settingsBtn, pinBtn, collapseBtn, closeBtn);

    this.body = document.createElement('div');
    this.body.id = 'ias-body';

    this.actionsEl = document.createElement('div');
    this.actionsEl.id = 'ias-actions';

    const tasks: TaskType[] = ['translate', 'summarize', 'keywords', 'semanticTags', 'normalize'];
    for (const task of tasks) {
      const btn = document.createElement('button');
      btn.className = 'ias-action';
      btn.textContent = t(task, this.locale);
      btn.dataset.task = task;
      btn.addEventListener('click', () => this.actionHandler?.(task));
      this.actionsEl.appendChild(btn);
    }

    this.toggleBar = document.createElement('div');
    this.toggleBar.id = 'ias-view-toggle';

    this.tabInput = document.createElement('span');
    this.tabInput.className = 'ias-tab';
    this.tabInput.textContent = t('inputTab', this.locale);
    this.tabInput.addEventListener('click', () => this.setView('input'));

    this.tabOutput = document.createElement('span');
    this.tabOutput.className = 'ias-tab active';
    this.tabOutput.textContent = t('outputTab', this.locale);
    this.tabOutput.addEventListener('click', () => this.setView('output'));

    this.toggleBar.append(this.tabInput, this.tabOutput);

    this.inputLabel = document.createElement('div');
    this.inputLabel.id = 'ias-input-label';

    this.settingsEl = document.createElement('div');
    this.settingsEl.id = 'ias-settings';

    for (const p of SETTINGS_PROVIDERS) {
      const label = document.createElement('label');
      label.textContent = t('apiKeyLabel', this.locale).replace('{provider}', p.name);
      const input = document.createElement('input');
      input.type = 'password';
      input.placeholder = `sk-${p.name.toLowerCase()}...`;
      input.value = GM_getValue(p.key, '');
      this.settingsInputs[p.key] = input;
      label.appendChild(input);
      this.settingsEl.appendChild(label);
    }

    const saveBtn = document.createElement('button');
    saveBtn.className = 'ias-save-btn';
    saveBtn.textContent = t('save', this.locale);
    saveBtn.addEventListener('click', () => this.saveSettings());

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'ias-cancel-btn';
    cancelBtn.textContent = t('cancel', this.locale);
    cancelBtn.addEventListener('click', () => this.toggleSettings());

    this.settingsMsg = document.createElement('div');
    this.settingsMsg.className = 'ias-settings-msg';
    this.settingsMsg.style.display = 'none';

    this.settingsEl.append(saveBtn, cancelBtn, this.settingsMsg);

    this.cacheBadge = document.createElement('span');
    this.cacheBadge.id = 'ias-cache-badge';

    this.textArea = document.createElement('div');
    this.textArea.id = 'ias-text';

    this.body.append(this.actionsEl, this.settingsEl, this.toggleBar, this.inputLabel, this.textArea, this.cacheBadge);
    this.container.append(header, this.body);
    document.body.appendChild(this.container);

    this.enableDrag(header);
  }

  onAction(handler: ActionHandler): void {
    this.actionHandler = handler;
  }

  onSaveSettings(handler: SettingsSaveHandler): void {
    this.settingsSaveHandler = handler;
  }

  show(result: ResultObject, inputText?: string): void {
    this.body.classList.remove('loading', 'error');
    if (inputText !== undefined) this.lastInputText = inputText;
    this.lastOutputText = result.output;
    this.showInputView = false;
    this.updateView(result);
    this.cacheBadge.textContent = result.cached ? `(${t('cached', this.locale)})` : '';
    this.container.style.display = 'block';
  }

  showLoading(): void {
    this.body.classList.add('loading');
    this.body.classList.remove('error');
    this.textArea.textContent = t('processing', this.locale);
    this.container.style.display = 'block';
  }

  showError(message: string): void {
    this.body.classList.remove('loading');
    this.body.classList.add('error');
    this.textArea.textContent = `${t('error', this.locale)}: ${message}`;
    this.container.style.display = 'block';
  }

  hide(): void {
    this.container.style.display = 'none';
  }

  destroy(): void {
    this.container.remove();
    const style = document.getElementById('ias-styles');
    style?.remove();
  }

  private setView(view: 'input' | 'output'): void {
    this.showInputView = view === 'input';
    this.tabInput.classList.toggle('active', this.showInputView);
    this.tabOutput.classList.toggle('active', !this.showInputView);
    this.inputLabel.style.display = this.showInputView ? 'block' : 'none';
    if (this.showInputView) {
      this.inputLabel.textContent = `→ ${t('inputTab', this.locale)}`;
      this.textArea.textContent = this.lastInputText;
    } else {
      this.textArea.textContent = this.lastOutputText;
    }
  }

  private updateView(result: ResultObject): void {
    const hasInput = this.lastInputText.length > 0;
    this.toggleBar.classList.toggle('show', hasInput);
    this.textArea.textContent = result.output;
  }

  private toggleSettings(): void {
    const open = this.settingsEl.classList.toggle('open');
    this.actionsEl.style.display = open ? 'none' : '';
    this.toggleBar.classList.toggle('show', !open);
    this.inputLabel.style.display = 'none';
    this.textArea.style.display = open ? 'none' : '';
    this.cacheBadge.style.display = open ? 'none' : '';
    this.settingsMsg.style.display = 'none';
  }

  private saveSettings(): void {
    const settings: Record<string, string> = {};
    for (const p of SETTINGS_PROVIDERS) {
      settings[p.key] = this.settingsInputs[p.key].value;
    }
    this.settingsSaveHandler?.(settings);
    this.settingsMsg.textContent = t('settingsSaved', this.locale);
    this.settingsMsg.style.display = 'block';
    setTimeout(() => this.toggleSettings(), 1000);
  }

  private togglePin(): void {
    this.isPinned = !this.isPinned;
  }

  private toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
    this.body.style.display = this.isCollapsed ? 'none' : 'block';
  }

  private btn(text: string, titleKey: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'ias-btn';
    b.textContent = text;
    b.title = t(titleKey, this.locale);
    b.addEventListener('click', onClick);
    return b;
  }

  private injectStyles(): void {
    if (document.getElementById('ias-styles')) return;
    const style = document.createElement('style');
    style.id = 'ias-styles';
    style.textContent = STYLES;
    document.head.appendChild(style);
  }

  private enableDrag(handle: HTMLElement): void {
    let x = 0, y = 0, dx = 0, dy = 0;
    const onDown = (e: MouseEvent) => {
      if ((e.target as HTMLElement).tagName === 'BUTTON') return;
      x = e.clientX; y = e.clientY;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    };
    const onMove = (e: MouseEvent) => {
      dx = e.clientX - x; dy = e.clientY - y;
      x = e.clientX; y = e.clientY;
      this.container.style.top = `${this.container.offsetTop + dy}px`;
      this.container.style.right = 'auto';
      this.container.style.left = `${this.container.offsetLeft + dx}px`;
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    };
    handle.addEventListener('mousedown', onDown);
  }
}
