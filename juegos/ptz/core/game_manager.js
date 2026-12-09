/* Orquestador del juego: carga los datos, arranca cada turno de la carrera y corre el bucle principal.
   Es el equivalente al «autoload» GameManager de Godot. */
import { $, esc } from './util.js';
import { T, avanzarAnimacion, avanzarJuego, reiniciar as reiniciarReloj } from './time_manager.js';
import { cam, centrarCamara, actualizarCamara } from './world_manager.js';
import { actualizarFx, limpiar as limpiarFx } from './entity_manager.js';
import { S, guardarCarrera, vista } from './save_manager.js';
import { on, emit } from './event_bus.js';
import { AudioFX } from '../assets/audio/audio_fx.js';
import { generarCiudad, findLot } from '../systems/world/city_manager.js';
import { reiniciarEdificios, marcarReparado, renombrar } from '../systems/world/building_manager.js';
import { poblarPeatones } from '../systems/npc/npc_spawner.js';
import { VEH, usarVehiculo } from '../systems/vehicles/vehicle_base.js';
import { car, ubicar, conducir } from '../systems/vehicles/vehicle_controller.js';
import { iniciarTrafico, actualizarTrafico } from '../systems/vehicles/traffic_manager.js';
import { inp, soltarTodo, iniciarControles } from '../systems/player/player_controller.js';
import { P, reiniciarStats, gastarBateria, enfriar, addFel } from '../systems/player/player_stats.js';
import { enfriarCargadores, actualizarCargadores, actualizarLlegada } from '../systems/player/player_interaction.js';
import { cargo, cargoTit, colaDelCargo, totalDelCargo, misionPorId, actualizarLlamados, terminarCargo, trasMision, abrirMision, terminarMision } from '../systems/missions/mission_manager.js';
import { jugarEscena, iniciarInteracciones } from '../systems/interaction/interaction_manager.js';
import { dibujarCuadro, dibujarEscenaMision } from '../scenes/city/city_renderer.js';
import { actualizarHUD, iniciarHUD, setRadio, showHint, toast, limpiarToasts } from '../ui/hud/hud.js';
import { prepararMinimapa, dibujarMinimapa } from '../ui/map/minimap.js';
import { mostrarMenu, mostrarFin, iniciarMenus } from '../ui/menus/menus.js';

/* Estado global del turno (lo que en Godot serían las variables del GameManager). */
export const G = { state: 'menu', modal: false, paused: false, blackout: false, active: null, queue: [], nextCall: 5, done: [], total: 0, dwell: 0 };
/* Base de datos del juego, cargada desde data/. */
export const DB = {};
const ARCHIVOS = {
  misiones: 'missions/misiones.json', personales: 'missions/misiones_personales.json', carrera: 'missions/carrera.json', escenas: 'missions/escenas.json', relampago: 'missions/relampago.json',
  nombres: 'npc/nombres.json', personajes: 'npc/personajes.json', vehiculos: 'vehicles/vehiculos.json', ciudad: 'buildings/ciudad.json', insignias: 'items/insignias.json'
};
async function cargarDatos() {
  await Promise.all(Object.entries(ARCHIVOS).map(async ([k, f]) => {
    const r = await fetch(new URL('../data/' + f, import.meta.url)); if (!r.ok) throw new Error('No se pudo cargar data/' + f); DB[k] = await r.json();
  }));
}

/* ---------- turno de un cargo ---------- */
export function empezarCargo() {
  const CR = S.CR, cg = cargo(CR.cargo);
  AudioFX.init(); usarVehiculo(cg.veh); renombrar('Z', 'Taller de ' + CR.A.n);
  Object.assign(G, { state: 'play', active: null, nextCall: 4, done: [], blackout: false, paused: false, dwell: 0, modal: false });
  reiniciarReloj(); limpiarFx(); reiniciarStats(CR.fel || 0);
  G.queue = colaDelCargo(); G.total = totalDelCargo();
  reiniciarEdificios(); for (const id in CR.hechas) { const m = misionPorId(id); if (m) marcarReparado(m.site, CR.hechas[id]); }
  iniciarTrafico();
  const b = findLot('B'); ubicar(b.acc.x + 27, b.acc.y + 150, -Math.PI / 2); centrarCamara(car.x, car.y);
  $('#hName').textContent = CR.nombre; $('#hCargo').textContent = cargoTit(CR.cargo) + ' · ' + VEH.cur.ic;
  ['#screenStart', '#screenEnd', '#screenCrear'].forEach(s => $(s).classList.add('hidden')); $('#hud').classList.remove('hidden'); limpiarToasts(); setRadio(null);
  const intro = 'c' + cg.n + '_intro';
  const seguir = () => { if (!G.queue.length) { terminarCargo(); return; } toast('📻 <b>Volta:</b> Recorre la ciudad, ' + esc(CR.nombre) + '. Pronto llegará tu llamado.'); };
  if (!vista(intro)) jugarEscena(intro, seguir); else seguir();
}
export function finDelTurno(ascenso) {
  G.state = 'end'; G.modal = false; showHint(null); AudioFX.engine(0, false);
  ['#hud', '#taskModal', '#screenPause'].forEach(s => $(s).classList.add('hidden'));
  if (S.CR) { S.CR.fel = P.fel; guardarCarrera(); }
  emit('juego:fin', { ascenso }); mostrarFin(ascenso);
}
export function togglePause() { if (G.state !== 'play') return; G.paused = !G.paused; $('#screenPause').classList.toggle('hidden', !G.paused); if (G.paused) soltarTodo(); emit('juego:pausa', { pausado: G.paused }); }

/* ---------- actualización ---------- */
function update(dt) {
  avanzarAnimacion(dt); enfriarCargadores(dt);
  if (G.state !== 'play' || G.paused || G.modal) { car.v *= 0.9; actualizarFx(dt, false); actualizarCamara(dt, car, VEH.cur.maxv); AudioFX.engine(0, false); return; }
  avanzarJuego(dt);
  const sinBateria = P.battery <= 0;
  conducir(inp, dt, sinBateria);
  gastarBateria(dt, Math.abs(car.v) / VEH.cur.maxv, VEH.cur.dren);
  if (P.battery < 15 && !P.lowBat) { P.lowBat = true; toast('📻 <b>Central:</b> ¡Batería baja! Busca un cargador solar ⚡ (puntos verdes del mapa).', 'bad'); }
  if (P.battery > 30) P.lowBat = false;
  if (P.battery <= 0) { P.groundCd += dt; if (P.groundCd > 3) { P.groundCd = 0; const b = findLot('B'); ubicar(b.acc.x + 27, b.acc.y + 100, -Math.PI / 2); P.battery = 40; addFel(-10); toast('🚚 La grúa te llevó a la Central y te recargó. −10 Felipesos.', 'bad'); } } else P.groundCd = 0;
  actualizarCargadores(dt);
  actualizarTrafico(dt);
  enfriar(dt); actualizarFx(dt, true);
  actualizarLlamados(dt);
  actualizarLlegada(dt, inp);
  AudioFX.engine(Math.abs(car.v) / VEH.cur.maxv, !sinBateria || Math.abs(car.v) > 5);
  actualizarCamara(dt, car, VEH.cur.maxv);
}
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  try {
    update(dt); dibujarCuadro(); if (G.modal && G.active) dibujarEscenaMision();
    hudT += dt; if (G.state === 'play' && hudT > .12) { hudT = 0; actualizarHUD(); } if (G.state === 'play') dibujarMinimapa();
  } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}

/* ---------- arranque ---------- */
export async function boot() {
  try { await cargarDatos(); }
  catch (e) { $('#screenStart .lead').textContent = 'No se pudieron cargar los datos del juego. Revisa tu conexión y recarga la página.'; console.error(e); return; }
  generarCiudad(DB.ciudad); poblarPeatones(); prepararMinimapa();
  { const b = findLot('B'); ubicar(b.acc.x + 27, b.acc.y + 150, -Math.PI / 2); centrarCamara(car.x, car.y); }
  iniciarControles(); iniciarHUD(); iniciarInteracciones(); iniciarMenus();
  window.AUTOGUARDADO_RESUMEN = function () { const c = S.CR; if (!c) return { avance: 'Sin carrera' }; return { felipesos: c.fel, avance: cargoTit(c.cargo), detalle: [{ k: 'Nombre', v: c.nombre }, { k: 'Misiones resueltas', v: String(Object.keys(c.hechas).length) }] }; };
  mostrarMenu();
  requestAnimationFrame(frame);
  /* Acceso para pruebas automáticas desde la consola. */
  window.__ptz = { G, DB, P, car, inp, get CR() { return S.CR; }, abrirMision, terminarMision, trasMision, empezarCargo, jugarEscena };
}
