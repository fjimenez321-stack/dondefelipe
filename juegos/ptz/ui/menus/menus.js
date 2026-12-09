/* Menús: inicio (escalera de cargos), creación del personaje, pausa, fin de turno e informe imprimible. */
import { $, esc } from '../../core/util.js';
import { G, DB, empezarCargo, togglePause, finDelTurno } from '../../core/game_manager.js';
import { S, cargarCarrera, nuevaCarrera } from '../../core/save_manager.js';
import { AudioFX } from '../../assets/audio/audio_fx.js';
import { sortearPareja } from '../../systems/npc/npc_base.js';
import { cargo, cargoTit, totalDelCargo } from '../../systems/missions/mission_manager.js';
import { datosVehiculo } from '../../systems/vehicles/vehicle_base.js';
import { jugarEscena } from '../../systems/interaction/interaction_manager.js';
import { P } from '../../systems/player/player_stats.js';

const COLORES = ['#f26b3a', '#2ed3bd', '#f4b942', '#7d8cff', '#ff6fb5', '#58a773'];
let parejaTmp = null;
export function mostrarMenu() {
  const CR = S.CR = cargarCarrera(); $('#screenStart').classList.remove('hidden');
  $('#bContinuar').classList.toggle('hidden', !CR); $('#bNueva').textContent = CR ? '✨ Empezar otra carrera' : '✨ Nueva carrera';
  const bloqueado = !!CR && !cargo(CR.cargo).jugable; $('#bContinuar').disabled = bloqueado;
  $('#bContinuar').textContent = bloqueado ? '🔒 Tu próximo cargo está en construcción' : '▶ Continuar carrera';
  $('#sResumen').innerHTML = CR ? `<div class="pareja"><div class="av" style="background:${CR.color}">${esc(CR.nombre[0])}</div><div><b>${esc(CR.nombre)}</b> · ${esc(cargoTit(CR.cargo))}<br><small style="color:var(--mut)">🪙 ${CR.fel} Felipesos · ${Object.keys(CR.hechas).length} misiones resueltas</small></div></div>` : '';
  $('#sEscalera').innerHTML = DB.carrera.cargos.map(cg => {
    const cls = !CR ? (cg.n === 1 ? 'actual' : cg.jugable ? '' : 'bloq') : cg.n < CR.cargo ? 'hecho' : cg.n === CR.cargo ? 'actual' : cg.jugable ? '' : 'bloq';
    const t = CR ? cargoTit(cg.n) : cg.t.replace(/\{p:([^|]*)\|[^}]*\}/g, '$1/a');
    return `<div class="${cls}"><b>${cg.n < 6 ? cg.n + '. ' : '★ '}${esc(t)}</b>${cg.jugable ? esc(cg.area) : '🔒 Próximamente'}</div>`;
  }).join('');
}
const genSel = () => document.querySelector('input[name=gen]:checked').value;
function sortear() { parejaTmp = sortearPareja(genSel()); const A = parejaTmp.A; $('#cNomA').textContent = A.n; $('#cAvA').textContent = A.n[0]; $('#cRolA').textContent = 'Tu mejor amig' + (A.g === 'm' ? 'o' : 'a') + ' de la universidad · ceramista'; }
function abrirCrear() {
  if (S.CR && !confirm('Vas a empezar una carrera nueva y se borrará la de ' + S.CR.nombre + '. ¿Seguir?')) return;
  $('#screenStart').classList.add('hidden'); $('#screenCrear').classList.remove('hidden');
  $('#cColores').innerHTML = COLORES.map((c, i) => `<label style="background:${c}"><input type="radio" name="col" value="${c}" ${i ? '' : 'checked'}></label>`).join('');
  sortear(); setTimeout(() => $('#inName').focus(), 50);
}
export function mostrarFin(ascenso) {
  const CR = S.CR, sig = CR ? cargo(CR.cargo) : null;
  $('#eIcon').textContent = ascenso ? '🎉' : '💾';
  $('#eTitle').textContent = ascenso ? ('¡Ascenso! Ahora eres ' + cargoTit(CR.cargo)) : 'Carrera guardada';
  $('#eSub').textContent = ascenso ? (sig.jugable ? 'Nuevo vehículo: ' + datosVehiculo(sig.veh).nom + ' · ' + sig.area : 'Este cargo todavía está en construcción. ¡Pronto podrás seguir!') : 'Retomas desde la misión pendiente de ' + cargoTit(CR.cargo) + '.';
  $('#eNext').classList.toggle('hidden', !(ascenso && sig && sig.jugable));
  $('#eGrid').innerHTML = `<div><b>${P.fel}</b><small>Felipesos</small></div><div><b>${G.done.length}</b><small>Misiones en este turno</small></div><div><b>${P.stars}/${P.maxStars}</b><small>Estrellas ★</small></div><div><b>${P.crashes}</b><small>Choques</small></div><div><b>${P.quickOK}/${P.quickN}</b><small>Relámpago ⚡</small></div>`;
  $('#eBadges').innerHTML = P.badges.size ? [...P.badges].map(b => `<span class="chip">${DB.insignias[b][0]} ${DB.insignias[b][1]}</span>`).join('') : '<small style="color:var(--mut)">Sin insignias en este turno.</small>';
  const rv = [...new Set(P.review.map(r => r.c))]; $('#eRevBox').classList.toggle('hidden', !rv.length); $('#eRev').innerHTML = rv.map(c => `<li>${esc(c)}</li>`).join('');
  $('#screenEnd').classList.remove('hidden');
}
function informe() {
  const rv = [...new Set(P.review.map(r => r.c))]; const d = new Date().toLocaleDateString('es-CL'); const CR = S.CR;
  $('#print-sheet').innerHTML = `<h1>⚡ PTZ · Informe de carrera</h1><div style="font-size:13px"><b>${esc(CR ? CR.nombre : '')}</b> · ${esc(CR ? cargoTit(CR.cargo) : '')} · ${d}</div>
  <h2>Resumen</h2><table><tr><th>Felipesos</th><th>Misiones</th><th>Estrellas</th><th>Choques</th><th>Relámpago</th><th>Insignias</th></tr><tr><td>${P.fel}</td><td>${G.done.length}</td><td>${P.stars}/${P.maxStars}</td><td>${P.crashes}</td><td>${P.quickOK}/${P.quickN}</td><td>${[...P.badges].map(b => DB.insignias[b][1]).join(', ') || '—'}</td></tr></table>
  <h2>Misiones</h2><table><tr><th>Misión</th><th>Lugar</th><th>Calificación</th><th>Errores</th><th>Felipesos</th></tr>${G.done.map(m => `<tr><td>${esc(m.title)}</td><td>${esc(m.place)}</td><td>${'★'.repeat(m.stars) + '☆'.repeat(3 - m.stars)}</td><td>${m.errors}</td><td>${m.pts}</td></tr>`).join('') || '<tr><td colspan="5">Sin misiones completadas</td></tr>'}</table>
  <h2>Conceptos para repasar</h2>${rv.length ? '<ul>' + rv.map(c => `<li>${esc(c)}</li>`).join('') + '</ul>' : '<p style="font-size:12px">¡Sin errores! Excelente dominio de los conceptos.</p>'}`;
}
export function iniciarMenus() {
  document.querySelectorAll('input[name=gen]').forEach(i => i.addEventListener('change', sortear));
  $('#cSortear').onclick = sortear;
  $('#bNueva').onclick = abrirCrear;
  $('#bCrearVolver').onclick = () => { $('#screenCrear').classList.add('hidden'); mostrarMenu(); };
  $('#bContinuar').onclick = () => { $('#screenStart').classList.add('hidden'); empezarCargo(); };
  $('#bCrear').onclick = () => {
    const nombre = ($('#inName').value || '').trim().replace(/\s+/g, ' '); if (!nombre) { $('#inName').focus(); $('#inName').placeholder = 'Escribe tu nombre para empezar'; return; }
    AudioFX.init(); nuevaCarrera(nombre, genSel(), document.querySelector('input[name=col]:checked').value, parejaTmp);
    $('#screenCrear').classList.add('hidden'); G.state = 'menu'; jugarEscena('prologo', empezarCargo);
  };
  $('#bPause').onclick = togglePause; $('#pResume').onclick = togglePause; $('#pEnd').onclick = () => { G.paused = false; finDelTurno(false); };
  $('#eAgain').onclick = () => { $('#screenEnd').classList.add('hidden'); G.state = 'menu'; mostrarMenu(); };
  $('#eNext').onclick = () => { $('#screenEnd').classList.add('hidden'); empezarCargo(); };
  $('#eReport').onclick = () => { informe(); window.print(); };
}
