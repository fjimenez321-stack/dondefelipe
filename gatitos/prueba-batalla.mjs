// Pruebas del motor de batallas (gatitos/batalla.js). No necesita Firebase:
//   node gatitos/prueba-batalla.mjs
import fs from 'fs';
import vm from 'vm';
const ctx = { window: {} }; ctx.globalThis = ctx.window; vm.createContext(ctx);
for (const f of ['./catalogo.js', './mascota.js', './batalla.js']) vm.runInContext(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), ctx);
const B = ctx.window.BATALLA, G = ctx.window.GATITOS;
let fallas = 0;
const ok = (n, c) => { console.log(c ? '  ✓' : '  ✗', n); if (!c) fallas++; };
const lanza = f => { try { f(); return false; } catch (e) { return true; } };

// Juega una batalla con la IA en ambos lados.
function pelea(a, b, s, nivA = 'normal', nivB = 'normal') {
  let e = B.nueva(a, b, s);
  while (!e.fin) e = B.turno(e, B.ia(e, 0, nivA), B.ia(e, 1, nivB)).estado;
  return e;
}

console.log('Básico');
const a = B.luchador({ id: 'naranjo' }), b = B.luchador({ id: 'dorado' });
ok('luchador tiene vida, stats y PP', a.vida > 0 && a.stats.ataque > 0 && a.pp.morder === 5);
const e0 = B.nueva(a, b, 42), r1 = B.turno(e0, 'aranar', 'pelos');
ok('turno no modifica el estado anterior', e0.turno === 0 && e0.lados[0].pp.aranar === 15);
ok('turno gasta PP', r1.estado.lados[0].pp.aranar === 14 && r1.estado.lados[1].pp.pelos === 9);
ok('hay eventos con texto', r1.eventos.length > 2 && r1.eventos.every(x => typeof x.txt === 'string'));
ok('determinista: misma semilla, mismo resultado', JSON.stringify(B.turno(e0, 'morder', 'morder')) === JSON.stringify(B.turno(e0, 'morder', 'morder')));
ok('ataque inválido lanza error', lanza(() => B.turno(e0, 'volar', 'aranar')));
ok('rendirse termina la batalla', B.turno(e0, 'rendirse', 'aranar').estado.fin.ganador === 1);
ok('enferma no puede pelear', lanza(() => B.nueva(B.luchador({ id: 'naranjo', cuidado: 'enferma' }), b, 1)));

// Sin PP: forcejeo.
let e = B.nueva(a, b, 7); e.lados[0].pp = { aranar: 0, pelos: 0, morder: 0 };
ok('sin PP solo puede forcejear', JSON.stringify(B.opciones(e, 0)) === '["forcejeo"]' && lanza(() => B.turno(e, 'aranar', 'aranar')));

// Repetir desde semilla + jugadas da lo mismo.
const fin = pelea(a, b, 999);
const rep = B.repetir(a, b, 999, fin.jugadas);
ok('repetir reproduce la batalla exacta', JSON.stringify(rep) === JSON.stringify(fin));
ok('la batalla termina antes del máximo de turnos', fin.turno < B.TURNOS_MAX);

console.log('\nEquilibrio (2000 batallas por cruce, IA normal en ambos lados)');
function tasa(A, Bb, n = 2000) {
  let g = 0, t = 0; for (let s = 1; s <= n; s++) { const f = pelea(A, Bb, s * 7919); if (f.fin.ganador === 0) g++; t += f.turno; }
  return [g / n, t / n];
}
const casos = [
  ['común vs común (mismo gato)', B.luchador({ id: 'naranjo' }), B.luchador({ id: 'naranjo' })],
  ['común normal vs mítico normal', B.luchador({ id: 'naranjo' }), B.luchador({ id: 'dorado' })],
  ['común FELIZ vs mítico normal', B.luchador({ id: 'naranjo', cuidado: 'feliz' }), B.luchador({ id: 'dorado' })],
  ['común FELIZ vs mítico descuidado', B.luchador({ id: 'naranjo', cuidado: 'feliz' }), B.luchador({ id: 'dorado', cuidado: 'descuidada' })],
];
for (const [n, x, y] of casos) { const [w, t] = tasa(x, y); console.log(`  ${n}: gana el primero ${(w * 100).toFixed(1)} % · ${t.toFixed(1)} turnos promedio`); }
const sim = tasa(B.luchador({ id: 'naranjo' }), B.luchador({ id: 'naranjo' }))[0];
ok('espejo cerca de 50 %', Math.abs(sim - 0.5) < 0.08);
const cvm = tasa(B.luchador({ id: 'naranjo', cuidado: 'feliz' }), B.luchador({ id: 'dorado', cuidado: 'descuidada' }))[0];
ok('común bien cuidado le gana a mítico descuidado la mayoría de las veces', cvm > 0.5);

console.log('\nPersonalidades');
for (const P of B.PERSONALIDADES) console.log('  ' + P.nombre + ': ' + G.filter(g => B.personalidadDe(g.id).id === P.id).map(g => g.nombre).join(', '));
// Cada personalidad contra las demás (mismo nivel de rareza).
const rep1 = {}; for (const P of B.PERSONALIDADES) rep1[P.id] = G.find(g => B.personalidadDe(g.id).id === P.id && g.rareza === 'comun') || G.find(g => B.personalidadDe(g.id).id === P.id);
const tabla = []; for (const P of B.PERSONALIDADES) for (const Q of B.PERSONALIDADES) if (P.id < Q.id) {
  const x = B.luchador({ id: rep1[P.id].id, rareza: 'comun' }), y = B.luchador({ id: rep1[Q.id].id, rareza: 'comun' });
  const w = tasa(x, y, 1500)[0]; tabla.push(w); console.log(`  ${P.nombre} vs ${Q.nombre}: ${(w * 100).toFixed(1)} %`);
}
ok('ninguna personalidad aplasta a otra (entre 30 % y 70 %)', tabla.every(w => w > 0.3 && w < 0.7));

console.log(fallas ? `\n${fallas} prueba(s) fallaron` : '\nTodo bien ✓');
process.exit(fallas ? 1 : 0);
