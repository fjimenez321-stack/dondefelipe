// Pruebas de las reglas de las mascotas: vida, boutique (ropa, artículos, semilla), floración, despedida y poderes.
// Se ejecutan con el emulador de Firebase (necesita Java y Node), desde la raíz del repositorio:
//   npm i -D firebase-tools @firebase/rules-unit-testing firebase
//   npx firebase emulators:exec --only firestore --project demo-mascotas "node gatitos/prueba-mascotas.mjs"
// (en firebase.json, el emulador de Firestore debe usar el puerto 8085)
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { setLogLevel, doc, setDoc, getDoc, serverTimestamp, runTransaction, Timestamp } from 'firebase/firestore';
import fs from 'fs';
import vm from 'vm';
setLogLevel('silent');
// El mismo motor que usa la página (gatitos/mascota.js).
const ctxJs = { window: {} }; vm.createContext(ctxJs);
vm.runInContext(fs.readFileSync(new URL('./mascota.js', import.meta.url), 'utf8'), ctxJs);
const M = ctxJs.window.MASCOTA;
const env = await initializeTestEnvironment({ projectId: 'demo-mascotas', firestore: { rules: fs.readFileSync(new URL('../firebase/firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8085 } });
const ctx = uid => env.authenticatedContext(uid, { email: uid + '@ejemplo.cl', email_verified: true, name: uid }).firestore();
const H = 3600000, hace = h => Timestamp.fromMillis(Date.now() - h * H);
let fallas = 0;
async function prueba(n, p, debe) { try { await (debe ? assertSucceeds(p) : assertFails(p)); console.log('  ✓', n); } catch (e) { fallas++; console.log('  ✗', n, (e.message || '').replace(/\s+/g, ' ').slice(0, 600)); } }
async function sembrar(u, masc, ids) {
  await env.withSecurityRulesDisabled(async c => { const db = c.firestore();
    await setDoc(doc(db, 'banco_vinculos', u + '@ejemplo.cl'), { cuenta: 'c-' + u, numero: '1', nombre: u });
    await setDoc(doc(db, 'banco_cuentas', 'c-' + u), { numero: '1', nombre: u, apellido: 'P', curso: '', saldo: 1000000, ops: 0, estado: 'Activa' });
    await setDoc(doc(db, 'gatitos', u), { uid: u, nombre: u, ids, favorito: ids[0], actualizado: new Date() });
    if (masc) await setDoc(doc(db, 'mascotas', u), Object.assign({ uid: u, cuenta: 'c-' + u, comida: 100, higiene: 100, diversion: 100, energia: 100, salud: 100, acc: 'jugar', cambio: hace(24 * 30), actualizado: hace(1) }, masc));
  });
}
const leer = async (col, id) => { let r; await env.withSecurityRulesDisabled(async c => { r = (await getDoc(doc(c.firestore(), col, id))).data(); }); return r; };
const msDe = t => t && t.toMillis ? t.toMillis() : t;
// Una acción como la hace la página: estado y reloj calculados ahora, y el cobro si tiene costo.
function accion(db, u, acc, extra, costo) {
  return runTransaction(db, async tx => {
    const rm = doc(db, 'mascotas', u), m = (await tx.get(rm)).data(), rc = doc(db, 'banco_cuentas', 'c-' + u);
    const c = costo ? (await tx.get(rc)).data() : null;
    const mm = Object.assign({}, m, { t: msDe(m.t) }), e = M.estado(mm, Date.now(), {}), n = M.aplicar(e, acc);
    const d = Object.assign({}, m, n, M.camposReloj(mm, Date.now(), {}), { acc, t: serverTimestamp(), actualizado: serverTimestamp() });
    ['inv', 'viste', 'vidas', 'memorial'].forEach(k => { if (d[k] === undefined) d[k] = k === 'inv' ? [] : {}; });
    if (d.semilla === undefined) d.semilla = -1; if (d.item === undefined) d.item = '';
    Object.assign(d, typeof extra === 'function' ? extra(d, m) : extra || {});
    if (costo) {
      const ops = (c.ops || 0) + 1, saldo = c.saldo - costo;
      tx.update(rc, { saldo, ops, actualizado: serverTimestamp() });
      tx.set(doc(db, 'banco_movs', 'op-c-' + u + '-' + ops), { cuenta: 'c-' + u, numero: '1', nombre: u + ' P', curso: '', monto: -costo, motivo: 'Mascota', tipo: 'mascota', saldoDespues: saldo, profe: '', fecha: serverTimestamp() });
    }
    tx.set(rm, d);
  });
}

console.log('Vida y cuidados');
await sembrar('ana', { gatito: 'naranjo', t: hace(10) }, ['naranjo', 'gris']);
const A = ctx('ana');
await prueba('mascota antigua (sin campos de vida) come y empieza a contar su vida', accion(A, 'ana', 'comer1', null, 8000), true);
await prueba('jugar diciendo que tiene 1 año menos de edad', accion(A, 'ana', 'jugar', d => ({ edad: d.edad - 100 })), false);
await prueba('jugar con más horas «bien cuidada» de las reales', accion(A, 'ana', 'jugar', d => ({ bien: d.bien + 50 })), false);
await prueba('jugar con el reloj correcto', accion(A, 'ana', 'jugar'), true);

console.log('Boutique');
await prueba('comprar un sombrero de copa (₣40.000)', accion(A, 'ana', 'comprar', (d, m) => ({ item: 'copa', inv: (m.inv || []).concat(['copa']) }), 40000), true);
await prueba('comprar la corona pagando como sombrero de copa', accion(A, 'ana', 'comprar', (d, m) => ({ item: 'corona', inv: (m.inv || []).concat(['corona']) }), 40000), false);
await prueba('comprar otra vez el sombrero de copa', accion(A, 'ana', 'comprar', (d, m) => ({ item: 'copa', inv: (m.inv || []).concat(['copa']) }), 40000), false);
await prueba('comprar gratis (sin pagar)', accion(A, 'ana', 'comprar', (d, m) => ({ item: 'lentes', inv: (m.inv || []).concat(['lentes']) })), false);
await prueba('comprar un sofá (₣50.000)', accion(A, 'ana', 'comprar', (d, m) => ({ item: 'sofa', inv: (m.inv || []).concat(['sofa']) }), 50000), true);
await prueba('ponerse el sombrero de copa', accion(A, 'ana', 'vestir', { viste: { cabeza: 'copa', cara: '', cuello: '' } }), true);
await prueba('ponerse el sombrero en la cara', accion(A, 'ana', 'vestir', { viste: { cabeza: '', cara: 'copa', cuello: '' } }), false);
await prueba('ponerse una corona que no compró', accion(A, 'ana', 'vestir', { viste: { cabeza: 'corona', cara: '', cuello: '' } }), false);
await prueba('vestir y de paso subirse la comida a 100', accion(A, 'ana', 'vestir', { viste: { cabeza: 'copa', cara: '', cuello: '' }, comida: 100 }), false);

console.log('Floración');
await prueba('sembrar sin tener semilla', accion(A, 'ana', 'sembrar', d => ({ semilla: d.edad })), false);
await prueba('comprar la semilla de floración (₣200.000)', accion(A, 'ana', 'comprar', (d, m) => ({ item: 'semilla', inv: (m.inv || []).concat(['semilla']) }), 200000), true);
await prueba('sembrarla', accion(A, 'ana', 'sembrar', (d, m) => ({ semilla: d.edad, inv: m.inv.filter(x => x !== 'semilla') })), true);
await prueba('cambiar de mascota estando sembrada (enraizada)', accion(A, 'ana', 'cambiar', (d, m) => ({ gatito: 'gris', cambio: serverTimestamp(), vidas: { naranjo: { edad: d.edad, bien: d.bien, mal: d.mal } }, edad: 0, bien: 0, mal: 0 })), false);
await prueba('venderla (publicarla) estando enraizada', runTransaction(A, async tx => {
  tx.update(doc(A, 'gatitos', 'ana'), { ids: ['gris'], favorito: 'gris', actualizado: serverTimestamp() });
  tx.set(doc(A, 'mercado_items', 'g-ana-naranjo'), { estado: 'venta' });
}), false);

console.log('Cambio de mascota (la vida de cada gatito se guarda aparte)');
await sembrar('beto', { gatito: 'gris', t: hace(5), edad: 100, bien: 80, mal: 0 }, ['gris', 'negro']);
const B = ctx('beto');
await prueba('cambiar a Medianoche guardando la vida de Gris', accion(B, 'beto', 'cambiar', d => ({ gatito: 'negro', cambio: serverTimestamp(), vidas: { gris: { edad: d.edad, bien: d.bien, mal: d.mal } }, edad: 0, bien: 0, mal: 0 })), true);
await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'mascotas', 'beto'), Object.assign(await leer('mascotas', 'beto'), { cambio: hace(24 * 8) })); });
await prueba('volver a Gris con su edad en 0 (debe recuperar la guardada)', accion(B, 'beto', 'cambiar', d => ({ gatito: 'gris', cambio: serverTimestamp(), vidas: { gris: (d.vidas || {}).gris, negro: { edad: d.edad, bien: d.bien, mal: d.mal } }, edad: 0, bien: 0, mal: 0 })), false);
await prueba('volver a Gris con su vida guardada', accion(B, 'beto', 'cambiar', (d, m) => ({ gatito: 'gris', cambio: serverTimestamp(), vidas: Object.assign({}, m.vidas, { negro: { edad: d.edad, bien: d.bien, mal: d.mal } }), edad: m.vidas.gris.edad, bien: m.vidas.gris.bien, mal: m.vidas.gris.mal })), true);

console.log('Fin de la vida');
// Cata: Tricolor con 179 días y 23 horas, mal cuidada (35 % del tiempo con algo en 0 → vida ≈ 102 días): ya partió.
await sembrar('cata', { gatito: 'tricolor', t: hace(2), edad: 179 * 24 + 23, bien: 0, mal: 0.35 * 180 * 24 }, ['tricolor', 'naranjo']);
const C = ctx('cata');
const despedir = (db, u, quitar) => runTransaction(db, async tx => {
  const rm = doc(db, 'mascotas', u), m = (await tx.get(rm)).data(), rg = doc(db, 'gatitos', u), g = (await tx.get(rg)).data();
  tx.set(rm, Object.assign({}, m, { gatito: '', acc: 'despedir', comida: 100, higiene: 100, diversion: 100, energia: 100, salud: 100, edad: 0, bien: 0, mal: 0, semilla: -1,
    memorial: Object.assign({}, m.memorial || {}, { [m.gatito]: 180 }), inv: m.inv || [], viste: m.viste || {}, vidas: m.vidas || {}, item: m.item || '', t: serverTimestamp(), actualizado: serverTimestamp() }));
  if (quitar) tx.update(rg, { ids: g.ids.filter(x => x !== m.gatito), favorito: g.ids.filter(x => x !== m.gatito)[0], actualizado: serverTimestamp() });
});
await prueba('cuidar a una mascota que ya partió', accion(C, 'cata', 'jugar'), false);
await prueba('despedirla sin sacarla de la colección', despedir(C, 'cata', false), false);
await prueba('despedir a una mascota viva (Ana)', despedir(A, 'ana', true), false);
await prueba('sacar un gatito de la colección sin despedida', runTransaction(A, async tx => { tx.update(doc(A, 'gatitos', 'ana'), { ids: ['gris'], favorito: 'gris', actualizado: serverTimestamp() }); }), false);
await prueba('despedirla: sale de la colección y queda en el recuerdo', despedir(C, 'cata', true), true);
const adoptar = (db, u, g) => runTransaction(db, async tx => { const rm = doc(db, 'mascotas', u), m = (await tx.get(rm)).data();
  tx.set(rm, Object.assign({}, m, { gatito: g, acc: 'adoptar', comida: 100, higiene: 100, diversion: 100, energia: 100, salud: 100, edad: 0, bien: 0, mal: 0, semilla: -1, cambio: serverTimestamp(), t: serverTimestamp(), actualizado: serverTimestamp() })); });
await prueba('adoptar otra vez a Tricolor (ya no la tiene)', adoptar(C, 'cata', 'tricolor'), false);
await prueba('adoptar a Michi Naranjo', adoptar(C, 'cata', 'naranjo'), true);

console.log('Poderes con floración');
// Dani: Nietzsche florecido (sembrado hace 200 h de cuidado) y bien cuidado.
await sembrar('dani', { gatito: 'nietzsche', t: hace(1), edad: 400, bien: 390, mal: 0, semilla: 200, inv: [], viste: {}, vidas: {}, memorial: {}, item: '' }, ['nietzsche', 'siames']);
await sembrar('eli', { gatito: 'nietzsche', t: hace(1), edad: 300, bien: 290, mal: 0, semilla: 200, inv: [], viste: {}, vidas: {}, memorial: {}, item: '' }, ['nietzsche', 'siames']);
await sembrar('fran', { gatito: 'siames', t: hace(1), edad: 400, bien: 390, mal: 0, semilla: 200, inv: [], viste: {}, vidas: {}, memorial: {}, item: '' }, ['siames', 'naranjo']);
const mesHoy = () => { const d = new Date(Date.now() - 14400000); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
const semanaHoy = () => Math.floor((Math.floor((Date.now() - 14400000) / 86400000) + 3) / 7);
const reclamarMes = (db, u, x) => runTransaction(db, async tx => {
  const rc = doc(db, 'banco_cuentas', 'c-' + u), c = (await tx.get(rc)).data(), ops = c.ops + 1;
  const item = 'Gato Nietzsche: ' + (5 * x) + ' décimas formativas y ' + (2 * x) + ' décimas sumativas del mes' + (x === 2 ? ' (×2 mascota feliz)' : x === 3 ? ' (×3 floración feliz)' : '');
  tx.update(rc, { saldo: c.saldo, ops, actualizado: serverTimestamp() });
  tx.set(doc(db, 'banco_movs', 'op-c-' + u + '-' + ops), { cuenta: 'c-' + u, numero: '1', nombre: u + ' P', curso: '', monto: 0, motivo: 'Poder mensual', tipo: 'poder-mensual', saldoDespues: c.saldo, profe: '', fecha: serverTimestamp(), item, canje: 'pendiente' });
  tx.set(doc(db, 'gatitos_poderes_mes', 'c-' + u + '__' + mesHoy()), { cuenta: 'c-' + u, uid: u, mes: mesHoy(), fecha: serverTimestamp() });
});
const D = ctx('dani'), E = ctx('eli'), Fr = ctx('fran');
await prueba('Eli (aún germinando) reclama ×3', reclamarMes(E, 'eli', 3), false);
await prueba('Eli (germinando, feliz) reclama ×2', reclamarMes(E, 'eli', 2), true);
await prueba('Dani (florecido y feliz) reclama ×3', reclamarMes(D, 'dani', 3), true);
const reclamarSem = (db, u, n, flor) => runTransaction(db, async tx => {
  const rc = doc(db, 'banco_cuentas', 'c-' + u), c = (await tx.get(rc)).data(), ops = c.ops + 1;
  const item = 'Gatitos: ' + n + ' décimas formativas' + (flor ? ' (floración ×1,5)' : '');
  tx.update(rc, { saldo: c.saldo, ops, actualizado: serverTimestamp() });
  tx.set(doc(db, 'banco_movs', 'op-c-' + u + '-' + ops), { cuenta: 'c-' + u, numero: '1', nombre: u + ' P', curso: '', monto: 0, motivo: 'Poder semanal', tipo: 'poder-gatito', saldoDespues: c.saldo, profe: '', fecha: serverTimestamp(), item, canje: 'pendiente' });
  tx.set(doc(db, 'gatitos_poderes', 'c-' + u + '__s' + semanaHoy()), { cuenta: 'c-' + u, uid: u, semana: semanaHoy(), decimas: n, fecha: serverTimestamp() });
});
await prueba('Dani (mascota mensual) reclama semanal con floración', reclamarSem(D, 'dani', 3, true), false);
await prueba('Fran (Siamés florecido) reclama 5 en vez de 3', reclamarSem(Fr, 'fran', 5, true), true);

console.log(fallas ? `\n${fallas} prueba(s) fallaron` : '\nTodas las pruebas pasaron');
await env.cleanup();
process.exit(fallas ? 1 : 0);
