import * as THREE from 'three';
import { SCENE } from '../utils/constants.js';

/**
 * Parachute — the drag sail is part of the FBX model loaded in CubeSat.
 * This class provides tether attachment rim positions and animation API
 * that the rest of the system expects, but delegates rendering to the
 * FBX model.
 *
 * We keep a visible group offset above the CubeSat for tether attachment
 * point calculations.
 */
export class Parachute {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'Parachute';

    this.numGores = 14;
    this.radius = SCENE.parachuteRadius;

    // Animation
    this.swayPhase = Math.random() * Math.PI * 2;
  }

  /** Get positions on a virtual rim for tether attachment */
  getRimPositions(count) {
    const positions = [];
    const phi = Math.PI * 0.55; // bottom edge of virtual canopy
    const r = this.radius * Math.sin(phi) * 0.6; // tighter radius since FBX model is one piece
    const y = this.radius * Math.cos(phi) * 0.85;
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      positions.push(new THREE.Vector3(
        r * Math.cos(theta),
        y,
        r * Math.sin(theta)
      ));
    }
    return positions;
  }

  /** Animate parachute sway (slightly leads CubeSat motion) */
  update(time) {
    const t = time;
    this.group.rotation.x = Math.sin(t * 0.3 + this.swayPhase) * 0.03;
    this.group.rotation.z = Math.cos(t * 0.25 + this.swayPhase * 0.7) * 0.025;
    // Gentle yaw
    this.group.rotation.y = Math.sin(t * 0.1) * 0.02;
  }
}
