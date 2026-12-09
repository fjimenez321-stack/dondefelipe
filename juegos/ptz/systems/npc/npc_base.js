/* Personajes con nombre (protagonista, personas cercanas, Volta, doña Watt) y sorteo de nombres. */
import { shuffle } from '../../core/util.js';
import { S } from '../../core/save_manager.js';
import { tx } from '../../core/text.js';
import { DB } from '../../core/game_manager.js';
import { cargoTit } from '../missions/mission_manager.js';
export function sortearPareja(gen) { const op = gen === 'm' ? 'f' : 'm'; const p = shuffle(DB.nombres[op]); return { A: { n: p[0], g: op }, B: { n: p[1], g: op } }; }
export function personaje(w) {
  const CR = S.CR, P = DB.personajes;
  if (w === 'P') return { n: CR.nombre, rol: cargoTit(CR.cargo), col: CR.color || '#f4b942', ini: CR.nombre[0] };
  if (w === 'A' || w === 'B') { const q = CR[w]; return { n: q.n, rol: tx(P[w].rol), col: P[w].color, ini: q.n[0] }; }
  const p = P[w]; return { n: p.nombre, rol: p.rol, col: p.color, ini: p.inicial };
}
