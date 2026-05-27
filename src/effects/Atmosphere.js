import * as THREE from 'three';

/**
 * Atmospheric layer effects — fog planes at various altitudes and inversion glow.
 */
export class Atmosphere {
  constructor(scene) {
    this.scene = scene;
    this.layers = [];
    this.inversionLayer = null;

    this._buildHazeLayers();
    this._buildInversionIndicator();
  }

  _buildHazeLayers() {
    // Semi-transparent horizontal planes at different altitudes
    const layerData = [
      { y: -20, opacity: 0.15, color: 0x2a3040, scale: 80 },
      { y: -10, opacity: 0.08, color: 0x1a2030, scale: 70 },
      { y: 0,   opacity: 0.05, color: 0x182838, scale: 60 },
      { y: 10,  opacity: 0.04, color: 0x152535, scale: 55 },
      { y: 20,  opacity: 0.03, color: 0x102030, scale: 50 },
    ];

    layerData.forEach(({ y, opacity, color, scale }) => {
      const geo = new THREE.PlaneGeometry(scale, scale);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const plane = new THREE.Mesh(geo, mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.y = y;
      this.scene.add(plane);
      this.layers.push(plane);
    });
  }

  _buildInversionIndicator() {
    // Glowing horizontal band for inversion layer visualisation
    const geo = new THREE.PlaneGeometry(60, 60);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff3d00,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.inversionLayer = new THREE.Mesh(geo, mat);
    this.inversionLayer.rotation.x = -Math.PI / 2;
    this.inversionLayer.position.y = 0;
    this.inversionLayer.visible = false;
    this.scene.add(this.inversionLayer);

    // Ring indicator around inversion
    const ringGeo = new THREE.RingGeometry(8, 25, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff6600,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.inversionRing = new THREE.Mesh(ringGeo, ringMat);
    this.inversionRing.rotation.x = -Math.PI / 2;
    this.inversionRing.position.y = 0;
    this.inversionRing.visible = false;
    this.scene.add(this.inversionRing);
  }

  /** Show/hide inversion layer at a specific scene Y coordinate */
  setInversion(active, sceneY = 0) {
    this.inversionLayer.visible = active;
    this.inversionRing.visible = active;
    if (active) {
      this.inversionLayer.position.y = sceneY;
      this.inversionRing.position.y = sceneY;
    }
  }

  /** Animate layers */
  update(time) {
    if (this.inversionLayer.visible) {
      // Pulsing glow
      const pulse = 0.06 + Math.sin(time * 2) * 0.03;
      this.inversionLayer.material.opacity = pulse;
      this.inversionRing.material.opacity = pulse * 0.7;
      this.inversionRing.rotation.z = time * 0.1;
    }
  }
}
