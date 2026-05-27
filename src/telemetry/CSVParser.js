import { TELEMETRY } from '../utils/constants.js';

/**
 * Parse the synthetic_telemetry.csv into an array of frame objects.
 * The CSV data goes from low→high altitude; we reverse it for descent.
 */
export async function parseCSV(url = TELEMETRY.csvPath) {
  const resp = await fetch(url);
  const text = await resp.text();
  const lines = text.trim().split(/\r?\n/);
  const headers = lines[0].split(',');

  const raw = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = lines[i].split(',');
    if (vals.length < headers.length) continue;
    raw.push({
      time_s:      parseFloat(vals[0]),
      height:      parseFloat(vals[1]),
      pressure:    parseFloat(vals[2]),
      imu:         parseFloat(vals[3]),
      temperature: parseFloat(vals[4]),
      humidity:     parseFloat(vals[5]),
      pm25:        parseFloat(vals[6]),
      gyro_z:      parseFloat(vals[7]),
    });
  }

  // Reverse for descent (high altitude → low altitude)
  raw.reverse();

  // Normalise time to start at 0
  const tStart = raw[0].time_s;
  raw.forEach(f => { f.time_s -= tStart; });
  // Make time increasing (since we reversed, time_s would be decreasing)
  const tMax = Math.abs(raw[raw.length - 1].time_s);
  raw.forEach(f => { f.time_s = tMax - Math.abs(f.time_s); });

  return raw;
}
