/* Minimapa: fondo prerenderizado de la ciudad + objetivo y posición del jugador. */
import { $, TAU } from '../../core/util.js';
import { G } from '../../core/game_manager.js';
import { T } from '../../core/time_manager.js';
import { C, RW, N, LW, WORLD } from '../../core/world_manager.js';
import { CIUDAD } from '../../systems/world/city_manager.js';
import { car } from '../../systems/vehicles/vehicle_controller.js';
const mmC = $('#mm'), mmx = mmC.getContext('2d'); const mmBase = document.createElement('canvas'); mmBase.width = mmBase.height = 140;
export function prepararMinimapa() {
  const c = mmBase.getContext('2d'); const sc = 140 / (WORLD + RW + 20); c.fillStyle = '#16304d'; c.fillRect(0, 0, 140, 140); c.save(); c.translate((RW / 2 + 10) * sc, (RW / 2 + 10) * sc); c.scale(sc, sc);
  for (const l of CIUDAD.lotList) { if (l.type === 'W' || l.type === 'R') { c.fillStyle = '#2c7db8'; c.fillRect(l.x, l.y, LW, LW); } else if (!l.site) { c.fillStyle = '#1f4538'; c.fillRect(l.x, l.y, LW, LW); } }
  c.strokeStyle = '#5d7490'; c.lineWidth = RW * .55; for (let k = 0; k <= N; k++) { c.beginPath(); c.moveTo(k * C, 0); c.lineTo(k * C, WORLD); c.stroke(); c.beginPath(); c.moveTo(0, k * C); c.lineTo(WORLD, k * C); c.stroke(); }
  for (const l of CIUDAD.lotList) { if (!l.site) continue; c.fillStyle = CIUDAD.SITE[l.type].col; c.fillRect(l.x + 30, l.y + 30, LW - 60, LW - 60); } c.restore();
}
export function dibujarMinimapa() {
  const sc = 140 / (WORLD + RW + 20), o = (RW / 2 + 10) * sc; mmx.clearRect(0, 0, 140, 140); mmx.drawImage(mmBase, 0, 0);
  if (G.active && G.active.phase === 'drive') { const a = G.active.lot.acc, p = (T.anim * 1.5) % 1; mmx.strokeStyle = `rgba(244,185,66,${1 - p})`; mmx.lineWidth = 2; mmx.beginPath(); mmx.arc(o + a.x * sc, o + a.y * sc, 4 + p * 10, 0, TAU); mmx.stroke(); mmx.fillStyle = '#f4b942'; mmx.beginPath(); mmx.arc(o + a.x * sc, o + a.y * sc, 4, 0, TAU); mmx.fill(); }
  mmx.save(); mmx.translate(o + car.x * sc, o + car.y * sc); mmx.rotate(car.a); mmx.fillStyle = '#ff8a5c'; mmx.strokeStyle = '#fff'; mmx.lineWidth = 1.5; mmx.beginPath(); mmx.moveTo(7, 0); mmx.lineTo(-5, -5); mmx.lineTo(-3, 0); mmx.lineTo(-5, 5); mmx.closePath(); mmx.fill(); mmx.stroke(); mmx.restore();
}
