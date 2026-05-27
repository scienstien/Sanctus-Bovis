import { COLORS, STABILITY } from '../utils/constants.js';
import { fmt, formatTime } from '../utils/math.js';
import { Graphs } from './Graphs.js';
import { Console } from './Console.js';
import { AlertBanner } from './AlertBanner.js';

/**
 * HUD — full telemetry dashboard overlaying the right 30% of the screen.
 */
export class HUD {
  constructor() {
    this.container = document.getElementById('hud');
    this.graphs = new Graphs();
    this.console = new Console();
    this.alertBanner = new AlertBanner();

    this._buildLayout();
    this._cacheElements();

    // State
    this.powered = false;
    this.missionTime = 0;
  }

  _buildLayout() {
    this.container.innerHTML = `
      <div class="hud-header">
        <div class="hud-title">
          <span class="hud-dot"></span>
          LSAC ATMOSPHERIC DESCENT MONITOR
        </div>
        <div class="hud-status" id="hud-status">
          <span class="status-dot offline"></span>
          <span id="status-text">STANDBY</span>
        </div>
      </div>

      <div class="hud-section">
        <div class="hud-section-title">TELEMETRY</div>
        <div class="gauge-grid">
          <div class="gauge-item">
            <div class="gauge-label">ALTITUDE</div>
            <div class="gauge-value" id="g-altitude">---</div>
            <div class="gauge-unit">m</div>
            <div class="gauge-bar-container">
              <div class="gauge-bar" id="g-altitude-bar"></div>
            </div>
          </div>
          <div class="gauge-item">
            <div class="gauge-label">TEMPERATURE</div>
            <div class="gauge-value" id="g-temperature">---</div>
            <div class="gauge-unit">°C</div>
          </div>
          <div class="gauge-item">
            <div class="gauge-label">HUMIDITY</div>
            <div class="gauge-value" id="g-humidity">---</div>
            <div class="gauge-unit">%</div>
          </div>
          <div class="gauge-item">
            <div class="gauge-label">PRESSURE</div>
            <div class="gauge-value" id="g-pressure">---</div>
            <div class="gauge-unit">Pa</div>
          </div>
          <div class="gauge-item">
            <div class="gauge-label">PM2.5</div>
            <div class="gauge-value" id="g-pm25">---</div>
            <div class="gauge-unit">µg/m³</div>
          </div>
          <div class="gauge-item highlight">
            <div class="gauge-label">dT/dz</div>
            <div class="gauge-value" id="g-dtdz">---</div>
            <div class="gauge-unit">°C/km</div>
          </div>
        </div>
      </div>

      <div class="hud-section">
        <div class="hud-section-title">ATMOSPHERIC STATE</div>
        <div class="stability-display">
          <div class="stability-badge" id="stability-badge">STANDBY</div>
          <div class="stability-detail" id="stability-detail">Awaiting sensor data...</div>
        </div>
      </div>

      <div class="hud-section graph-section">
        <div class="hud-section-title">REAL-TIME PROFILES</div>
        <div class="graph-stack" id="graph-stack">
          <div class="graph-container">
            <div class="graph-label">Temperature vs Altitude</div>
            <canvas id="graph-temp" width="320" height="100"></canvas>
          </div>
          <div class="graph-container">
            <div class="graph-label">PM2.5 vs Altitude</div>
            <canvas id="graph-pm" width="320" height="100"></canvas>
          </div>
          <div class="graph-container">
            <div class="graph-label">Pressure vs Altitude</div>
            <canvas id="graph-pressure" width="320" height="100"></canvas>
          </div>
        </div>
      </div>

      <div class="hud-section console-section">
        <div class="hud-section-title">TELEMETRY LOG</div>
        <div class="console-output" id="console-output"></div>
      </div>

      <div class="hud-footer">
        <div class="mission-timer">
          <span class="timer-label">MET</span>
          <span class="timer-value" id="mission-timer">00:00.00</span>
        </div>
        <div class="frame-counter" id="frame-counter">F: 0/1001</div>
      </div>
    `;
  }

  _cacheElements() {
    this.el = {
      altitude:     document.getElementById('g-altitude'),
      altBar:       document.getElementById('g-altitude-bar'),
      temperature:  document.getElementById('g-temperature'),
      humidity:     document.getElementById('g-humidity'),
      pressure:     document.getElementById('g-pressure'),
      pm25:         document.getElementById('g-pm25'),
      dtdz:         document.getElementById('g-dtdz'),
      stabilityBadge: document.getElementById('stability-badge'),
      stabilityDetail: document.getElementById('stability-detail'),
      statusDot:    document.querySelector('.status-dot'),
      statusText:   document.getElementById('status-text'),
      missionTimer: document.getElementById('mission-timer'),
      frameCounter: document.getElementById('frame-counter'),
    };
  }

  /** Power on the HUD (enable visuals) */
  powerOn() {
    this.powered = true;
    this.el.statusDot.classList.remove('offline');
    this.el.statusDot.classList.add('online');
    this.el.statusText.textContent = 'LINKED';
    this.console.addEntry('System initialised — telemetry link established');
    this.console.addEntry('Sensor calibration nominal');
    this.console.addEntry('Beginning atmospheric descent profile...');
  }

  /** Update HUD with current telemetry data */
  updateTelemetry(data, analysis, totalFrames) {
    if (!this.powered) return;

    this.el.altitude.textContent = fmt(data.height, 1);
    this.el.altBar.style.width = `${data.altNorm * 100}%`;
    this.el.temperature.textContent = fmt(data.temperature, 2);
    this.el.humidity.textContent = fmt(data.humidity, 1);
    this.el.pressure.textContent = fmt(data.pressure, 0);
    this.el.pm25.textContent = fmt(data.pm25, 1);
    this.el.dtdz.textContent = fmt(analysis.dTdz, 2);
    this.el.frameCounter.textContent = `F: ${data.index}/${totalFrames}`;

    // Stability badge
    this._updateStabilityBadge(analysis.stability, analysis.dTdz);

    // dT/dz coloring
    this._colorDTDZ(analysis.dTdz, analysis.stability);
  }

  /** Update mission timer */
  updateTimer(elapsed) {
    this.missionTime = elapsed;
    this.el.missionTimer.textContent = formatTime(elapsed);
  }

  _updateStabilityBadge(state, dtdz) {
    const badge = this.el.stabilityBadge;
    badge.textContent = state;
    badge.className = 'stability-badge';

    switch (state) {
      case STABILITY.UNSTABLE:
        badge.classList.add('unstable');
        this.el.stabilityDetail.textContent = `Superadiabatic lapse rate (${fmt(dtdz, 1)} °C/km) — strong convective mixing`;
        break;
      case STABILITY.NEUTRAL:
        badge.classList.add('neutral');
        this.el.stabilityDetail.textContent = `Near-adiabatic conditions (${fmt(dtdz, 1)} °C/km) — moderate vertical mixing`;
        break;
      case STABILITY.STABLE:
        badge.classList.add('stable');
        this.el.stabilityDetail.textContent = `Sub-adiabatic lapse rate (${fmt(dtdz, 1)} °C/km) — suppressed vertical motion`;
        break;
      case STABILITY.INVERSION:
        badge.classList.add('inversion');
        this.el.stabilityDetail.textContent = `⚠ Temperature increasing with altitude (${fmt(dtdz, 1)} °C/km) — pollutant trapping expected`;
        break;
    }
  }

  _colorDTDZ(dtdz, state) {
    const el = this.el.dtdz;
    switch (state) {
      case STABILITY.UNSTABLE:  el.style.color = COLORS.unstable; break;
      case STABILITY.NEUTRAL:   el.style.color = COLORS.neutral; break;
      case STABILITY.STABLE:    el.style.color = COLORS.stable; break;
      case STABILITY.INVERSION: el.style.color = COLORS.inversion; break;
    }
  }
}
