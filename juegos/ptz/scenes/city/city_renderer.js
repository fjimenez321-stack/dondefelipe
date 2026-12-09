/* Dibuja un cuadro completo: manzanas, calles, peatones, objetivo, tráfico, jugador, efectos y noche.
   También la mini-escena del lugar dentro de la ventana de misión. */
import { $, clamp, TAU } from '../../core/util.js';
import { G } from '../../core/game_manager.js';
import { T } from '../../core/time_manager.js';
import { E } from '../../core/entity_manager.js';
import { ctx, V, cam, C, RW, N, LW, WORLD, ZONE } from '../../core/world_manager.js';
import { CIUDAD } from '../../systems/world/city_manager.js';
import { visibles } from '../../systems/world/sector_manager.js';
import { TRAFICO } from '../../systems/vehicles/traffic_manager.js';
import { car } from '../../systems/vehicles/vehicle_controller.js';
import { P } from '../../systems/player/player_stats.js';
import { drawLot } from '../buildings/buildings.js';
import { drawCar } from '../vehicles/vehicles.js';
import { blob, label, tag } from '../props/props.js';
import { dibujarPeatones } from '../npc/peatones.js';
import { dibujarJugador } from '../player/jugador.js';

function drawRoads(c, R) {
  const lo = -RW / 2, hi = WORLD + RW / 2; c.fillStyle = '#363d4a';
  for (let k = 0; k <= N; k++) { c.fillRect(k * C - RW / 2, lo, RW, hi - lo); c.fillRect(lo, k * C - RW / 2, hi - lo, RW); }
  c.strokeStyle = '#e6c75a'; c.lineWidth = 3; c.setLineDash([24, 20]);
  for (let k = 0; k <= N; k++) { c.beginPath(); c.moveTo(k * C, lo); c.lineTo(k * C, hi); c.stroke(); c.beginPath(); c.moveTo(lo, k * C); c.lineTo(hi, k * C); c.stroke(); } c.setLineDash([]);
  const i0 = clamp(Math.floor((cam.x - R) / C), 0, N), i1 = clamp(Math.ceil((cam.x + R) / C), 0, N), j0 = clamp(Math.floor((cam.y - R) / C), 0, N), j1 = clamp(Math.ceil((cam.y + R) / C), 0, N);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = i * C, y = j * C; c.fillStyle = '#363d4a'; c.fillRect(x - RW / 2, y - RW / 2, RW, RW); c.fillStyle = 'rgba(255,255,255,.8)';
    const arm = (dx, dy) => { for (let m = 0; m < 7; m++) { if (dx) { const xx = dx > 0 ? x + RW / 2 + 4 : x - RW / 2 - 22; c.fillRect(xx, y - RW / 2 + 7 + m * 14, 18, 7); } else { const yy = dy > 0 ? y + RW / 2 + 4 : y - RW / 2 - 22; c.fillRect(x - RW / 2 + 7 + m * 14, yy, 7, 18); } } };
    if (i < N) arm(1, 0); if (i > 0) arm(-1, 0); if (j < N) arm(0, 1); if (j > 0) arm(0, -1);
    if (T.night > 0.25 && !G.blackout) { for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = c.createRadialGradient(x + sx * (RW / 2 + 8), y + sy * (RW / 2 + 8), 2, x + sx * (RW / 2 + 8), y + sy * (RW / 2 + 8), 46); g.addColorStop(0, `rgba(255,220,130,${.55 * T.night})`); g.addColorStop(1, 'rgba(255,220,130,0)'); c.fillStyle = g; c.fillRect(x + sx * (RW / 2 + 8) - 46, y + sy * (RW / 2 + 8) - 46, 92, 92); } } }
  for (let j = 0; j <= N; j++) { const x0 = 6 * C + RW / 2, y = j * C; c.fillStyle = j === 3 ? '#8f98a1' : '#b8c0c8'; c.fillRect(x0, y - RW / 2, LW, 7); c.fillRect(x0, y + RW / 2 - 7, LW, 7); }   // puentes
  c.strokeStyle = '#e8d98a'; c.lineWidth = 3; c.strokeRect(-RW / 2 - 8, -RW / 2 - 8, WORLD + RW + 16, WORLD + RW + 16);
}
function dibujarObjetivo(c) {
  if (!(G.active && G.active.phase === 'drive')) return;
  const a = G.active.lot.acc; const p = (T.anim * 1.2) % 1;
  c.fillStyle = 'rgba(244,185,66,.16)'; c.beginPath(); c.arc(a.x, a.y, ZONE, 0, TAU); c.fill(); c.strokeStyle = 'rgba(244,185,66,.9)'; c.lineWidth = 4; c.setLineDash([16, 12]); c.lineDashOffset = -T.anim * 20; c.beginPath(); c.arc(a.x, a.y, ZONE, 0, TAU); c.stroke(); c.setLineDash([]);
  c.strokeStyle = `rgba(244,185,66,${1 - p})`; c.lineWidth = 4; c.beginPath(); c.arc(a.x, a.y, 30 + p * (ZONE - 30), 0, TAU); c.stroke(); label(c, G.active.m.icon, a.x, a.y, 30);
  const l = G.active.lot; c.strokeStyle = '#f4b942'; c.lineWidth = 4; c.setLineDash([14, 10]); c.lineDashOffset = -T.anim * 30; c.strokeRect(l.x, l.y, LW, LW); c.setLineDash([]);
}
export function dibujarCuadro() {
  const c = ctx; c.setTransform(V.DPR, 0, 0, V.DPR, 0, 0); c.fillStyle = '#3f7a45'; c.fillRect(0, 0, V.W, V.H);
  const rot = cam.modo === 'rot'; const sh = P.shake > 0 ? (Math.random() - .5) * P.shake * 14 : 0;
  c.translate(V.W / 2 + sh, V.H * (rot ? .64 : .5) + sh); c.rotate(cam.th); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); V.camTheta = cam.th;
  const R = Math.hypot(V.W, V.H) / cam.z * (rot ? .75 : .55) + 40;
  for (const l of visibles(cam.x, cam.y, R)) drawLot(c, l, T.anim);
  drawRoads(c, R);
  dibujarPeatones(c, cam, R);
  dibujarObjetivo(c);
  for (const l of CIUDAD.lotList) { if (!l.site) continue; const dx = l.cx - cam.x, dy = l.cy - cam.y; if (dx * dx + dy * dy > 520 * 520) continue; const s = CIUDAD.SITE[l.type]; tag(c, s.n, l.cx, l.y + LW - 12, s.col); }
  for (const l of CIUDAD.chargers) { const dx = l.acc.x - car.x, dy = l.acc.y - car.y; if (dx * dx + dy * dy < 90 * 90 && P.battery < 99) { const p = (T.anim * 2) % 1; c.strokeStyle = `rgba(61,220,151,${1 - p})`; c.lineWidth = 3; c.beginPath(); c.arc(l.acc.x, l.acc.y, 20 + p * 40, 0, TAU); c.stroke(); } }
  for (const n of TRAFICO) drawCar(c, n.x, n.y, n.ang, n.col, false, n.stop > 0);
  dibujarJugador(c);
  for (const f of E.fx) { c.globalAlpha = clamp(f.life * 2, 0, 1); blob(c, f.x, f.y, f.r, f.col); c.globalAlpha = 1; }
  c.setTransform(V.DPR, 0, 0, V.DPR, 0, 0);
  const dark = G.blackout ? .62 + (Math.sin(T.anim * 20) > .9 ? -.08 : 0) : T.night * .5;
  if (dark > 0.01) { c.fillStyle = `rgba(5,12,40,${dark})`; c.fillRect(0, 0, V.W, V.H); }
  if (P.battery < 15 && G.state === 'play') { c.fillStyle = `rgba(255,60,60,${.12 + .08 * Math.sin(T.anim * 6)})`; c.fillRect(0, 0, V.W, V.H); }
}
const sceneCv = $('#sceneCv'), sctx = sceneCv.getContext('2d');
export function dibujarEscenaMision() {
  const m = G.active; if (!m) return; const l = m.lot, w = sceneCv.width, h = sceneCv.height;
  sctx.setTransform(1, 0, 0, 1, 0, 0); sctx.fillStyle = '#363d4a'; sctx.fillRect(0, 0, w, h);
  const s = Math.min(w, h) / (LW + 36); sctx.setTransform(s, 0, 0, s, w / 2 - s * l.cx, h / 2 - s * l.cy); const sv = V.camTheta; V.camTheta = 0; drawLot(sctx, l, T.anim); V.camTheta = sv;
}
