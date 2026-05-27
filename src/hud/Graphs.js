import { COLORS, STABILITY } from '../utils/constants.js';

/**
 * Real-time scrolling graphs drawn on 2D Canvas.
 * Three graphs: Temperature, PM2.5, and Pressure vs Altitude.
 */
export class Graphs {
  constructor() {
    this.dataPoints = {
      temp: [],
      pm: [],
      pressure: [],
    };
    this.maxPoints = 150;
    this.canvases = {};
    this.ctxs = {};
    this.inversionRegions = [];
  }

  init() {
    ['temp', 'pm', 'pressure'].forEach(key => {
      const id = key === 'temp' ? 'graph-temp' : key === 'pm' ? 'graph-pm' : 'graph-pressure';
      const canvas = document.getElementById(id);
      if (canvas) {
        // Set actual pixel size
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * 2;
        canvas.height = rect.height * 2;
        this.canvases[key] = canvas;
        this.ctxs[key] = canvas.getContext('2d');
      }
    });
  }

  /** Add a data point */
  addPoint(altitude, temperature, pm25, pressure, stability) {
    this.dataPoints.temp.push({ x: altitude, y: temperature, s: stability });
    this.dataPoints.pm.push({ x: altitude, y: pm25, s: stability });
    this.dataPoints.pressure.push({ x: altitude, y: pressure, s: stability });

    // Trim to max
    Object.keys(this.dataPoints).forEach(key => {
      if (this.dataPoints[key].length > this.maxPoints) {
        this.dataPoints[key].shift();
      }
    });
  }

  /** Redraw all graphs */
  draw() {
    this._drawGraph('temp', 'Temperature (°C)', COLORS.accentCyan, 18, 32);
    this._drawGraph('pm', 'PM2.5 (µg/m³)', COLORS.accentOrange, 0, 35);
    this._drawGraph('pressure', 'Pressure (Pa)', COLORS.accentGreen, 84000, 102000);
  }

  _drawGraph(key, label, color, yMin, yMax) {
    const ctx = this.ctxs[key];
    const canvas = this.canvases[key];
    if (!ctx || !canvas) return;

    const w = canvas.width;
    const h = canvas.height;
    const data = this.dataPoints[key];
    if (data.length < 2) return;

    ctx.clearRect(0, 0, w, h);

    // Auto-range Y
    let autoMin = Infinity, autoMax = -Infinity;
    data.forEach(d => {
      if (d.y < autoMin) autoMin = d.y;
      if (d.y > autoMax) autoMax = d.y;
    });
    const padding = (autoMax - autoMin) * 0.15 || 1;
    const rangeMin = autoMin - padding;
    const rangeMax = autoMax + padding;

    // Background
    ctx.fillStyle = 'rgba(10, 14, 23, 0.8)';
    ctx.fillRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = 'rgba(0, 229, 255, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const gy = (i / 4) * h;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // Inversion region highlights
    data.forEach((d, i) => {
      if (d.s === STABILITY.INVERSION && i > 0) {
        const x0 = ((i - 1) / (data.length - 1)) * w;
        const x1 = (i / (data.length - 1)) * w;
        ctx.fillStyle = 'rgba(255, 23, 68, 0.15)';
        ctx.fillRect(x0, 0, x1 - x0, h);
      }
    });

    // Data line
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';

    data.forEach((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d.y - rangeMin) / (rangeMax - rangeMin)) * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Fill under line (subtle)
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fillStyle = color.replace ? color + '15' : 'rgba(0, 229, 255, 0.06)';
    ctx.globalAlpha = 0.15;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Latest value text
    const latest = data[data.length - 1];
    ctx.fillStyle = color;
    ctx.font = 'bold 18px "Share Tech Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(latest.y.toFixed(1), w - 8, 22);
  }
}
