import { COLORS } from '../utils/constants.js';

/**
 * AlertBanner — full-width notification banner for atmospheric events.
 * Shows inversion detections, stability transitions, etc.
 */
export class AlertBanner {
  constructor() {
    this.element = null;
    this.timeout = null;
    this._build();
  }

  _build() {
    this.element = document.createElement('div');
    this.element.className = 'alert-banner';
    this.element.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 1000;
      padding: 10px 24px;
      text-align: center;
      font-family: 'Share Tech Mono', monospace;
      font-size: 14px;
      letter-spacing: 1px;
      transform: translateY(-100%);
      transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      pointer-events: none;
    `;
    document.body.appendChild(this.element);
  }

  /**
   * Show an alert message.
   * @param {string} message - The alert text
   * @param {'info'|'warn'|'danger'|'success'} type - Alert type
   * @param {number} duration - Display time in ms (0 = persistent)
   */
  show(message, type = 'info', duration = 4000) {
    const colors = {
      info:    { bg: 'rgba(0, 229, 255, 0.15)', border: COLORS.accentCyan, text: COLORS.accentCyan },
      warn:    { bg: 'rgba(255, 145, 0, 0.15)', border: COLORS.accentOrange, text: COLORS.accentOrange },
      danger:  { bg: 'rgba(255, 23, 68, 0.15)', border: COLORS.accentRed, text: COLORS.accentRed },
      success: { bg: 'rgba(0, 230, 118, 0.15)', border: COLORS.accentGreen, text: COLORS.accentGreen },
    };

    const c = colors[type] || colors.info;
    this.element.style.background = c.bg;
    this.element.style.borderBottom = `1px solid ${c.border}`;
    this.element.style.color = c.text;
    this.element.style.backdropFilter = 'blur(10px)';
    this.element.textContent = `▸ ${message}`;
    this.element.style.transform = 'translateY(0)';

    if (this.timeout) clearTimeout(this.timeout);
    if (duration > 0) {
      this.timeout = setTimeout(() => this.hide(), duration);
    }
  }

  hide() {
    this.element.style.transform = 'translateY(-100%)';
  }
}
