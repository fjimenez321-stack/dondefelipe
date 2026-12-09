/* Estadísticas del jugador durante un turno: Felipesos, batería, choques, estrellas, insignias y temas a repasar. */
import { el, $ } from '../../core/util.js';
import { on, emit } from '../../core/event_bus.js';
import { DB } from '../../core/game_manager.js';
import { agregarFx } from '../../core/entity_manager.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { car } from '../vehicles/vehicle_controller.js';

export const P = {};
export function reiniciarStats(fel) {
  Object.assign(P, { fel: fel || 0, battery: 100, crashes: 0, crashCd: 0, shake: 0, badges: new Set(), stars: 0, maxStars: 0, review: [], quickOK: 0, quickN: 0, lowBat: false, groundCd: 0 });
}
reiniciarStats(0);
export function addFel(n) { P.fel = Math.max(0, P.fel + n); }
export function earn(id) { if (P.badges.has(id)) return; P.badges.add(id); AudioFX.nivel(); const b = DB.insignias[id]; emit('hud:toast', { texto: `${b[0]} <b>Insignia:</b> ${b[1]}`, clase: 'badge' }); }
export function repasar(m, c) { P.review.push({ m, c }); }
/* Batería: gasto en reposo + proporcional a la rapidez, escalado por el vehículo. */
export function gastarBateria(dt, rapidezRel, dren) { P.battery = Math.max(0, Math.min(100, P.battery - (0.02 + 0.26 * rapidezRel) * dren * dt)); }
export function cargarBateria(dt) { P.battery = Math.min(100, P.battery + 24 * dt); }
export function enfriar(dt) { P.shake = Math.max(0, P.shake - dt * 1.5); P.crashCd = Math.max(0, P.crashCd - dt); }

on('vehiculo:choque', () => {
  if (P.crashCd > 0) return;
  P.crashCd = .8; P.crashes++; P.battery = Math.max(0, P.battery - 1.5); P.shake = .45; car.v *= .3; AudioFX.choque();
  for (let k = 0; k < 12; k++) agregarFx({ x: car.x, y: car.y, vx: (Math.random() - .5) * 220, vy: (Math.random() - .5) * 220, r: 2 + Math.random() * 2, life: .5, col: Math.random() < .5 ? '#ffe27a' : '#ff8a5c' });
  if (P.crashes % 3 === 1) emit('hud:toast', { texto: '🚧 ¡Choque! Conduce con cuidado: cada choque resta Felipesos en el llamado.', clase: 'bad' });
});
