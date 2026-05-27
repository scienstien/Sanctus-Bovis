import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MainScene } from '../scenes/MainScene.js';
import { CubeSat } from '../objects/CubeSat.js';
import { Parachute } from '../objects/Parachute.js';
import { TetherSystem } from '../objects/TetherSystem.js';
import { Atmosphere } from '../effects/Atmosphere.js';
import { Particles } from '../effects/Particles.js';
import { PostProcessing } from '../effects/PostProcessing.js';
import { parseCSV } from '../telemetry/CSVParser.js';
import { TelemetryEngine } from '../telemetry/TelemetryEngine.js';
import { AtmosphericAnalysis } from '../analysis/AtmosphericAnalysis.js';
import { HUD } from '../hud/HUD.js';
import { SCENE, STABILITY, TELEMETRY } from '../utils/constants.js';
import { mapRange, clamp } from '../utils/math.js';

/**
 * SceneDirector — orchestrates the entire visualisation.
 *
 * Lifecycle:
 *   1. Load CSV telemetry + FBX model in parallel
 *   2. Set up scene, camera, objects, effects
 *   3. Run the animation loop, advancing the TelemetryEngine each frame
 *   4. Update all subsystems (3D objects, particles, HUD, graphs, camera)
 */
export class SceneDirector {
  constructor() {
    this.clock = new THREE.Clock();
    this.running = false;
    this.time = 0;

    // Subsystems (created during init)
    this.mainScene = null;
    this.cubesat = null;
    this.parachute = null;
    this.tethers = null;
    this.atmosphere = null;
    this.particles = null;
    this.postProcessing = null;
    this.telemetry = null;
    this.analysis = null;
    this.hud = null;
    this.controls = null;

    this._prevStability = null;
  }

  /** Initialise everything and start the loop. */
  async init() {
    const container = document.getElementById('scene-container');
    if (!container) {
      console.error('[SceneDirector] #scene-container not found');
      return;
    }

    // Show loading state
    const loadingEl = document.getElementById('loading-overlay');

    // ── Scene ──
    this.mainScene = new MainScene(container);

    // ── Load assets in parallel ──
    const [frames] = await Promise.all([
      parseCSV(),
      this._loadModels(),
    ]);

    // ── Telemetry & Analysis ──
    this.telemetry = new TelemetryEngine(frames);
    this.analysis = new AtmosphericAnalysis(frames);

    // ── Objects ──
    // Position parachute above cubesat (the FBX model is a single piece,
    // but we keep the parachute group for tether calculations)
    this.parachute.group.position.y = SCENE.tetherLength;
    this.mainScene.scene.add(this.cubesat.group);
    this.mainScene.scene.add(this.parachute.group);

    // Tethers
    this.tethers = new TetherSystem(this.parachute, this.cubesat, 12);
    this.mainScene.scene.add(this.tethers.group);

    // ── Effects ──
    this.atmosphere = new Atmosphere(this.mainScene.scene);
    this.particles = new Particles(this.mainScene.scene);
    this.postProcessing = new PostProcessing(
      this.mainScene.renderer,
      this.mainScene.scene,
      this.mainScene.camera
    );

    // ── Camera controls ──
    this.controls = new OrbitControls(this.mainScene.camera, this.mainScene.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 150;
    this.controls.target.set(0, 2, 0);
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.3;

    // ── HUD ──
    this.hud = new HUD();
    this.hud.graphs.init();
    this.hud.console.init();

    // ── Resize ──
    window.addEventListener('resize', () => this._onResize());

    // ── Start ──
    if (loadingEl) {
      loadingEl.classList.add('fade-out');
      setTimeout(() => loadingEl.remove(), 800);
    }

    this.telemetry.start();
    this.hud.powerOn();
    this.running = true;
    this._animate();
  }

  async _loadModels() {
    this.cubesat = new CubeSat();
    this.parachute = new Parachute();
    await this.cubesat.load();
  }

  _animate() {
    if (!this.running) return;
    requestAnimationFrame(() => this._animate());

    const dt = this.clock.getDelta();

    // distance check
    let distanceToGround = Infinity;
    if (this.mainScene && this.mainScene.ground) {
        distanceToGround = this.cubesat.group.position.y - this.mainScene.ground.position.y;
    }
    
    if (distanceToGround <= 2.5 && !this._landed) {
        this._landed = true;
        this.telemetry.pause();
        this.hud.alertBanner.show('GROUND PROXIMITY ALERT - SIMULATION HALTED', 'warn', 0);
        this.hud.console.addEntry('Descent halted: Ground threshold reached', 'alert');
    }

    if (!this._landed) {
      this.time += dt;

      // ── Telemetry ──
      this.telemetry.update(dt);
      const data = this.telemetry.getCurrentData();
      const analysisResult = this.analysis.getAnalysis(data.index);

      // ── 3D object positions ──
      const sceneY = mapRange(
        data.altNorm, 0, 1,
        SCENE.baseAltitude, SCENE.baseAltitude + SCENE.descentRange
      );

      this.cubesat.group.position.y = sceneY;
      this.parachute.group.position.y = sceneY + SCENE.tetherLength;

      // Animate
      this.cubesat.update(this.time, data.gyro_z);
      this.parachute.update(this.time);
      this.tethers.update();

      // ── Effects ──
      this.particles.setStability(analysisResult.stability);
      this.particles.setPM25(data.pm25);
      this.particles.update(dt);

      if (analysisResult.isInversion) {
        const invY = mapRange(data.altNorm, 0, 1,
          SCENE.baseAltitude, SCENE.baseAltitude + SCENE.descentRange);
        this.atmosphere.setInversion(true, invY);
      } else {
        this.atmosphere.setInversion(false);
      }
      this.atmosphere.update(this.time);
      
      // ── Post-processing ──
      this.postProcessing.update(this.time);

      // ── HUD ──
      this.hud.updateTelemetry(data, analysisResult, this.telemetry.totalFrames);
      this.hud.updateTimer(this.telemetry.elapsed);
      this.hud.console.setTime(this.telemetry.elapsed);

      if (data.index % 3 === 0) {
        this.hud.graphs.addPoint(
          data.height, data.temperature, data.pm25, data.pressure,
          analysisResult.stability
        );
        this.hud.graphs.draw();
      }

      if (analysisResult.stability !== this._prevStability && this._prevStability !== null) {
        this._onStabilityChange(analysisResult.stability, analysisResult.dTdz);
      }
      this._prevStability = analysisResult.stability;
    }

    // ── Camera follow (continues to allow user to pan around after landing) ──
    const followY = this.cubesat.group.position.y + SCENE.tetherLength * 0.5;
    this.controls.target.y += (followY - this.controls.target.y) * 0.02;
    this.controls.update();

    // ── Render ──
    this.postProcessing.render();
  }

  _onStabilityChange(state, dTdz) {
    const messages = {
      [STABILITY.UNSTABLE]:  'Atmospheric instability detected — superadiabatic conditions',
      [STABILITY.NEUTRAL]:   'Transition to neutral atmospheric profile',
      [STABILITY.STABLE]:    'Stable atmospheric layer encountered — sub-adiabatic',
      [STABILITY.INVERSION]: '⚠ TEMPERATURE INVERSION DETECTED — pollutant trapping likely',
    };
    const types = {
      [STABILITY.UNSTABLE]:  'warn',
      [STABILITY.NEUTRAL]:   'info',
      [STABILITY.STABLE]:    'info',
      [STABILITY.INVERSION]: 'danger',
    };

    const msg = messages[state] || `Stability: ${state}`;
    this.hud.alertBanner.show(msg, types[state] || 'info', 5000);
    this.hud.console.addEntry(msg, types[state] === 'danger' ? 'alert' : 'info');
  }

  _onResize() {
    this.mainScene.onResize();
    const w = this.mainScene._container.clientWidth;
    const h = this.mainScene._container.clientHeight;
    this.postProcessing.setSize(w, h);
  }
}
