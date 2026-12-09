/* Reloj del juego: tiempo de animación, tiempo jugado, hora del día y nivel de noche. */
import { clamp } from './util.js';
export const T = { anim: 0, t: 0, hour: 9, night: 0 };
export function reiniciar() { T.t = 0; T.hour = 9; T.night = 0; }
export function avanzarAnimacion(dt) { T.anim += dt; }
/* Un día de juego: 30 s reales = 1 hora. */
export function avanzarJuego(dt) {
  T.t += dt;
  T.hour = (9 + T.t / 30) % 24;
  T.night = clamp((Math.cos((T.hour - 13) / 12 * Math.PI) * -1 - .1) * 1.4, 0, 1);
}
