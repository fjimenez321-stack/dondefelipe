/* Construye la ciudad a partir de data/buildings/ciudad.json: manzanas, edificios con acceso y cargadores. */
import { rng } from '../../core/util.js';
import { C, RW, N, LW } from '../../core/world_manager.js';

export const CIUDAD = { lots: [], lotList: [], chargers: [], SITE: {} };

export function generarCiudad(datos) {
  const MAP = datos.mapa, SITE = CIUDAD.SITE = datos.edificios;
  const lots = CIUDAD.lots = [], lotList = CIUDAD.lotList = [];
  for (let j = 0; j < N; j++) { lots[j] = []; for (let i = 0; i < N; i++) {
    const ch = MAP[j][i]; const x = i * C + RW / 2, y = j * C + RW / 2; const r = rng(i * 131 + j * 17 + 7);
    const l = { i, j, x, y, cx: x + LW / 2, cy: y + LW / 2, type: ch, state: 'idle', d: {}, cool: 0 };
    if (ch === '.') { const v = r(); l.type = v < .42 ? 'h' : v < .62 ? 'a' : v < .82 ? 'k' : 's';
      if (l.type === 'h') { l.d.hs = []; l.d.ts = []; const roofs = ['#b5533c', '#8a5a44', '#6b7f8f', '#a8483a', '#7d6b4f', '#5f7f5a'];
        for (let q = 0; q < 4; q++) { const qx = (q % 2) * 155 + 10, qy = (q >> 1) * 155 + 10; l.d.hs.push({ x: x + qx + r() * 12, y: y + qy + r() * 10, w: 66 + r() * 30, h: 58 + r() * 24, roof: roofs[Math.floor(r() * roofs.length)] }); l.d.ts.push({ x: x + qx + (q % 2 ? 18 : 118) + r() * 10, y: y + qy + (q >> 1 ? 30 : 120) + r() * 8, r: 9 + r() * 7 }); } }
      if (l.type === 'k') { l.d.ts = []; for (let q = 0; q < 9; q++) l.d.ts.push({ x: x + 20 + r() * (LW - 40), y: y + 20 + r() * (LW - 40), r: 10 + r() * 10 }); l.d.pond = { x: x + 60 + r() * 100, y: y + 60 + r() * 100 }; }
      if (l.type === 'a') { l.d.w = 190 + r() * 40; l.d.h = 130 + r() * 40; l.d.col = ['#c9b79c', '#bfae9a', '#b8c1c9'][Math.floor(r() * 3)]; }
      if (l.type === 's') { l.d.col = ['#d96c5b', '#4f86c6', '#e0a92f', '#58a773'][Math.floor(r() * 4)]; l.d.cars = [['#c33', '#fff'][Math.floor(r() * 2)], '#2a6fb0']; } }
    if (ch === 'W' || ch === 'R') l.type = ch;
    lots[j][i] = l; lotList.push(l);
    if (SITE[ch]) { const s = SITE[ch]; l.site = true;
      l.acc = s.side === 'bottom' ? { x: l.cx, y: (j + 1) * C } : s.side === 'top' ? { x: l.cx, y: j * C } : s.side === 'left' ? { x: i * C, y: l.cy } : { x: (i + 1) * C, y: l.cy }; }
  } }
  CIUDAD.chargers = lotList.filter(l => l.type === 'G');
  return CIUDAD;
}
export const findLot = t => CIUDAD.lotList.find(l => l.type === t);
