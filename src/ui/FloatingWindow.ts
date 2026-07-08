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
`;

interface ActionHandler {
  (task: TaskType): void;
}

export class FloatingWindow {
  private container: HTMLDivElement;
  private body: HTMLDivElement;
  private textArea: HTMLDivElement;
  private cacheBadge: HTMLSpanElement;
  private locale: Locale;
  private actionHandler: ActionHandler | null = null;
  private isPinned = false;
  private isCollapsed = false;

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

    const pinBtn = this.btn('📌', 'pin', () => this.togglePin());
    const collapseBtn = this.btn('−', 'collapse', () => this.toggleCollapse());
    const closeBtn = this.btn('✕', 'close', () => this.hide());

    header.append(title, pinBtn, collapseBtn, closeBtn);

    this.body = document.createElement('div');
    this.body.id = 'ias-body';

    const actions = document.createElement('div');
    actions.id = 'ias-actions';

    const tasks: TaskType[] = ['translate', 'summarize', 'keywords', 'semanticTags', 'normalize'];
    for (const task of tasks) {
      const btn = document.createElement('button');
      btn.className = 'ias-action';
      btn.textContent = t(task, this.locale);
      btn.dataset.task = task;
      btn.addEventListener('click', () => this.actionHandler?.(task));
      actions.appendChild(btn);
    }

    this.cacheBadge = document.createElement('span');
    this.cacheBadge.id = 'ias-cache-badge';

    this.textArea = document.createElement('div');
    this.textArea.id = 'ias-text';

    this.body.append(actions, this.textArea, this.cacheBadge);
    this.container.append(header, this.body);
    document.body.appendChild(this.container);

    this.enableDrag(header);
  }

  onAction(handler: ActionHandler): void {
    this.actionHandler = handler;
  }

  show(result: ResultObject): void {
    this.body.classList.remove('loading', 'error');
    this.textArea.textContent = result.output;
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

  private togglePin(): void {
    this.isPinned = !this.isPinned;
  }

  private toggleCollapse(): void {
    this.isCollapsed = !this.isCollapsed;
    this.body.style.display = this.isCollapsed ? 'none' : 'block';
  }

  private btn(text: string, title: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'ias-btn';
    b.textContent = text;
    b.title = t(title, this.locale);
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
