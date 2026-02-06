export interface Vec2 {
  x: number;
  y: number;
}

export function verletIntegration(
  pos: Vec2,
  vel: Vec2,
  acc: Vec2,
  dt: number
): { pos: Vec2; vel: Vec2 } {
  const newPos = {
    x: pos.x + vel.x * dt + 0.5 * acc.x * dt * dt,
    y: pos.y + vel.y * dt + 0.5 * acc.y * dt * dt,
  };
  const newVel = {
    x: vel.x + acc.x * dt,
    y: vel.y + acc.y * dt,
  };
  return { pos: newPos, vel: newVel };
}

export function calculateGravity(
  pos1: Vec2,
  mass1: number,
  pos2: Vec2,
  mass2: number,
  G: number = 1.0,
  softening: number = 10
): Vec2 {
  const dx = pos2.x - pos1.x;
  const dy = pos2.y - pos1.y;
  const r2 = dx * dx + dy * dy + softening * softening;
  const r = Math.sqrt(r2);
  const F = (G * mass1 * mass2) / r2;
  return { x: (F * dx) / r, y: (F * dy) / r };
}

export function distance(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function normalize(v: Vec2): Vec2 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y);
  if (len === 0) return { x: 0, y: 0 };
  return { x: v.x / len, y: v.y / len };
}

export function randomNormal(): number {
  let u = 0,
    v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}
