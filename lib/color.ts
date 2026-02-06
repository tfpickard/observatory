export function thermalColormap(value: number): string {
  const v = Math.max(0, Math.min(1, value));
  const r = Math.floor(255 * Math.min(1, v * 2));
  const g = Math.floor(255 * Math.min(1, Math.max(0, 2 * v - 0.5)));
  const b = Math.floor(255 * Math.max(0, 1 - v * 2));
  return `rgb(${r},${g},${b})`;
}

export function hslColor(h: number, s: number, l: number): string {
  return `hsl(${h}, ${s}%, ${l}%)`;
}

export function waveColormap(value: number): string {
  // value in [-1, 1] -> deep blue (neg) -> white (zero) -> bright orange (pos)
  const v = Math.max(-1, Math.min(1, value));
  if (v < 0) {
    const t = 1 + v; // 0 to 1
    const r = Math.floor(t * 200);
    const g = Math.floor(t * 200);
    const b = Math.floor(100 + t * 155);
    return `rgb(${r},${g},${b})`;
  } else {
    const t = v;
    const r = Math.floor(200 + t * 55);
    const g = Math.floor(200 - t * 120);
    const b = Math.floor(200 - t * 180);
    return `rgb(${r},${g},${b})`;
  }
}

export function interferenceColor(value: number): string {
  // value in [-1, 1] -> map to cyan/white brightness
  const intensity = (value + 1) / 2;
  const r = Math.floor(intensity * 100);
  const g = Math.floor(intensity * 220 + 20);
  const b = Math.floor(intensity * 255);
  return `rgb(${r},${g},${b})`;
}

export const PROJECT_COLORS = {
  entropy: "#00ffff",
  membrane: "#ff00ff",
  interference: "#0080ff",
  wikigravity: "#00ff00",
  depgraph: "#ff8800",
  seismic: "#ff3333",
  barycenter: "#ffcc33",
  issdecay: "#00ccff",
  lightning: "#6688ff",
  cables: "#4488ff",
  exoplanets: "#bb66ff",
  redditfield: "#9966dd",
} as const;
