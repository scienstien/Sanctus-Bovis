// ── Color palette ──────────────────────────────────────────────────
export const COLORS = {
  // HUD / UI
  bgPrimary:    '#0a0e17',
  bgPanel:      'rgba(12, 18, 32, 0.85)',
  bgPanelLight: 'rgba(20, 28, 48, 0.7)',
  accentCyan:   '#00e5ff',
  accentGreen:  '#00e676',
  accentOrange: '#ff9100',
  accentRed:    '#ff1744',
  textPrimary:  '#e0e6f0',
  textDim:      '#7a8ba8',
  gridLine:     'rgba(0, 229, 255, 0.08)',

  // Stability states
  unstable:   '#ff6d00',
  neutral:    '#78909c',
  stable:     '#29b6f6',
  inversion:  '#ff1744',

  // 3-D scene
  skyTop:       0x4a90e2,
  skyBottom:    0x87ceeb,
  sunColor:     0xffffff,
  ambientColor: 0x667788,
  fogColor:     0x87ceeb,

  // CubeSat materials
  aluminumBase: 0xb8c0cc,
  solarPanel:   0x0d1f3c,
  solarCell:    0x1a3a6a,
  antenna:      0x3a3a3a,

  // Parachute
  canopyMain:   0xd8dce6,
  canopySeam:   0x9098a8,

  // Particles
  pollutantWarm:  0xffab40,
  pollutantCool:  0x42a5f5,
  pollutantTrap:  0xff6e40,
};

// ── Scene scale ────────────────────────────────────────────────────
export const SCENE = {
  cubesatScale:       1.0,     // visual scale multiplier
  parachuteRadius:    2.5,     // canopy radius
  tetherLength:       5.0,     // main tether length
  descentRange:       60,      // total Y travel in scene units
  baseAltitude:       -25,     // bottom of descent in scene Y
};

// ── Telemetry ──────────────────────────────────────────────────────
export const TELEMETRY = {
  csvPath:            '/data/synthetic_telemetry.csv',
  playbackDuration:   90,      // seconds for full replay
  smoothingWindow:    15,      // frames for lapse-rate smoothing
  dryAdiabaticLapse:  -9.8,    // °C / km
};

// ── Stability thresholds ───────────────────────────────────────────
export const STABILITY = {
  UNSTABLE:   'UNSTABLE',
  NEUTRAL:    'NEUTRAL',
  STABLE:     'STABLE',
  INVERSION:  'INVERSION DETECTED',
};

// ── Camera keyframes (overridden by SceneDirector) ─────────────────
export const CAMERA = {
  fov:   45,
  near:  0.1,
  far:   500,
  startDistance: 18,
};
