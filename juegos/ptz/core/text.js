/* Plantillas de texto: {P} {A} {B} (nombres) y {p:masc|fem} {a:masc|fem} {b:masc|fem} (género). */
import { S } from './save_manager.js';
export function tx(s) {
  const CR = S.CR; if (typeof s !== 'string' || !CR) return s;
  return s.replace(/\{([pab]):([^|{}]*)\|([^{}]*)\}/g, (_, q, m, f) => { const g = q === 'p' ? CR.gen : q === 'a' ? CR.A.g : CR.B.g; return g === 'm' ? m : f; })
    .replace(/\{P\}/g, CR.nombre).replace(/\{A\}/g, CR.A.n).replace(/\{B\}/g, CR.B.n)
    .replace(/\bingeniero\/a\b/g, CR.gen === 'm' ? 'ingeniero' : 'ingeniera').replace(/\bIngeniero\/a\b/g, CR.gen === 'm' ? 'Ingeniero' : 'Ingeniera')
    .replace(/\bBienvenido\/a\b/g, CR.gen === 'm' ? 'Bienvenido' : 'Bienvenida');
}
export function plantillar(o) {
  if (typeof o === 'string') return tx(o);
  if (Array.isArray(o)) return o.map(plantillar);
  if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = plantillar(o[k]); return r; }
  return o;
}
