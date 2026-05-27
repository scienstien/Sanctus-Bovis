import { formatTime } from '../utils/math.js';

/**
 * Scrolling telemetry console log.
 */
export class Console {
  constructor() {
    this.maxEntries = 50;
    this.entries = [];
    this.element = null;
    this.missionTime = 0;
  }

  init() {
    this.element = document.getElementById('console-output');
  }

  /** Set current mission time for timestamps */
  setTime(t) {
    this.missionTime = t;
  }

  /** Add a log entry */
  addEntry(text, type = 'info') {
    const timestamp = formatTime(this.missionTime);
    this.entries.push({ timestamp, text, type });
    if (this.entries.length > this.maxEntries) {
      this.entries.shift();
    }
    this._render();
  }

  _render() {
    if (!this.element) return;

    const html = this.entries.map(e => {
      let cls = 'console-line';
      if (e.type === 'warn') cls += ' console-warn';
      if (e.type === 'alert') cls += ' console-alert';
      if (e.type === 'success') cls += ' console-success';

      return `<div class="${cls}"><span class="console-time">[${e.timestamp}]</span> ${e.text}</div>`;
    }).join('');

    this.element.innerHTML = html;
    this.element.scrollTop = this.element.scrollHeight;
  }
}
