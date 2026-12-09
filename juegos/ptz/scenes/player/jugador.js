/* El vehículo del jugador: luces de noche, carrocería y flecha GPS hacia el llamado. */
import { G } from '../../core/game_manager.js';
import { T } from '../../core/time_manager.js';
import { car } from '../../systems/vehicles/vehicle_controller.js';
import { VEH } from '../../systems/vehicles/vehicle_base.js';
import { drawCar, drawBike } from '../vehicles/vehicles.js';
export function dibujarJugador(c) {
  if (T.night > .25 || G.blackout) { const k = Math.max(T.night, G.blackout ? .8 : 0); c.save(); c.translate(car.x, car.y); c.rotate(car.a); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(22, 0, 4, 150, 0, 170); g.addColorStop(0, `rgba(255,240,180,${.45 * k})`); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(20, -6); c.lineTo(230, -95); c.lineTo(230, 95); c.lineTo(20, 6); c.closePath(); c.fill(); c.restore(); }
  (VEH.cur.tipo === 'bici' ? drawBike : drawCar)(c, car.x, car.y, car.a, VEH.cur.col, true, car.brake);
  if (G.active && G.active.phase === 'drive') { const a = G.active.lot.acc; const ang = Math.atan2(a.y - car.y, a.x - car.x); const d = Math.hypot(a.x - car.x, a.y - car.y);
    if (d > 110) { c.save(); c.translate(car.x + Math.cos(ang) * 58, car.y + Math.sin(ang) * 58); c.rotate(ang); c.fillStyle = '#f4b942'; c.strokeStyle = '#1b1500'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -10); c.lineTo(-3, 0); c.lineTo(-8, 10); c.closePath(); c.fill(); c.stroke(); c.restore(); } }
}
