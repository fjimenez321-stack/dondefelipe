/* Percepción de un auto del tráfico: ¿hay algo justo adelante (jugador u otro auto)? */
export function bloqueado(n, px, py, dx, dy, jugador, otros) {
  const vx = jugador.x - px, vy = jugador.y - py, dist = Math.hypot(vx, vy);
  if (dist < 90 && (vx * dx + vy * dy) / dist > .5) return true;
  for (const o of otros) { if (o === n) continue; const ox = o.x - px, oy = o.y - py, dd = Math.hypot(ox, oy); if (dd < 70 && (ox * dx + oy * dy) / dd > .7) return true; }
  return false;
}
