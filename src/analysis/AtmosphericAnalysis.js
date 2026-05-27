import { TELEMETRY, STABILITY } from '../utils/constants.js';
import { runningAverage } from '../utils/math.js';

/**
 * AtmosphericAnalysis — computes dT/dz and classifies atmospheric stability.
 */
export class AtmosphericAnalysis {
  constructor(frames) {
    this.frames = frames;
    this.window = TELEMETRY.smoothingWindow;

    // Pre-compute smoothed temperatures
    this.smoothedTemp = frames.map((_, i) =>
      runningAverage(frames.map(f => f.temperature), i, this.window)
    );

    // Pre-compute dT/dz for every frame
    this.lapseRates = this._computeLapseRates();
    this.stabilityStates = this.lapseRates.map(lr => this._classify(lr));

    // Find inversion regions
    this.inversionRegions = this._findInversionRegions();
  }

  /** Get analysis at a given frame index */
  getAnalysis(index) {
    const i = Math.max(0, Math.min(index, this.frames.length - 1));
    return {
      dTdz: this.lapseRates[i],
      stability: this.stabilityStates[i],
      isInversion: this.stabilityStates[i] === STABILITY.INVERSION,
      inversionRegions: this.inversionRegions,
    };
  }

  /** Check if a given altitude is within an inversion layer */
  isInInversionLayer(altitude) {
    return this.inversionRegions.some(
      r => altitude >= r.altLow && altitude <= r.altHigh
    );
  }

  /** Compute temperature lapse rate (°C per km) for each frame */
  _computeLapseRates() {
    const rates = [];
    const step = 5; // frames apart for gradient
    for (let i = 0; i < this.frames.length; i++) {
      const lo = Math.max(0, i - step);
      const hi = Math.min(this.frames.length - 1, i + step);
      const dT = this.smoothedTemp[hi] - this.smoothedTemp[lo];
      const dZ = (this.frames[hi].height - this.frames[lo].height) / 1000; // to km
      if (Math.abs(dZ) < 0.001) {
        rates.push(0);
      } else {
        rates.push(dT / dZ);
      }
    }
    return rates;
  }

  /** Classify stability from lapse rate */
  _classify(lapseRate) {
    // Note: data is reversed for descent so dT/dz sign is w.r.t. original ascent
    if (lapseRate > 1.0) return STABILITY.INVERSION;      // temp increasing with alt
    if (lapseRate > -5.0) return STABILITY.STABLE;
    if (lapseRate > -12.0) return STABILITY.NEUTRAL;
    return STABILITY.UNSTABLE;
  }

  /** Find contiguous inversion regions */
  _findInversionRegions() {
    const regions = [];
    let inRegion = false;
    let start = 0;

    for (let i = 0; i < this.stabilityStates.length; i++) {
      const isInv = this.stabilityStates[i] === STABILITY.INVERSION;
      if (isInv && !inRegion) {
        inRegion = true;
        start = i;
      } else if (!isInv && inRegion) {
        inRegion = false;
        regions.push({
          startIndex: start,
          endIndex: i - 1,
          altLow: Math.min(this.frames[start].height, this.frames[i - 1].height),
          altHigh: Math.max(this.frames[start].height, this.frames[i - 1].height),
        });
      }
    }
    if (inRegion) {
      const end = this.frames.length - 1;
      regions.push({
        startIndex: start,
        endIndex: end,
        altLow: Math.min(this.frames[start].height, this.frames[end].height),
        altHigh: Math.max(this.frames[start].height, this.frames[end].height),
      });
    }
    return regions;
  }
}
