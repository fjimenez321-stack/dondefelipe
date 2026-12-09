/* Tráfico: 16 autos que recorren la red vial, frenan si hay algo adelante y empujan al jugador si lo tocan. */
import { lerp, angDiff } from '../../core/util.js';
import { C } from '../../core/world_manager.js';
import { emit } from '../../core/event_bus.js';
import { pickNext, nodoAleatorio } from '../navigation/vehicle_navigation.js';
import { bloqueado } from '../npc/npc_perception.js';
import { car } from './vehicle_controller.js';
export const TRAFICO = [];
export function iniciarTrafico() {
  TRAFICO.length = 0; const cols = ['#d9d9d9', '#4f86c6', '#c0554a', '#e0a92f', '#58a773', '#8c8c99'];
  for (let k = 0; k < 16; k++) { const a = nodoAleatorio(); const n = pickNext(a, null);
    TRAFICO.push({ a, b: n, t: Math.random(), sp: 100 + Math.random() * 50, col: cols[k % cols.length], off: { x: 0, y: 0 }, x: 0, y: 0, ang: 0, stop: 0 }); }
}
export function actualizarTrafico(dt) {
  for (const n of TRAFICO) {
    const ax = n.a.gx * C, ay = n.a.gy * C, bx = n.b.gx * C, by = n.b.gy * C; const len = Math.hypot(bx - ax, by - ay); const dx = (bx - ax) / len, dy = (by - ay) / len;
    const px = lerp(ax, bx, n.t), py = lerp(ay, by, n.t);
    const blocked = bloqueado(n, px, py, dx, dy, car, TRAFICO);
    n.stop = blocked ? 1 : Math.max(0, n.stop - dt);
    if (!blocked && n.stop <= 0) n.t += n.sp * dt / len;
    if (n.t >= 1) { const prev = n.a; n.a = n.b; n.b = pickNext(n.a, prev); n.t = 0; }
    const tr = { x: -dy * 26, y: dx * 26 }; n.off.x += (tr.x - n.off.x) * Math.min(1, dt * 6); n.off.y += (tr.y - n.off.y) * Math.min(1, dt * 6);
    const tx = lerp(ax, bx, n.t) + n.off.x, ty = lerp(ay, by, n.t) + n.off.y; const ta = Math.atan2(dy, dx);
    n.ang = n.ang === 0 && n.x === 0 ? ta : n.ang + angDiff(n.ang, ta) * Math.min(1, dt * 8); n.x = tx; n.y = ty;
    const d = Math.hypot(n.x - car.x, n.y - car.y);
    if (d < 32) { const nx = (car.x - n.x) / (d || 1), ny = (car.y - n.y) / (d || 1); car.x += nx * (32 - d); car.y += ny * (32 - d); if (Math.abs(car.v) > 90) emit('vehiculo:choque', { rapidez: Math.abs(car.v) }); car.v *= .8; n.stop = 1; }
  }
}
