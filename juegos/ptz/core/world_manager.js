/* Medidas del mundo, lienzo principal y cámara. */
import { $, clamp, angDiff } from './util.js';
export const C = 420, RW = 110, N = 8, LW = C - RW, WORLD = N * C, ZONE = 130;
export const cv = $('#cv'), ctx = cv.getContext('2d');
export const V = { W: 0, H: 0, DPR: 1, camTheta: 0 };   // viewport y giro actual de la cámara (para textos que no giran)
export const cam = { x: 0, y: 0, th: 0, z: 1, modo: 'fixed' };
export function resize() { V.DPR = Math.min(2, window.devicePixelRatio || 1); V.W = window.innerWidth; V.H = window.innerHeight; cv.width = Math.round(V.W * V.DPR); cv.height = Math.round(V.H * V.DPR); }
window.addEventListener('resize', resize); resize();
export function centrarCamara(x, y) { cam.x = x; cam.y = y; cam.th = 0; cam.z = 1; }
/* La cámara sigue al vehículo, mira un poco hacia adelante y se aleja con la rapidez. */
export function actualizarCamara(dt, car, maxv) {
  const rot = cam.modo === 'rot'; const look = car.v * .38;
  const tx = car.x + Math.cos(car.a) * look, ty = car.y + Math.sin(car.a) * look; const k = Math.min(1, dt * 5);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  const tz = clamp(Math.min(V.W, V.H) / 620, .62, 1.25) * (1 - .16 * Math.abs(car.v) / maxv); cam.z += (tz - cam.z) * Math.min(1, dt * 2.5);
  const tth = rot ? (-Math.PI / 2 - car.a) : 0; cam.th += angDiff(cam.th, tth) * Math.min(1, dt * 4);
}
