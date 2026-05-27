import * as THREE from 'three';
import { COLORS, STABILITY } from '../utils/constants.js';

/**
 * Pollutant particle system — visualises PM dispersion and trapping behaviour.
 */
export class Particles {
  constructor(scene) {
    this.scene = scene;
    this.count = 3000;
    this.stability = STABILITY.NEUTRAL;
    this.inversionAltitude = null;  // scene Y coordinate of inversion layer
    this.pm25 = 15;

    this._build();
  }

  _build() {
    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count * 3);
    this.colors = new Float32Array(this.count * 3);
    this.sizes = new Float32Array(this.count);
    this.lifetimes = new Float32Array(this.count);

    const baseColor = new THREE.Color(COLORS.pollutantWarm);

    for (let i = 0; i < this.count; i++) {
      this._initParticle(i);
      // Colours
      const ci = i * 3;
      const variation = 0.8 + Math.random() * 0.4;
      this.colors[ci]     = baseColor.r * variation;
      this.colors[ci + 1] = baseColor.g * variation;
      this.colors[ci + 2] = baseColor.b * variation;
      this.sizes[i] = 0.05 + Math.random() * 0.15;
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));

    const mat = new THREE.PointsMaterial({
      size: 0.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(this.geometry, mat);
    this.scene.add(this.points);
  }

  _initParticle(i) {
    const pi = i * 3;
    this.positions[pi]     = (Math.random() - 0.5) * 30;
    this.positions[pi + 1] = (Math.random() - 0.5) * 40;
    this.positions[pi + 2] = (Math.random() - 0.5) * 30;

    this.velocities[pi]     = (Math.random() - 0.5) * 0.02;
    this.velocities[pi + 1] = (Math.random() - 0.3) * 0.02;
    this.velocities[pi + 2] = (Math.random() - 0.5) * 0.02;

    this.lifetimes[i] = Math.random() * 200 + 100;
  }

  /** Update stability state and inversion altitude */
  setStability(state, invAlt = null) {
    this.stability = state;
    this.inversionAltitude = invAlt;
  }

  /** Update PM2.5 value */
  setPM25(val) {
    this.pm25 = val;
  }

  /** Animate particles */
  update(dt) {
    const speed = dt * 60; // normalise to ~60fps
    const pmFactor = this.pm25 / 15; // normalised around baseline

    for (let i = 0; i < this.count; i++) {
      const pi = i * 3;

      this.lifetimes[i] -= speed;
      if (this.lifetimes[i] <= 0) {
        this._initParticle(i);
        continue;
      }

      let vx = this.velocities[pi];
      let vy = this.velocities[pi + 1];
      let vz = this.velocities[pi + 2];
      const y = this.positions[pi + 1];

      switch (this.stability) {
        case STABILITY.UNSTABLE:
          // Fast upward dispersion, wide spread
          vy += 0.003 * speed;
          vx += (Math.random() - 0.5) * 0.004 * speed;
          vz += (Math.random() - 0.5) * 0.004 * speed;
          break;

        case STABILITY.NEUTRAL:
          // Moderate random drift
          vx += (Math.random() - 0.5) * 0.002 * speed;
          vy += (Math.random() - 0.5) * 0.001 * speed;
          vz += (Math.random() - 0.5) * 0.002 * speed;
          break;

        case STABILITY.STABLE:
          // Slow drift, slight accumulation
          vy -= 0.0005 * speed;
          vx += (Math.random() - 0.5) * 0.001 * speed;
          vz += (Math.random() - 0.5) * 0.001 * speed;
          break;

        case STABILITY.INVERSION:
          // Trapped below inversion layer
          if (this.inversionAltitude !== null && y > this.inversionAltitude) {
            vy = -Math.abs(vy) * 1.5; // push back down
            vy -= 0.005 * speed;
          } else {
            // Accumulate below layer
            vy *= 0.95;
            vx += (Math.random() - 0.5) * 0.001 * speed;
            vz += (Math.random() - 0.5) * 0.001 * speed;
          }
          break;
      }

      // Damping
      vx *= 0.98;
      vy *= 0.98;
      vz *= 0.98;

      this.velocities[pi]     = vx;
      this.velocities[pi + 1] = vy;
      this.velocities[pi + 2] = vz;

      this.positions[pi]     += vx * speed;
      this.positions[pi + 1] += vy * speed;
      this.positions[pi + 2] += vz * speed;

      // Boundary wrapping
      if (Math.abs(this.positions[pi]) > 25) this.positions[pi] *= -0.5;
      if (this.positions[pi + 1] > 30) this.positions[pi + 1] = -20;
      if (this.positions[pi + 1] < -25) this.positions[pi + 1] = -20 + Math.random() * 5;
      if (Math.abs(this.positions[pi + 2]) > 25) this.positions[pi + 2] *= -0.5;

      // Color shift based on state
      const ci = i * 3;
      if (this.stability === STABILITY.INVERSION) {
        const trapped = new THREE.Color(COLORS.pollutantTrap);
        this.colors[ci]     = trapped.r * (0.8 + Math.random() * 0.4);
        this.colors[ci + 1] = trapped.g * (0.8 + Math.random() * 0.2);
        this.colors[ci + 2] = trapped.b * (0.6 + Math.random() * 0.2);
      }
    }

    // Opacity based on PM levels
    this.points.material.opacity = 0.3 + pmFactor * 0.35;

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.color.needsUpdate = true;
  }
}
