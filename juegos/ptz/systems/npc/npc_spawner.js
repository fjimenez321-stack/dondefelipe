/* Pone peatones en las veredas (siempre los mismos: semilla fija). */
import { rng } from '../../core/util.js';
import { CIUDAD } from '../world/city_manager.js';
export const PEATONES = [];
export function poblarPeatones() {
  PEATONES.length = 0; const r = rng(99);
  for (const l of CIUDAD.lotList) { if (l.type === 'W' || l.type === 'R') continue; if (r() < .7) PEATONES.push({ l, u: r() * 4, sp: .05 + r() * .05, col: ['#e85d75', '#4f86c6', '#e0a92f', '#58a773', '#fff'][Math.floor(r() * 5)] }); }
}
