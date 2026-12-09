/* Red vial: los nodos son las intersecciones de la cuadrícula; los autos eligen al azar sin dar media vuelta. */
import { N } from '../../core/world_manager.js';
export function neighbors(n) { const r = []; if (n.gx > 0) r.push({ gx: n.gx - 1, gy: n.gy }); if (n.gx < N) r.push({ gx: n.gx + 1, gy: n.gy }); if (n.gy > 0) r.push({ gx: n.gx, gy: n.gy - 1 }); if (n.gy < N) r.push({ gx: n.gx, gy: n.gy + 1 }); return r; }
export function pickNext(a, prev) { let ns = neighbors(a); if (prev) { const f = ns.filter(n => !(n.gx === prev.gx && n.gy === prev.gy)); if (f.length) ns = f; } return ns[Math.floor(Math.random() * ns.length)]; }
export function nodoAleatorio() { return { gx: Math.floor(Math.random() * (N + 1)), gy: Math.floor(Math.random() * (N + 1)) }; }
