/* Una misión es una lista de tareas. Aquí viven los tres tipos de tarea y su puntaje:
   choice (alternativas), chain (ordenar una cadena) y classify (clasificar elementos). */
import { $, el, esc, shuffle } from '../../core/util.js';
import { G, DB } from '../../core/game_manager.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { repasar } from '../player/player_stats.js';
import { terminarMision } from './mission_manager.js';

const NIVELES = ['', '', 'Comprender', 'Aplicar', 'Analizar', 'Evaluar', 'Crear'];
export function buildProg(idx = -1, mm) { const m = mm || G.active.m, p = $('#tmProg'); p.innerHTML = ''; m.tasks.forEach((t, i) => p.append(el('i', i <= idx ? 'on' : ''))); }
export function renderTask(i) {
  const a = G.active, m = a.m, t = a.m.tasks[i]; a.taskIdx = i; buildProg(i);
  $('#tmBloom').textContent = (m.boss ? 'DESAFÍO BOSS · ' : '') + 'N' + t.bloom + ' · ' + NIVELES[t.bloom]; $('#tmBloom').className = 'chip' + (m.boss || t.bloom >= 5 ? ' boss' : '');
  $('#tmPts').textContent = 'Tarea ' + (i + 1) + ' de ' + m.tasks.length;
  const w = $('#tmWork'); w.innerHTML = ''; w.append(el('h3', null, esc(t.q))); const area = el('div'); w.append(area); const fb = el('div'); w.append(fb);
  const done = errors => finishTask(t, errors, area, fb, i);
  (TIPOS[t.type] || buildClassify)(t, area, done);
}
function buildChoice(t, area, done) {
  const wrap = el('div', 'opts'); const order = shuffle(t.opts.map((o, k) => k));
  order.forEach(k => { const b = el('button', 'opt', esc(t.opts[k])); b.onclick = () => { AudioFX.init(); const ok = k === t.ans; [...wrap.children].forEach(x => x.disabled = true); b.classList.add(ok ? 'ok' : 'no'); if (!ok) [...wrap.children].forEach((x, idx) => { if (order[idx] === t.ans) x.classList.add('ok'); }); done(ok ? 0 : 1); }; wrap.append(b); });
  area.append(wrap);
}
function buildChain(t, area, done) {
  const n = t.steps.length; const slots = el('div', 'slots'); const sl = t.steps.map((s, i) => { const d = el('div', 'slot', '<b>' + (i + 1) + '</b><span>?</span>'); slots.append(d); return d; });
  const pool = el('div', 'pool'); let next = 0, errors = 0; let order = shuffle(t.steps.map((s, i) => i)); if (order.every((v, i) => v === i)) order.reverse();
  const msg = el('div'); msg.style.cssText = 'font-size:12.5px;color:var(--mut);min-height:18px;margin-top:8px';
  order.forEach(i => { const b = el('button', 'opt', esc(t.steps[i].t)); b.onclick = () => { AudioFX.init();
    if (i === next) { const d = sl[next]; d.className = 'slot f'; d.innerHTML = '<b>' + (next + 1) + '</b><span>' + esc(t.steps[i].t) + '</span><span class="tag">' + esc(t.steps[i].tag) + '</span>'; b.classList.add('used'); AudioFX.premio(); next++; msg.textContent = ''; if (next === n) { pool.style.display = 'none'; done(errors); } }
    else { errors++; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); AudioFX.castigo(); msg.textContent = 'Ese paso todavía no corresponde. ¿Qué ocurre justo después del anterior?'; } }; pool.append(b); });
  area.append(slots, pool, msg);
}
function buildClassify(t, area, done) {
  let remaining = t.items.length, errors = 0;
  t.items.forEach(it => { const row = el('div', 'crow'); row.append(el('div', 'it', esc(it.t))); const cb = el('div', 'cb');
    t.cats.forEach((cat, ci) => { const b = el('button', null, esc(cat)); b.onclick = () => { AudioFX.init();
      if (ci === it.c) { b.classList.add('ok'); [...cb.children].forEach(x => x.disabled = true); row.classList.add('done'); AudioFX.premio(); remaining--; if (remaining === 0) done(errors); }
      else { errors++; b.disabled = true; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); AudioFX.castigo(); } }; cb.append(b); });
    row.append(cb); area.append(row); });
}
const TIPOS = { choice: buildChoice, chain: buildChain, classify: buildClassify };
/* Puntaje: según el nivel de Bloom; los errores lo bajan. */
function finishTask(t, errors, area, fb, i) {
  const a = G.active, m = a.m; const base = DB.carrera.puntaje_por_bloom[t.bloom];
  let pts = t.type === 'choice' ? (errors ? 0 : base) : Math.round(base * Math.max(.4, 1 - .2 * errors)); if (m.boss) pts *= 2;
  a.pts += pts; a.errors += errors > 0 ? (t.type === 'choice' ? 1 : errors) : 0;
  if (errors > 0) repasar(m.title, t.concept);
  errors ? AudioFX.castigo() : AudioFX.premio();
  fb.className = 'fb ' + (errors ? 'no' : 'ok'); fb.innerHTML = '<b>' + (errors ? 'Para repasar' : '¡Correcto!') + ' ' + (pts ? '· +' + pts + ' 🪙' : '') + '</b>' + esc(t.exp);
  const last = i === m.tasks.length - 1; const b = el('button', 'btn', last ? '✅ Terminar reparación' : 'Siguiente →'); b.style.marginTop = '12px';
  b.onclick = () => { last ? terminarMision() : renderTask(i + 1); }; fb.after(b); b.scrollIntoView({ block: 'nearest' });
}
