/* HUD: datos del jugador, radio de la Central, avisos (toasts), pista y botón «Atender». */
import { $, el } from '../../core/util.js';
import { on } from '../../core/event_bus.js';
import { G } from '../../core/game_manager.js';
import { T } from '../../core/time_manager.js';
import { cam } from '../../core/world_manager.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { car } from '../../systems/vehicles/vehicle_controller.js';
import { P } from '../../systems/player/player_stats.js';
import { hechasDelCargo } from '../../systems/missions/mission_manager.js';
import { S } from '../../core/save_manager.js';

export function toast(txt, cls = '') { const t = el('div', 'toast ' + cls, txt); $('#toasts').append(t); setTimeout(() => t.remove(), cls === 'badge' ? 4500 : 6500); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); }
on('hud:toast', d => toast(d.texto, d.clase));
export function limpiarToasts() { $('#toasts').innerHTML = ''; }
export function setRadio(m) {
  const r = $('#radio'); r.classList.remove('alert', 'boss');
  if (!m) { $('#rIcon').textContent = '📻'; $('#rTitle').textContent = 'Esperando llamado de la Central…'; $('#rSub').textContent = 'Recorre la ciudad. Pronto recibirás una misión.'; $('#rBar').style.width = '100%'; return; }
  $('#rIcon').textContent = m.icon; $('#rTitle').textContent = m.title; r.classList.add(m.boss ? 'boss' : 'alert');
}
export function setAtender(v) { $('#bAtender').classList.toggle('hidden', !v); }
let hintOn = null;
export function showHint(t) { if (t === hintOn) return; hintOn = t; const h = $('#hint'); if (!t) h.classList.add('hidden'); else { h.textContent = t; h.classList.remove('hidden'); } }
export function toggleMute() { const m = AudioFX.mute(); $('#bMute').textContent = m ? '🔇' : '🔊'; }
export function toggleCam() { cam.modo = cam.modo === 'rot' ? 'fixed' : 'rot'; toast('🎥 Cámara: ' + (cam.modo === 'rot' ? 'gira con el vehículo' : 'fija (norte arriba)')); }
const fmtDist = () => { const a = G.active.lot.acc; return Math.round(Math.hypot(a.x - car.x, a.y - car.y) / 10); };
export function actualizarHUD() {
  $('#hFel').textContent = P.fel; $('#hProg').textContent = (S.CR ? hechasDelCargo() : G.done.length) + '/' + G.total;
  $('#hBat').style.width = P.battery + '%'; $('#hBat').style.background = P.battery < 15 ? 'var(--bad)' : P.battery < 35 ? 'var(--gold)' : 'var(--ok)'; $('#hBatT').textContent = Math.round(P.battery) + '%';
  $('#hSpd').textContent = Math.round(Math.abs(car.v) * 0.18);
  const h = Math.floor(T.hour || 9), mn = Math.floor(((T.hour || 9) % 1) * 60);
  $('#hClock').textContent = (G.blackout ? '🌑 ' : (T.night > .4 ? '🌙 ' : '☀️ ')) + String(h).padStart(2, '0') + ':' + String(mn).padStart(2, '0');
  const a = G.active;
  if (a && a.phase === 'drive') { $('#rSub').textContent = a.m.radio.replace(/^Central a ingenier[oa](\/a)?:\s*/, '') + '  ·  📍 ' + fmtDist() + ' m'; $('#rBar').style.width = (a.timeLeft / a.timeLimit * 100) + '%'; $('#rBar').style.background = a.timeLeft / a.timeLimit < .4 ? 'var(--ember)' : 'var(--teal)'; }
  else if (!a) $('#rSub').textContent = G.queue.length ? 'Recorre la ciudad. Pronto recibirás una misión.' : 'Sin más llamados.';
}
export function iniciarHUD() { $('#bMute').onclick = toggleMute; $('#bCam').onclick = toggleCam; }
