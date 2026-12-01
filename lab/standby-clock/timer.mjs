export const MAX_SECONDS = 30000;
export function formatDuration(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
export class Countdown {
  constructor(seconds = 300) { this.set(seconds); }
  set(seconds) {
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_SECONDS) throw new RangeError('1秒〜500分で設定してください。');
    this.total = seconds; this.remainingMs = seconds * 1000; this.running = false; this.deadline = 0;
  }
  start(now = Date.now()) {
    if (this.running) return;
    if (this.remainingMs <= 0) this.remainingMs = this.total * 1000;
    this.deadline = now + this.remainingMs; this.running = true;
  }
  tick(now = Date.now()) {
    if (!this.running) return false;
    this.remainingMs = Math.max(0, this.deadline - now);
    if (this.remainingMs > 0) return false;
    this.running = false; return true;
  }
  pause(now = Date.now()) { const ended = this.tick(now); this.running = false; return ended; }
  reset() { this.set(this.total); }
  get seconds() { return Math.ceil(this.remainingMs / 1000); }
  get ratio() { return Math.min(1, Math.max(0, this.remainingMs / (this.total * 1000))); }
}
