import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * CubeSat + Drag-Sail loaded from a GLB model.
 */
export class CubeSat {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'CubeSat';

    this.loaded = false;
    this.gltfModel = null;

    // We'll create an attach point at the top of the model for tethers
    this.attachPoint = new THREE.Object3D();
    this.attachPoint.position.y = 1.5;
    this.group.add(this.attachPoint);

    // Animation state
    this.swayPhase = Math.random() * Math.PI * 2;
    this.yawPhase = Math.random() * Math.PI * 2;
  }

  /**
   * Load the GLB model. Returns a promise that resolves when ready.
   */
  async load() {
    const loader = new GLTFLoader();

    return new Promise((resolve, reject) => {
      loader.load(
        '/models/Meshy_AI_Drag_Sail_Deployment_0527111242_texture.glb',
        (gltf) => {
          this.gltfModel = gltf.scene;
          const model = gltf.scene;

          // Normalize scale
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          const targetSize = 4.0; // desired size in scene units
          const scale = targetSize / maxDim;
          model.scale.setScalar(scale);

          // Center the model
          box.setFromObject(model);
          const center = box.getCenter(new THREE.Vector3());
          model.position.sub(center);

          // Recalculate after centering
          box.setFromObject(model);
          const newSize = box.getSize(new THREE.Vector3());

          // Update attach point to top of model
          this.attachPoint.position.y = newSize.y * 0.5 + 0.2;

          // Enable shadows on all meshes (GLTF materials are already PBR by default)
          model.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              // Make sure standard materials are double sided if needed
              if (child.material) {
                child.material.side = THREE.DoubleSide;
              }
            }
          });

          this.group.add(model);
          this.loaded = true;
          console.log('[CubeSat] GLB model loaded successfully');
          resolve(this);
        },
        (progress) => {
          if (progress.total) {
            const pct = (progress.loaded / progress.total * 100).toFixed(0);
            console.log(`[CubeSat] Loading GLB... ${pct}%`);
          }
        },
        (error) => {
          console.error('[CubeSat] Error loading GLB model:', error);
          // Fallback: create a simple box placeholder
          this._buildFallback();
          this.loaded = true;
          resolve(this);
        }
      );
    });
  }

  /** Fallback procedural cubesat if FBX fails to load */
  _buildFallback() {
    const bodyGeo = new THREE.BoxGeometry(1.0, 1.4, 1.0);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xb8c0cc,
      metalness: 0.85,
      roughness: 0.3,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);
  }

  /** Animate CubeSat sway and rotation */
  update(time, gyroZ = 0) {
    const t = time;
    // Gentle yaw rotation
    this.group.rotation.y = Math.sin(t * 0.15 + this.yawPhase) * 0.08 + t * 0.02;
    // Pendulum sway
    const swayAmount = 0.06 + Math.abs(gyroZ) * 0.01;
    this.group.rotation.x = Math.sin(t * 0.4 + this.swayPhase) * swayAmount;
    this.group.rotation.z = Math.cos(t * 0.35 + this.swayPhase * 1.3) * swayAmount * 0.7;
  }

  /** Get world position of tether attach point */
  getAttachWorldPos() {
    const v = new THREE.Vector3();
    this.attachPoint.getWorldPosition(v);
    return v;
  }
}
