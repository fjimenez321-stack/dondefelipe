/* Gestor de misiones y de la carrera: cola de llamados del cargo, llamado por radio, apertura,
   cierre con estrellas, escenas que gatillan y ascensos. */
import { $, el, clamp } from '../../core/util.js';
import { G, DB, finDelTurno } from '../../core/game_manager.js';
import { S, guardarCarrera, vista } from '../../core/save_manager.js';
import { tx, plantillar } from '../../core/text.js';
import { emit } from '../../core/event_bus.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { findLot } from '../world/city_manager.js';
import { car } from '../vehicles/vehicle_controller.js';
import { P, addFel, earn } from '../player/player_stats.js';
import { buildProg, renderTask } from './mission_base.js';
import { jugarEscena } from '../interaction/interaction_manager.js';
import { setRadio, showHint, toast } from '../../ui/hud/hud.js';

/* ---------- catálogo ---------- */
export const misionPorId = id => DB.misiones.misiones.find(m => m.id === id) || DB.personales.misiones.find(m => m.id === id);
export const cargo = n => DB.carrera.cargos.find(c => c.n === n);
export const cargoTit = n => tx(cargo(n).t);
const amorDe = cg => cg.amor ? [cg.amor] : [];
export const hechasDelCargo = () => { const cg = cargo(S.CR.cargo); return cg.misiones.concat(amorDe(cg)).filter(id => id in S.CR.hechas).length; };
const hechasMain = cg => cg.misiones.filter(id => id in S.CR.hechas).length;

/* ---------- cola del cargo actual ---------- */
export function colaDelCargo() {
  const CR = S.CR, cg = cargo(CR.cargo);
  const q = cg.misiones.filter(id => !(id in CR.hechas)).map(misionPorId);
  if (cg.amor && !(cg.amor in CR.hechas) && vista('c' + cg.n + '_msj')) q.unshift(misionPorId(cg.amor));
  return q;
}
export function totalDelCargo() { const cg = cargo(S.CR.cargo); return cg.misiones.length + (cg.amor ? 1 : 0); }

/* ---------- llamado ---------- */
export function emitirLlamado() {
  const m = plantillar(G.queue.shift()); const lot = findLot(m.site); lot.state = 'broken';
  const d = Math.abs(lot.acc.x - car.x) + Math.abs(lot.acc.y - car.y); const limit = clamp(Math.round(d / 150 + 55), 80, 220);
  G.active = { m, lot, phase: 'drive', timeLimit: limit, timeLeft: limit, pts: 0, errors: 0, crash0: P.crashes, taskIdx: 0, frac: 0 };
  if (m.boss) G.blackout = true;
  AudioFX.radio(); setRadio(m); toast((m.amor ? '📱 ' : '📻 <b>Central:</b> ') + m.radio.replace(/[<>]/g, ''));
  emit('mision:llamado', { m });
}
export function actualizarLlamados(dt) { if (!G.active && G.queue.length) { G.nextCall -= dt; if (G.nextCall <= 0) emitirLlamado(); } }

/* ---------- misión en el lugar ---------- */
export function abrirMision() {
  const a = G.active; a.phase = 'task'; a.frac = a.timeLeft / a.timeLimit; car.v = 0; G.modal = true; AudioFX.premio(); showHint(null);
  const m = a.m; $('#tmIcon').textContent = m.icon; $('#tmTitle').textContent = m.title; $('#tmSub').textContent = m.place; $('#tmStory').textContent = m.story;
  $('#tmBloom').textContent = m.boss ? 'DESAFÍO BOSS' : m.amor ? '💗 Personal' : 'Misión'; $('#tmBloom').className = 'chip' + (m.boss ? ' boss' : '');
  buildProg(); $('#tmPts').textContent = ''; $('#taskModal').classList.remove('hidden');
  const w = $('#tmWork'); w.innerHTML = ''; w.append(el('h3', null, 'Llegaste al lugar'));
  w.append(el('p', 'lead', 'Observa la escena: algo anda mal. Para repararlo tendrás que resolver ' + m.tasks.length + ' desafíos' + (m.boss ? ' (el último es de creación)' : '') + '. Los errores bajan tu calificación de reparación (★).'));
  const b = el('button', 'btn big', '🔧 Comenzar reparación'); b.style.marginTop = '14px'; b.onclick = () => { AudioFX.init(); renderTask(0); }; w.append(b);
}
export function terminarMision() {
  const a = G.active, m = a.m, lot = a.lot; const crashes = P.crashes - a.crash0;
  const stars = a.errors === 0 ? 3 : a.errors <= 2 ? 2 : 1; const fast = a.frac > .4; const bonus = fast ? Math.round(a.pts * .25) : 0; const pen = Math.min(15, crashes * 5); const total = Math.max(0, a.pts + bonus - pen);
  addFel(total); P.stars += stars; P.maxStars += 3; lot.state = 'fixed'; lot.okStars = stars;
  G.done.push({ id: m.id, title: m.title, place: m.place, icon: m.icon, stars, errors: a.errors, pts: total, boss: !!m.boss });
  G.active = null; G.dwell = 0; setRadio(null);
  earn('primer'); if (stars === 3) earn('cero'); if (crashes === 0) earn('prudente'); if (fast && !m.boss) earn('rapido'); if (m.id === 'hidro') earn('agua');
  if (m.boss) { G.blackout = false; earn('jefe'); } else G.nextCall = 7;
  AudioFX.nivel();
  buildProg(m.tasks.length, m); $('#tmBloom').textContent = 'Reparación completa'; $('#tmBloom').className = 'chip'; $('#tmPts').textContent = '';
  const w = $('#tmWork'); w.innerHTML = ''; w.append(el('h3', null, m.boss ? '¡La ciudad volvió a encenderse!' : '¡Reparación lista!'));
  w.append(el('div', 'stars', [1, 2, 3].map(k => `<span class="${k <= stars ? 's' : ''}">★</span>`).join('')));
  w.append(el('div', 'res', `<span>Desafíos</span><span>+${a.pts} 🪙</span><span>Llegaste con tiempo</span><span>${fast ? '+' + bonus + ' 🪙 (bonus)' : 'sin bonus'}</span><span>Choques en el trayecto</span><span>${crashes ? '−' + pen + ' 🪙 (' + crashes + ')' : 'ninguno ✔'}</span><span><b>Total</b></span><span><b>+${total} 🪙</b></span>`));
  const b = el('button', 'btn big', '🚗 Volver a la ruta');
  b.onclick = () => { $('#taskModal').classList.add('hidden'); G.modal = false; trasMision(m, stars); }; w.append(b);
  emit('mision:terminada', { m, estrellas: stars });
}

/* ---------- carrera: qué pasa después de cada misión ---------- */
export function trasMision(m, stars) {
  const CR = S.CR; CR.hechas[m.id] = stars; CR.fel = P.fel; guardarCarrera();
  const cg = cargo(CR.cargo);
  const continuar = () => { if (!G.queue.length && !G.active) { terminarCargo(); return; } G.nextCall = Math.min(G.nextCall, 6); };
  if (m.amor) { jugarEscena(cg.escena_amor, continuar); return; }
  if (cg.amor && !(cg.amor in CR.hechas) && hechasMain(cg) >= 2 && !vista('c' + cg.n + '_msj')) {
    AudioFX.radio(); jugarEscena('c' + cg.n + '_msj', () => { G.queue.unshift(misionPorId(cg.amor)); G.nextCall = 2; continuar(); }); return;
  }
  continuar();
}
export function terminarCargo() {
  const CR = S.CR, cg = cargo(CR.cargo); G.modal = true;
  jugarEscena('c' + cg.n + '_ascenso', () => { CR.cargo = Math.min(6, CR.cargo + 1); guardarCarrera(); emit('carrera:ascenso', { cargo: CR.cargo }); finDelTurno(true); });
}
