/* Lo que el jugador puede hacer con el mundo al llegar a un lugar: cargar en un ⚡ cargador o atender un llamado. */
import { G } from '../../core/game_manager.js';
import { T } from '../../core/time_manager.js';
import { ZONE } from '../../core/world_manager.js';
import { agregarFx } from '../../core/entity_manager.js';
import { emit } from '../../core/event_bus.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { CIUDAD } from '../world/city_manager.js';
import { car, frenarEnZona } from '../vehicles/vehicle_controller.js';
import { P, cargarBateria, earn } from './player_stats.js';
import { setAtender, showHint } from '../../ui/hud/hud.js';
import { abrirMision } from '../missions/mission_manager.js';
import { abrirRelampago } from '../interaction/interaction_manager.js';

let atOn = false, pedido = false;
export const atenderVisible = () => atOn;
export function pedirAtender() { pedido = true; }
function mostrarAtender(v) { if (v === atOn) return; atOn = v; setAtender(v); }

export function enfriarCargadores(dt) { for (const l of CIUDAD.chargers) l.cool = Math.max(0, l.cool - dt); }
export function actualizarCargadores(dt) {
  for (const l of CIUDAD.chargers) {
    const d = Math.hypot(l.acc.x - car.x, l.acc.y - car.y);
    if (d < 95 && Math.abs(car.v) < 90 && P.battery < 100) {
      if (l.cool <= 0) { l.cool = 60; if (P.battery < 15) earn('bateria'); abrirRelampago(); }
      cargarBateria(dt); if (Math.random() < .2) AudioFX.carga();
      if (Math.random() < .5) agregarFx({ x: car.x + (Math.random() - .5) * 30, y: car.y + (Math.random() - .5) * 20, vx: 0, vy: -30, r: 3, life: .8, col: '#3ddc97' });
    }
  }
}
/* Llegada al lugar del llamado: frenado asistido y apertura de la misión. */
export function actualizarLlegada(dt, inp) {
  const a = G.active;
  if (!(a && a.phase === 'drive')) { showHint(null); mostrarAtender(false); pedido = false; return; }
  a.timeLeft = Math.max(0, a.timeLeft - dt);
  const d = Math.hypot(a.lot.acc.x - car.x, a.lot.acc.y - car.y);
  if (d < ZONE) {
    mostrarAtender(true); frenarEnZona(inp, dt);
    if (pedido) { pedido = false; G.dwell = 0; mostrarAtender(false); abrirMision(); }
    else if (Math.abs(car.v) < 100) { G.dwell += dt; showHint('Atendiendo llamado…'); if (G.dwell > .35) { G.dwell = 0; mostrarAtender(false); abrirMision(); } }
    else { G.dwell = 0; showHint('📍 Ya estás en la zona: suelta el acelerador y frenas solo'); }
  } else { G.dwell = 0; pedido = false; mostrarAtender(false); showHint(null); }
}
