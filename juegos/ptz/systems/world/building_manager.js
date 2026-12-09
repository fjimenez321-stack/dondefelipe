/* Estado de los edificios: averiado (misión activa), reparado (con sus estrellas) o normal. */
import { CIUDAD, findLot } from './city_manager.js';
export function reiniciarEdificios() { for (const l of CIUDAD.lotList) { if (l.site) { l.state = 'idle'; l.okStars = 0; } l.cool = 0; } }
export function marcarReparado(site, estrellas) { const l = findLot(site); if (l && site !== 'Z') { l.state = 'fixed'; l.okStars = estrellas; } }
export function nombreEdificio(tipo) { return CIUDAD.SITE[tipo] ? CIUDAD.SITE[tipo].n : ''; }
export function renombrar(tipo, nombre) { if (CIUDAD.SITE[tipo]) CIUDAD.SITE[tipo].n = nombre; }
