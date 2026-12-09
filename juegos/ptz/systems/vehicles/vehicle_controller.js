/* Física del vehículo del jugador: acelerar, frenar, girar y chocar con manzanas y bordes. */
import { clamp } from '../../core/util.js';
import { RW, LW, WORLD } from '../../core/world_manager.js';
import { emit } from '../../core/event_bus.js';
import { vecinas } from '../world/sector_manager.js';
import { VEH } from './vehicle_base.js';

export const car = { x: 0, y: 0, a: -Math.PI / 2, v: 0, brake: false };
export function ubicar(x, y, a) { car.x = x; car.y = y; car.a = a; car.v = 0; }

/* inp: {up, down, left, right, space}; sinBateria: no hay tracción. */
export function conducir(inp, dt, sinBateria) {
  const V = VEH.cur, MAXV = V.maxv, sgn = Math.sign(car.v); car.brake = false;
  if (inp.up && !sinBateria) car.v += V.acc * (1 - Math.max(0, car.v) / MAXV * .65) * dt;
  if (inp.down) { if (car.v > 8) { car.v -= 460 * dt; car.brake = true; } else if (!sinBateria) car.v -= 170 * dt; }
  if (inp.space) { car.v -= sgn * Math.min(Math.abs(car.v), 560 * dt); car.brake = true; }
  if (!inp.up && !inp.down && !inp.space) car.v -= sgn * Math.min(Math.abs(car.v), 120 * dt);   // roce
  if (sinBateria) car.v -= sgn * Math.min(Math.abs(car.v), 200 * dt);
  car.v = clamp(car.v, -110, MAXV);
  const turn = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  car.a += turn * 2.7 * dt * clamp(car.v / 45, -1, 1) * (1 - .3 * Math.abs(car.v) / MAXV);
  car.x += Math.cos(car.a) * car.v * dt; car.y += Math.sin(car.a) * car.v * dt;
  colisionar();
}
/* Frenado asistido dentro del círculo de llegada. */
export function frenarEnZona(inp, dt) {
  if (!inp.up && !inp.down && !inp.space) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 320 * dt);
  if (car.v > 90) car.v = Math.max(90, car.v - 700 * dt);
}
function pushOut(px, py, r, l) {
  const cx = clamp(px, l.x, l.x + LW), cy = clamp(py, l.y, l.y + LW); let dx = px - cx, dy = py - cy; const d2 = dx * dx + dy * dy; if (d2 >= r * r) return null;
  if (d2 < 1e-6) { const L = px - l.x, Rr = l.x + LW - px, T = py - l.y, B = l.y + LW - py, m = Math.min(L, Rr, T, B); if (m === L) return { x: -(L + r), y: 0 }; if (m === Rr) return { x: Rr + r, y: 0 }; if (m === T) return { x: 0, y: -(T + r) }; return { x: 0, y: B + r }; }
  const d = Math.sqrt(d2), pen = r - d; return { x: dx / d * pen, y: dy / d * pen };
}
function colisionar() {
  let hit = 0;
  for (let it = 0; it < 2; it++) {
    const pts = [[Math.cos(car.a) * 11, Math.sin(car.a) * 11], [-Math.cos(car.a) * 11, -Math.sin(car.a) * 11]];
    for (const l of vecinas(car.x, car.y)) for (const p of pts) { const o = pushOut(car.x + p[0], car.y + p[1], 13, l); if (o) { car.x += o.x; car.y += o.y; hit = Math.max(hit, Math.hypot(o.x, o.y)); } }
  }
  const lo = -RW / 2 + 20, hi = WORLD + RW / 2 - 20;
  if (car.x < lo) { car.x = lo; hit = Math.max(hit, 3); } if (car.x > hi) { car.x = hi; hit = Math.max(hit, 3); }
  if (car.y < lo) { car.y = lo; hit = Math.max(hit, 3); } if (car.y > hi) { car.y = hi; hit = Math.max(hit, 3); }
  if (hit > .5) { const sp = Math.abs(car.v); if (sp > 110) emit('vehiculo:choque', { rapidez: sp }); car.v *= .9; }
}
