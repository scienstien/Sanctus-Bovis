import * as THREE from 'three';
import { COLORS, CAMERA, SCENE } from '../utils/constants.js';

/**
 * MainScene — sets up the Three.js scene, renderer, camera, lighting, and fog.
 */
export class MainScene {
  constructor(container) {
    // ── Renderer ──
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // ── Scene ──
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COLORS.skyTop);
    this.scene.fog = new THREE.FogExp2(COLORS.fogColor, 0.002);

    // ── Camera ──
    const aspect = container.clientWidth / container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, aspect, CAMERA.near, CAMERA.far);
    this.camera.position.set(12, 5, 12);
    this.camera.lookAt(0, 0, 0);

    // ── Lights ──
    // Directional sunlight from upper-left
    this.sunLight = new THREE.DirectionalLight(COLORS.sunColor, 2.0);
    this.sunLight.position.set(-20, 30, 10);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 0.5;
    this.sunLight.shadow.camera.far = 100;
    this.sunLight.shadow.camera.left = -15;
    this.sunLight.shadow.camera.right = 15;
    this.sunLight.shadow.camera.top = 15;
    this.sunLight.shadow.camera.bottom = -15;
    this.scene.add(this.sunLight);

    // Hemisphere light for sky/ground bounce
    this.hemiLight = new THREE.HemisphereLight(0x4488cc, 0x222244, 0.4);
    this.scene.add(this.hemiLight);

    // Ambient fill
    this.ambientLight = new THREE.AmbientLight(COLORS.ambientColor, 0.3);
    this.scene.add(this.ambientLight);

    // Subtle rim light from behind
    this.rimLight = new THREE.DirectionalLight(0x6688cc, 0.5);
    this.rimLight.position.set(5, -10, -15);
    this.scene.add(this.rimLight);

    // ── Sky gradient (large sphere) ──
    this._createSkyDome();

    // ── Ground ──
    this._createGround();

    // ── Resize ──
    this._container = container;
    window.addEventListener('resize', () => this.onResize());
  }

  _createGround() {
    // Barren ground plane at altitude 0 (which is SCENE.baseAltitude)
    const geo = new THREE.PlaneGeometry(400, 400);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x8b7355, // Barren dirt/sand color
      roughness: 0.95,
      metalness: 0.05,
    });
    this.ground = new THREE.Mesh(geo, mat);
    this.ground.rotation.x = -Math.PI / 2;
    // Position ground just below the final telemetry point so it lands gracefully
    this.ground.position.y = SCENE.baseAltitude - 2.0;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    // Add a grid helper for a sense of scale and distance
    const grid = new THREE.GridHelper(400, 80, 0x000000, 0x000000);
    grid.material.opacity = 0.15;
    grid.material.transparent = true;
    grid.position.y = SCENE.baseAltitude - 2.0 + 0.05; // slightly above to prevent z-fighting
    this.scene.add(grid);
  }

  _createSkyDome() {
    const geo = new THREE.SphereGeometry(200, 32, 32);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        topColor:    { value: new THREE.Color(COLORS.skyTop) },
        bottomColor: { value: new THREE.Color(COLORS.skyBottom) },
        offset:      { value: 20 },
        exponent:    { value: 0.6 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPos.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + offset).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.skyDome = new THREE.Mesh(geo, mat);
    this.scene.add(this.skyDome);
  }

  onResize() {
    const w = this._container.clientWidth;
    const h = this._container.clientHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
