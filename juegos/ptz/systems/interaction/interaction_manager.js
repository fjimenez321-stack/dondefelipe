/* Interacciones con personas: escenas de diálogo con decisiones (data/missions/escenas.json)
   y preguntas relámpago en los cargadores (data/missions/relampago.json). */
import { $, el, esc, shuffle } from '../../core/util.js';
import { G, DB } from '../../core/game_manager.js';
import { S, guardarCarrera, marcarVista } from '../../core/save_manager.js';
import { tx } from '../../core/text.js';
import { emit } from '../../core/event_bus.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { personaje } from '../npc/npc_base.js';
import { car } from '../vehicles/vehicle_controller.js';
import { P, addFel, earn, repasar } from '../player/player_stats.js';
import { soltarTodo } from '../player/player_controller.js';
import { showHint, setAtender, toast } from '../../ui/hud/hud.js';

/* ---------- escenas ----------
   paso: {w,t} línea · {w,t,pen} pensamiento · {w,t,msj} mensaje · {op:[{t,ef,r}]} decisión.
   ef suma a los vínculos (A, B) y a la claridad (cl). */
let ESC = null;
export const enEscena = () => !!ESC;
export function jugarEscena(id, cb) {
  const pasos = DB.escenas.escenas[id];
  if (!pasos) { cb && cb(); return; }
  marcarVista(id); G.modal = true; soltarTodo();
  ESC = { id, pasos: pasos.slice(), cb }; $('#dlg').classList.remove('hidden'); paso();
}
function avatar(c) { $('#dAv').style.display = ''; $('#dAv').textContent = c.ini; $('#dAv').style.background = c.col; }
function pintarLinea(p) {
  const d = $('#dlg .dcard'); d.classList.toggle('msj', !!p.msj); d.classList.toggle('pen', !!p.pen); d.classList.toggle('nar', p.w === 'N');
  if (p.w === 'N') { $('#dAv').style.display = 'none'; $('#dWho').textContent = ''; $('#dRole').textContent = ''; }
  else { const c = personaje(p.w); avatar(c); $('#dWho').textContent = c.n; $('#dRole').textContent = p.msj ? '📱 mensaje' : p.pen ? 'piensa…' : c.rol; }
  $('#dTxt').innerHTML = esc(tx(p.t)); $('#dOps').innerHTML = ''; $('#dNext').classList.remove('hidden'); $('#dHint').classList.remove('hidden');
}
function decision(p) {
  $('#dNext').classList.add('hidden'); $('#dHint').classList.add('hidden'); const box = $('#dOps'); box.innerHTML = '';
  const d = $('#dlg .dcard'); d.classList.remove('msj', 'nar'); d.classList.add('pen');
  const yo = personaje('P'); avatar(yo); $('#dWho').textContent = yo.n; $('#dRole').textContent = '¿Qué haces?'; $('#dTxt').textContent = '';
  p.op.forEach(o => { const b = el('button', 'opt', esc(tx(o.t))); b.onclick = () => { AudioFX.init(); const ef = o.ef || {}; for (const k in ef) S.CR.vinc[k] = (S.CR.vinc[k] || 0) + ef[k];
    ESC.pasos = (o.r || []).concat(ESC.pasos); paso(); }; box.append(b); });
}
function paso() {
  if (!ESC) return; const p = ESC.pasos.shift();
  if (!p) { const { cb, id } = ESC; ESC = null; $('#dlg').classList.add('hidden'); G.modal = false; guardarCarrera(); emit('escena:fin', { id }); cb && cb(); return; }
  if (p.op) decision(p); else pintarLinea(p);
}
export function avanzarEscena() { if (ESC && !$('#dNext').classList.contains('hidden')) paso(); }

/* ---------- preguntas relámpago ---------- */
let pool = [];
export function abrirRelampago() {
  const Q = DB.relampago.preguntas; if (!pool.length) pool = shuffle(Q.map((q, i) => i));
  const q = Q[pool.pop()]; G.modal = true; car.v = 0; showHint(null); setAtender(false);
  $('#qQ').textContent = q.q; const o = $('#qOpts'); o.innerHTML = ''; $('#qFb').innerHTML = ''; $('#qNext').classList.add('hidden'); $('#qSkip').classList.remove('hidden');
  const order = shuffle(q.o.map((x, i) => i));
  order.forEach(k => { const b = el('button', 'opt', esc(q.o[k])); b.onclick = () => { AudioFX.init(); const ok = k === q.a; [...o.children].forEach(x => x.disabled = true); b.classList.add(ok ? 'ok' : 'no'); if (!ok) [...o.children].forEach((x, i) => { if (order[i] === q.a) x.classList.add('ok'); });
    P.quickN++; if (ok) { P.quickOK++; addFel(8); AudioFX.premio(); if (P.quickOK >= 3) earn('rel'); } else { AudioFX.castigo(); repasar('Pregunta relámpago', q.c); }
    $('#qFb').innerHTML = '<div class="fb ' + (ok ? 'ok' : 'no') + '"><b>' + (ok ? '¡Correcto! +8 🪙' : 'Para repasar') + '</b>' + esc(q.e) + '</div>'; $('#qSkip').classList.add('hidden'); $('#qNext').classList.remove('hidden'); }; o.append(b); });
  $('#quickModal').classList.remove('hidden');
}
function cerrarRelampago() { $('#quickModal').classList.add('hidden'); G.modal = false; }
export function iniciarInteracciones() {
  $('#qNext').onclick = cerrarRelampago;
  $('#qSkip').onclick = () => { cerrarRelampago(); const F = DB.relampago.datos_curiosos; toast('⚡ <b>Dato:</b> ' + F[Math.floor(Math.random() * F.length)]); };
  $('#dlg').addEventListener('click', e => { if (e.target.closest('.opt')) return; avanzarEscena(); });
}
