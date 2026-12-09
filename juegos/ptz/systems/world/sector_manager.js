/* Consultas espaciales: qué manzanas hay cerca de un punto y cuáles se ven en pantalla. */
import { clamp } from '../../core/util.js';
import { C, N, LW } from '../../core/world_manager.js';
import { CIUDAD } from './city_manager.js';
export function celda(x, y) { return { i: clamp(Math.floor(x / C), 0, N - 1), j: clamp(Math.floor(y / C), 0, N - 1) }; }
export function vecinas(x, y) {
  const { i: ci, j: cj } = celda(x, y), r = [];
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; r.push(CIUDAD.lots[j][i]); }
  return r;
}
export function visibles(cx, cy, R) { return CIUDAD.lotList.filter(l => !(Math.abs(l.cx - cx) > R + LW || Math.abs(l.cy - cy) > R + LW)); }
