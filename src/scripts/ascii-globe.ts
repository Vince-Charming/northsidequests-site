// Draws a globe in text characters. Used at build time (the still picture) and in the browser (the spin).
// "@" marks Northside as a neighborhood, the same rounded point as the label on the home page.

const COLS = 44;
const ROWS = 22; // characters are about twice as tall as wide, so half as many rows make a round globe
const LAT = 39.16;
export const HOME_LON = -84.54;
const TILT = 20; // degrees the north pole leans toward the viewer
const rad = Math.PI / 180;

/** How far a longitude or latitude is from the nearest grid line, in degrees */
const off = (v: number, step: number) => Math.abs(v - Math.round(v / step) * step);

export function globe(centerLon: number): string {
  const sinT = Math.sin(TILT * rad);
  const cosT = Math.cos(TILT * rad);

  // Where the marker lands on screen (hidden when it is on the far side)
  const dLon = (HOME_LON - centerLon) * rad;
  const hx = Math.cos(LAT * rad) * Math.sin(dLon);
  const hy = Math.sin(LAT * rad) * cosT - Math.cos(LAT * rad) * Math.cos(dLon) * sinT;
  const hz = Math.sin(LAT * rad) * sinT + Math.cos(LAT * rad) * Math.cos(dLon) * cosT;
  const markCol = Math.round(((hx + 1) / 2) * COLS - 0.5);
  const markRow = Math.round(((1 - hy) / 2) * ROWS - 0.5);

  const lines: string[] = [];
  for (let row = 0; row < ROWS; row++) {
    let line = '';
    const y = 1 - ((row + 0.5) / ROWS) * 2;
    for (let col = 0; col < COLS; col++) {
      const x = ((col + 0.5) / COLS) * 2 - 1;
      const d = x * x + y * y;
      if (hz > 0 && row === markRow && col === markCol) line += '@';
      else if (d > 1) line += ' ';
      else if (d > 0.9) line += ':';
      else {
        const z = Math.sqrt(1 - d);
        const lat = Math.asin(y * cosT + z * sinT) / rad;
        const lon = centerLon + Math.atan2(x, z * cosT - y * sinT) / rad;
        const meridian = off(lon, 30) * Math.cos(lat * rad) < 2.6;
        const parallel = off(lat, 30) < 2.6;
        line += meridian && parallel ? '+' : meridian ? '|' : parallel ? '-' : '.';
      }
    }
    lines.push(line);
  }
  return lines.join('\n');
}
