/* Registro de entidades vivas del mundo: partículas de efectos (y punto de extensión para otras). */
export const E = { fx: [] };
export function agregarFx(f) { E.fx.push(f); }
export function limpiar() { E.fx.length = 0; }
export function actualizarFx(dt, mover = true) {
  for (const f of E.fx) { if (mover) { f.x += f.vx * dt; f.y += f.vy * dt; } f.life -= dt; }
  E.fx = E.fx.filter(f => f.life > 0);
}
