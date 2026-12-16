/* Motor de batallas de gatitos (estilo Pokémon), 1 contra 1 por turnos.
   Es puro y determinista: el mismo estado + las mismas jugadas dan siempre el mismo resultado,
   porque el azar sale de una semilla guardada en el estado (estado.rng). Así, más adelante, una
   batalla en línea se puede guardar como «semilla + jugadas» y cualquiera puede repetirla y verificarla.
   Funciona en el navegador (window.BATALLA) y en Node (module.exports).

   Uso:
     var a = BATALLA.luchador({ id: 'naranjo', cuidado: 'feliz' });
     var b = BATALLA.luchador({ id: 'siames' });
     var e = BATALLA.nueva(a, b, 12345);
     var r = BATALLA.turno(e, 'aranar', 'pelos');   // r.estado (nuevo), r.eventos (lo que pasó, en orden)
     r.estado.fin  → null mientras sigue; si terminó: { ganador: 0 | 1 | -1 (empate), motivo } */
(function (raiz) {
  'use strict';

  // ── Ataques ── poder (daño base), prec (% de acierto), pp (usos por batalla), crit (prob. de golpe crítico)
  var ATAQUES = {
    aranar: { nombre: 'Arañar',       emoji: '🐾', poder: 20, prec: 95, pp: 15, crit: 0.0625,
              txt: 'Zarpazo rápido y seguro.' },
    pelos:  { nombre: 'Lanzar pelos', emoji: '🌀', poder: 10, prec: 90, pp: 10, crit: 0.0625,
              txt: 'Bola de pelos a la cara: el rival pierde puntería (−1 precisión, hasta −3).' },
    morder: { nombre: 'Morder',       emoji: '🦷', poder: 40, prec: 75, pp: 5,  crit: 0.125,
              txt: 'El ataque más grave: mucho daño, pero falla más. 30 % de dejar una herida que sangra 3 turnos.' }
  };
  var FORCEJEO = { nombre: 'Forcejeo', emoji: '😾', poder: 8, prec: 100, pp: 0, crit: 0, txt: 'Sin ataques: forcejea y se lastima un poco.' };
  var HERIDA = { prob: 0.30, turnos: 3, frac: 1 / 16 };   // daño por turno = 1/16 de la vida máxima
  var NIVEL = 50, TURNOS_MAX = 60;

  // ── Estadísticas ──
  // Base igual para todos; la rareza da una ventaja pequeña (+2 % por nivel, máx. +10 %) para que
  // un gatito común bien cuidado pueda ganarle a uno mítico descuidado. El cuidado pesa más que la plata.
  var BASE = { vida: 60, ataque: 50, defensa: 50, velocidad: 50 };
  var NIVEL_RAREZA = { comun: 0, pococomun: 1, raro: 2, epico: 3, legendario: 4, heroe: 4, mitico: 5 };
  var CUIDADO = {
    feliz:   { mult: 1.10, txt: 'Bien cuidada (+10 %)' },
    normal:  { mult: 1.00, txt: 'Normal' },
    descuidada: { mult: 0.90, txt: 'Descuidada (−10 %)' },
    enferma: { mult: 0,    txt: 'Enferma: no puede pelear' }
  };
  // Personalidad: cada gatito reparte distinto sus puntos (sale de su id, así es siempre la misma).
  var PERSONALIDADES = [
    { id: 'equilibrado', nombre: 'Equilibrado', mod: { vida: 1.00, ataque: 1.00, defensa: 1.00, velocidad: 1.00 } },
    { id: 'agil',        nombre: 'Ágil',        mod: { vida: 0.95, ataque: 1.00, defensa: 0.90, velocidad: 1.20 } },
    { id: 'fiero',       nombre: 'Fiero',       mod: { vida: 0.95, ataque: 1.20, defensa: 0.90, velocidad: 1.00 } },
    { id: 'resistente',  nombre: 'Resistente',  mod: { vida: 1.15, ataque: 0.95, defensa: 1.10, velocidad: 0.85 } }
  ];
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function personalidadDe(id) { return PERSONALIDADES[hash(String(id)) % PERSONALIDADES.length]; }

  // ── Azar con semilla (mulberry32) ── devuelve [número 0..1, nueva semilla]
  function azar(s) {
    s = (s + 0x6D2B79F5) >>> 0;
    var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
  }
  function tirar(e) { var r = azar(e.rng); e.rng = r[1]; return r[0]; }

  function catalogo() { return (raiz.GATITOS || []); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  // Crea un luchador. o: { id, nombre?, rareza?, cuidado?: 'feliz'|'normal'|'descuidada'|'enferma', dueno? }
  function luchador(o) {
    var g = catalogo().find(function (x) { return x.id === o.id; }) || {};
    var rareza = o.rareza || g.rareza || 'comun', cuidado = CUIDADO[o.cuidado] ? o.cuidado : 'normal';
    var p = personalidadDe(o.id), k = (1 + 0.02 * (NIVEL_RAREZA[rareza] || 0)) * CUIDADO[cuidado].mult, st = {};
    Object.keys(BASE).forEach(function (s) { st[s] = Math.round(BASE[s] * p.mod[s] * k); });
    var pp = {}; Object.keys(ATAQUES).forEach(function (a) { pp[a] = ATAQUES[a].pp; });
    return {
      id: o.id, nombre: o.nombre || g.nombre || o.id, rareza: rareza, cuidado: cuidado, dueno: o.dueno || '',
      personalidad: p.id, stats: st, vida: st.vida, pp: pp,
      precision: 0,          // etapas: 0 a −3 (por «Lanzar pelos»)
      herida: 0              // turnos de sangrado que quedan
    };
  }
  function puedePelear(l) { return l.cuidado !== 'enferma' && l.stats.vida > 0; }

  function nueva(a, b, semilla) {
    if (!puedePelear(a) || !puedePelear(b)) throw new Error('Una mascota enferma no puede pelear: llévala al veterinario.');
    return { v: 1, semilla: semilla >>> 0, rng: semilla >>> 0, turno: 0, lados: [copia(a), copia(b)], fin: null, jugadas: [] };
  }

  // Ataques que puede usar ese lado ahora (si no le queda ninguno: forcejeo).
  function opciones(e, lado) {
    var l = e.lados[lado], ops = Object.keys(ATAQUES).filter(function (a) { return l.pp[a] > 0; });
    return ops.length ? ops : ['forcejeo'];
  }
  function valida(e, lado, acc) { return acc === 'rendirse' || opciones(e, lado).indexOf(acc) >= 0; }

  var MULT_PREC = [1, 0.75, 0.6, 0.5];   // por etapas de precisión perdidas (0, −1, −2, −3)

  function danio(e, at, df, A, crit) {
    var base = Math.floor(Math.floor((2 * NIVEL / 5 + 2) * A.poder * at.stats.ataque / df.stats.defensa) / 50) + 2;
    var var_ = 0.85 + tirar(e) * 0.15;
    return Math.max(1, Math.floor(base * var_ * (crit ? 1.5 : 1)));
  }

  function atacar(e, i, acc, ev) {
    var at = e.lados[i], df = e.lados[1 - i];
    var A = acc === 'forcejeo' ? FORCEJEO : ATAQUES[acc];
    if (acc !== 'forcejeo') at.pp[acc]--;
    ev.push({ t: 'usa', lado: i, ataque: acc, txt: at.nombre + ' usa ' + A.nombre + ' ' + A.emoji });
    var prob = A.prec / 100 * MULT_PREC[-at.precision];
    if (tirar(e) >= prob) { ev.push({ t: 'falla', lado: i, txt: '¡Falló!' + (at.precision < 0 ? ' (tiene pelos en los ojos)' : '') }); return; }
    var crit = tirar(e) < A.crit, d = Math.min(df.vida, danio(e, at, df, A, crit));
    df.vida -= d;
    ev.push({ t: 'golpe', lado: 1 - i, ataque: acc, danio: d, crit: crit, vida: df.vida,
      txt: (crit ? '¡Golpe crítico! ' : '') + df.nombre + ' pierde ' + d + ' de vida.' });
    if (acc === 'pelos' && df.vida > 0) {
      if (df.precision > -3) { df.precision--; ev.push({ t: 'efecto', lado: 1 - i, efecto: 'precision', valor: df.precision, txt: '¡' + df.nombre + ' quedó con pelos en los ojos! Pierde puntería.' }); }
      else ev.push({ t: 'efecto', lado: 1 - i, efecto: 'nada', txt: df.nombre + ' ya no puede ver menos.' });
    }
    if (acc === 'morder' && df.vida > 0 && df.herida === 0 && tirar(e) < HERIDA.prob) {
      df.herida = HERIDA.turnos; ev.push({ t: 'efecto', lado: 1 - i, efecto: 'herida', txt: '¡La mordida dejó una herida! ' + df.nombre + ' sangrará unos turnos.' });
    }
    if (acc === 'forcejeo' && at.vida > 0) {
      var r = Math.max(1, Math.floor(at.stats.vida / 8)); at.vida = Math.max(0, at.vida - r);
      ev.push({ t: 'golpe', lado: i, danio: r, vida: at.vida, txt: at.nombre + ' se lastima forcejeando (−' + r + ').' });
    }
  }

  // Resuelve un turno. accs: ataque de cada lado ('aranar' | 'pelos' | 'morder' | 'forcejeo' | 'rendirse').
  function turno(estado, acc0, acc1) {
    if (estado.fin) throw new Error('La batalla ya terminó.');
    var e = copia(estado), accs = [acc0, acc1], ev = [];
    [0, 1].forEach(function (i) { if (!valida(e, i, accs[i])) throw new Error('Ataque no válido para ' + e.lados[i].nombre + ': ' + accs[i]); });
    e.turno++; e.jugadas.push([acc0, acc1]);
    ev.push({ t: 'turno', n: e.turno, txt: 'Turno ' + e.turno });
    // Rendirse se resuelve primero.
    var r0 = acc0 === 'rendirse', r1 = acc1 === 'rendirse';
    if (r0 || r1) {
      e.fin = { ganador: r0 && r1 ? -1 : r0 ? 1 : 0, motivo: 'rendicion' };
      if (r0) ev.push({ t: 'rinde', lado: 0, txt: e.lados[0].nombre + ' se rinde.' });
      if (r1) ev.push({ t: 'rinde', lado: 1, txt: e.lados[1].nombre + ' se rinde.' });
      return { estado: e, eventos: ev };
    }
    // Orden: el más veloz primero; si empatan, al azar.
    var v0 = e.lados[0].stats.velocidad, v1 = e.lados[1].stats.velocidad;
    var primero = v0 > v1 ? 0 : v1 > v0 ? 1 : (tirar(e) < 0.5 ? 0 : 1), orden = [primero, 1 - primero];
    for (var k = 0; k < 2; k++) {
      var i = orden[k];
      if (e.lados[i].vida <= 0) continue;
      atacar(e, i, accs[i], ev);
      if (e.lados[0].vida <= 0 || e.lados[1].vida <= 0) break;
    }
    // Fin de turno: heridas que sangran.
    [0, 1].forEach(function (i) {
      var l = e.lados[i];
      if (l.vida > 0 && l.herida > 0) {
        var d = Math.min(l.vida, Math.max(1, Math.floor(l.stats.vida * HERIDA.frac)));
        l.vida -= d; l.herida--;
        ev.push({ t: 'golpe', lado: i, danio: d, vida: l.vida, sangra: true, txt: l.nombre + ' sangra por la herida (−' + d + ').' });
      }
    });
    var m0 = e.lados[0].vida <= 0, m1 = e.lados[1].vida <= 0;
    if (m0 || m1) {
      e.fin = { ganador: m0 && m1 ? -1 : m0 ? 1 : 0, motivo: 'ko' };
      [0, 1].forEach(function (i) { if (e.lados[i].vida <= 0) ev.push({ t: 'ko', lado: i, txt: '¡' + e.lados[i].nombre + ' no puede seguir!' }); });
    } else if (e.turno >= TURNOS_MAX) {
      // Por si acaso: gana quien tenga más vida (en proporción).
      var p0 = e.lados[0].vida / e.lados[0].stats.vida, p1 = e.lados[1].vida / e.lados[1].stats.vida;
      e.fin = { ganador: p0 > p1 ? 0 : p1 > p0 ? 1 : -1, motivo: 'tiempo' };
      ev.push({ t: 'tiempo', txt: '¡Se acabó el tiempo! Gana quien tiene más vida.' });
    }
    if (e.fin) ev.push({ t: 'fin', ganador: e.fin.ganador, txt: e.fin.ganador < 0 ? '¡Empate!' : '¡Gana ' + e.lados[e.fin.ganador].nombre + '!' });
    return { estado: e, eventos: ev };
  }

  // Rival de la computadora: sencillo pero no tonto.
  function ia(e, lado, nivel) {
    var yo = e.lados[lado], el = e.lados[1 - lado], ops = opciones(e, lado);
    if (ops[0] === 'forcejeo') return 'forcejeo';
    var x = tirar({ rng: (e.rng ^ (lado + 1) * 2654435761) >>> 0 });   // no gasta el azar de la batalla
    if (nivel === 'facil') return ops[Math.floor(x * ops.length)];
    // Si con un arañazo seguro lo deja KO, arañar.
    if (ops.indexOf('aranar') >= 0 && el.vida <= 8) return 'aranar';
    // Al principio, ensuciarle la vista si aún ve bien.
    if (ops.indexOf('pelos') >= 0 && el.precision > -2 && el.vida > el.stats.vida * 0.4 && x < 0.45) return 'pelos';
    // Morder si queda y la suerte acompaña (más si al rival le queda mucha vida).
    if (ops.indexOf('morder') >= 0 && x < (el.vida > el.stats.vida * 0.5 ? 0.55 : 0.3)) return 'morder';
    return ops.indexOf('aranar') >= 0 ? 'aranar' : ops[0];
  }

  // Repite una batalla completa desde la semilla y las jugadas (para verificar un resultado).
  function repetir(a, b, semilla, jugadas) {
    var e = nueva(a, b, semilla);
    for (var i = 0; i < jugadas.length && !e.fin; i++) e = turno(e, jugadas[i][0], jugadas[i][1]).estado;
    return e;
  }

  // Cuidado de la mascota a partir de su estado (gatitos/mascota.js). Para gatitos que no son tu mascota: 'normal'.
  function cuidadoDe(estadoMascota) {
    var M = raiz.MASCOTA; if (!estadoMascota || !M) return 'normal';
    if (estadoMascota.salud < 40) return 'enferma';
    if (M.feliz(estadoMascota)) return 'feliz';
    if (estadoMascota.comida < 20 || estadoMascota.higiene < 20 || estadoMascota.diversion < 20) return 'descuidada';
    return 'normal';
  }

  var B = {
    ATAQUES: ATAQUES, FORCEJEO: FORCEJEO, HERIDA: HERIDA, CUIDADO: CUIDADO, PERSONALIDADES: PERSONALIDADES,
    NIVEL_RAREZA: NIVEL_RAREZA, TURNOS_MAX: TURNOS_MAX,
    luchador: luchador, puedePelear: puedePelear, personalidadDe: personalidadDe, nueva: nueva, turno: turno,
    opciones: opciones, valida: valida, ia: ia, repetir: repetir, cuidadoDe: cuidadoDe,
    semilla: function () { return (Math.random() * 4294967296) >>> 0; }
  };
  raiz.BATALLA = B;
  if (typeof module !== 'undefined' && module.exports) module.exports = B;
})(typeof window !== 'undefined' ? window : globalThis);
