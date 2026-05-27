import { TELEMETRY } from '../utils/constants.js';
import { lerp, clamp } from '../utils/math.js';

/**
 * TelemetryEngine — drives playback of parsed CSV frames.
 *
 * Provides interpolated data at any simulation time and emits callbacks.
 */
export class TelemetryEngine {
  constructor(frames) {
    this.frames = frames;
    this.totalFrames = frames.length;
    this.duration = TELEMETRY.playbackDuration;

    // Altitude range for normalisation
    this.altMin = Infinity;
    this.altMax = -Infinity;
    frames.forEach(f => {
      if (f.height < this.altMin) this.altMin = f.height;
      if (f.height > this.altMax) this.altMax = f.height;
    });

    this.currentIndex = 0;
    this.progress = 0;        // 0→1
    this.elapsed = 0;
    this.playing = false;
    this.speed = 1.0;

    // Callbacks
    this.onFrame = null;       // (interpolatedData, index, progress) => {}
    this.onComplete = null;
  }

  start() { this.playing = true; }
  pause() { this.playing = false; }
  reset() { this.elapsed = 0; this.progress = 0; this.currentIndex = 0; }

  /** Returns the current interpolated frame data */
  getCurrentData() {
    return this._interpolate(this.progress);
  }

  /** Returns raw frame at index */
  getFrame(i) {
    return this.frames[clamp(i, 0, this.totalFrames - 1)];
  }

  /** Advance simulation by dt seconds (call each rAF) */
  update(dt) {
    if (!this.playing) return;

    this.elapsed += dt * this.speed;
    this.progress = clamp(this.elapsed / this.duration, 0, 1);
    this.currentIndex = Math.floor(this.progress * (this.totalFrames - 1));

    const data = this._interpolate(this.progress);

    if (this.onFrame) {
      this.onFrame(data, this.currentIndex, this.progress);
    }

    if (this.progress >= 1 && this.onComplete) {
      this.playing = false;
      this.onComplete();
    }
  }

  /** Interpolate between two adjacent frames */
  _interpolate(progress) {
    const exactIndex = progress * (this.totalFrames - 1);
    const i = Math.floor(exactIndex);
    const t = exactIndex - i;
    const a = this.frames[clamp(i, 0, this.totalFrames - 1)];
    const b = this.frames[clamp(i + 1, 0, this.totalFrames - 1)];

    return {
      time_s:      lerp(a.time_s, b.time_s, t),
      height:      lerp(a.height, b.height, t),
      pressure:    lerp(a.pressure, b.pressure, t),
      imu:         lerp(a.imu, b.imu, t),
      temperature: lerp(a.temperature, b.temperature, t),
      humidity:    lerp(a.humidity, b.humidity, t),
      pm25:        lerp(a.pm25, b.pm25, t),
      gyro_z:      lerp(a.gyro_z, b.gyro_z, t),
      index: i,
      progress,
      // Normalised altitude 0–1 (1 = max altitude, 0 = ground)
      altNorm: (lerp(a.height, b.height, t) - this.altMin) / (this.altMax - this.altMin),
    };
  }
}
