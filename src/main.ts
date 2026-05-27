// @ts-ignore — JS modules, no type declarations
import { SceneDirector } from './director/SceneDirector.js';
import './style.css';

/**
 * LSAC Atmospheric Descent Visualiser
 *
 * Entry point — creates the page layout then hands off
 * to SceneDirector for 3D + telemetry orchestration.
 */

// Build page DOM
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <!-- Loading overlay -->
  <div id="loading-overlay">
    <div class="loading-content">
      <div class="loading-spinner"></div>
      <div class="loading-title">LSAC ATMOSPHERIC DESCENT</div>
      <div class="loading-subtitle">Initialising telemetry &amp; 3D payload model…</div>
    </div>
  </div>

  <!-- 3D Scene viewport -->
  <div id="scene-container"></div>

  <!-- Telemetry HUD panel -->
  <div id="hud"></div>
`;

// Boot the visualiser
const director = new SceneDirector();
director.init().catch((err: unknown) => {
  console.error('Failed to initialise visualiser:', err);
});

