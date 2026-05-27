import * as THREE from 'three';

/**
 * TetherSystem — suspension lines from parachute rim → convergence point → CubeSat.
 */
export class TetherSystem {
  constructor(parachute, cubesat, lineCount = 12) {
    this.group = new THREE.Group();
    this.group.name = 'TetherSystem';
    this.parachute = parachute;
    this.cubesat = cubesat;
    this.lineCount = lineCount;

    this.lineMat = new THREE.LineBasicMaterial({
      color: 0x999999,
      transparent: true,
      opacity: 0.7,
      linewidth: 1,
    });

    this.mainTetherMat = new THREE.LineBasicMaterial({
      color: 0xaaaaaa,
      transparent: true,
      opacity: 0.85,
      linewidth: 1,
    });

    this.suspensionLines = [];
    this.mainTether = null;

    this._build();
  }

  _build() {
    // Suspension lines from canopy rim to convergence point
    for (let i = 0; i < this.lineCount; i++) {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(3 * 3); // 3 points per line (rim → mid → convergence)
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const line = new THREE.Line(geo, this.lineMat);
      this.suspensionLines.push(line);
      this.group.add(line);
    }

    // Main tether (convergence → CubeSat)
    const mainGeo = new THREE.BufferGeometry();
    const mainPos = new Float32Array(3 * 2);
    mainGeo.setAttribute('position', new THREE.BufferAttribute(mainPos, 3));
    this.mainTether = new THREE.Line(mainGeo, this.mainTetherMat);
    this.group.add(this.mainTether);
  }

  /** Update line positions each frame */
  update() {
    const chuteWorldPos = new THREE.Vector3();
    this.parachute.group.getWorldPosition(chuteWorldPos);

    const satWorldPos = new THREE.Vector3();
    this.cubesat.group.getWorldPosition(satWorldPos);

    // Convergence point (between parachute bottom and cubesat top)
    const convergence = new THREE.Vector3(
      (chuteWorldPos.x + satWorldPos.x) * 0.5,
      satWorldPos.y + 1.8,
      (chuteWorldPos.z + satWorldPos.z) * 0.5
    );

    // Rim positions in world space
    const rimLocal = this.parachute.getRimPositions(this.lineCount);

    for (let i = 0; i < this.lineCount; i++) {
      const rimWorld = rimLocal[i].clone();
      this.parachute.group.localToWorld(rimWorld);

      // Mid-point with slight sag (catenary approximation)
      const mid = new THREE.Vector3().lerpVectors(rimWorld, convergence, 0.5);
      mid.y -= 0.15; // slight sag

      const positions = this.suspensionLines[i].geometry.attributes.position.array;
      positions[0] = rimWorld.x;
      positions[1] = rimWorld.y;
      positions[2] = rimWorld.z;
      positions[3] = mid.x;
      positions[4] = mid.y;
      positions[5] = mid.z;
      positions[6] = convergence.x;
      positions[7] = convergence.y;
      positions[8] = convergence.z;
      this.suspensionLines[i].geometry.attributes.position.needsUpdate = true;
    }

    // Main tether
    const satTop = satWorldPos.clone();
    satTop.y += 0.75;
    const mainPos = this.mainTether.geometry.attributes.position.array;
    mainPos[0] = convergence.x;
    mainPos[1] = convergence.y;
    mainPos[2] = convergence.z;
    mainPos[3] = satTop.x;
    mainPos[4] = satTop.y;
    mainPos[5] = satTop.z;
    this.mainTether.geometry.attributes.position.needsUpdate = true;
  }
}
