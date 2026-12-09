/* Guardado de la carrera en el navegador (y en la cuenta, vía firebase/autoguardado.js, que sincroniza esta clave). */
export const CARRERA_KEY = 'ptz_carrera_v1';
export const S = { CR: null };
export function cargarCarrera() { try { const s = JSON.parse(localStorage.getItem(CARRERA_KEY) || 'null'); if (s && s.v === 1 && s.nombre) return s; } catch (e) { } return null; }
export function guardarCarrera() { if (!S.CR) return; S.CR.t = Date.now(); try { localStorage.setItem(CARRERA_KEY, JSON.stringify(S.CR)); } catch (e) { } }
export function nuevaCarrera(nombre, gen, color, pareja) {
  S.CR = { v: 1, nombre, gen, color, A: pareja.A, B: pareja.B, cargo: 1, hechas: {}, vinc: { A: 0, B: 0, cl: 0 }, vistas: [], fel: 0, choques: 0, creada: Date.now() };
  guardarCarrera(); return S.CR;
}
export function vista(id) { return !!S.CR && S.CR.vistas.indexOf(id) >= 0; }
export function marcarVista(id) { if (S.CR && !vista(id)) { S.CR.vistas.push(id); guardarCarrera(); } }
