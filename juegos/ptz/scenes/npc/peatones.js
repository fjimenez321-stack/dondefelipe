/* Dibujo de peatones (solo los cercanos a la cámara). */
import { T } from '../../core/time_manager.js';
import { PEATONES } from '../../systems/npc/npc_spawner.js';
import { posicionPeaton } from '../../systems/npc/npc_ai.js';
import { person } from '../props/props.js';
export function dibujarPeatones(c, cam, R) {
  for (const p of PEATONES) { const l = p.l; if (Math.abs(l.cx - cam.x) > R || Math.abs(l.cy - cam.y) > R) continue; const q = posicionPeaton(p, T.anim); person(c, q.x, q.y, p.col); }
}
