export class Cache {
  private ttl: number;

  constructor(ttl: number) {
    this.ttl = ttl;
  }

  get(key: string): string | null {
    const raw = GM_getValue(key, '');
    if (!raw) return null;
    try {
      const entry = JSON.parse(raw);
      if (Date.now() - entry.ts > this.ttl) {
        GM_deleteValue(key);
        return null;
      }
      return entry.value;
    } catch {
      return null;
    }
  }

  set(key: string, value: string): void {
    GM_setValue(key, JSON.stringify({ value, ts: Date.now() }));
  }

  makeKey(text: string, task: string, targetLang?: string): string {
    const raw = `${text}|${task}|${targetLang ?? ''}`;
    let h = 0;
    for (let i = 0; i < raw.length; i++) {
      h = ((h << 5) - h) + raw.charCodeAt(i);
      h |= 0;
    }
    return `ai_${Math.abs(h).toString(36)}`;
  }
}
