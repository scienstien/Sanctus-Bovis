/** Linear interpolation */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Clamp value between min and max */
export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/** Map value from one range to another */
export function mapRange(value, inMin, inMax, outMin, outMax) {
  return outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin);
}

/** Smooth-step (Hermite interpolation) */
export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Running average over a window */
export function runningAverage(arr, index, windowSize) {
  const half = Math.floor(windowSize / 2);
  const start = Math.max(0, index - half);
  const end = Math.min(arr.length - 1, index + half);
  let sum = 0;
  let count = 0;
  for (let i = start; i <= end; i++) {
    sum += arr[i];
    count++;
  }
  return sum / count;
}

/** Format seconds as MM:SS.ss */
export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`;
}

/** Format number with fixed decimals */
export function fmt(n, decimals = 1) {
  return Number(n).toFixed(decimals);
}
