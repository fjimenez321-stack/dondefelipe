/* Los peatones caminan por la vereda, rodeando su manzana. u ∈ [0,4): un lado por unidad. */
import { LW } from '../../core/world_manager.js';
export function posicionEnVereda(l, u) {
  const k = Math.floor(u), f = u - k, m = LW - 10;
  if (k === 0) return { x: l.x + 5 + f * m, y: l.y + 5 };
  if (k === 1) return { x: l.x + LW - 5, y: l.y + 5 + f * m };
  if (k === 2) return { x: l.x + LW - 5 - f * m, y: l.y + LW - 5 };
  return { x: l.x + 5, y: l.y + LW - 5 - f * m };
}
