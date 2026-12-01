/* Mascota (como Pou / Tamagotchi): debe coincidir con firebase/firestore.rules (sección «Mascotas»).
   Nada se descuenta en tiempo real: se guarda cada estado y la hora (t), y se calcula lo que bajó desde
   entonces. Nunca muere: si la descuidas se enferma y hay que llevarla al veterinario. */
(function () {
  'use strict';
  var M = window.MASCOTA = {
    // por hora (la energía sube sola: la mascota duerme cuando no juegas)
    ritmo: { comida: 2.0, higiene: 1.4, diversion: 1.4, energia: 5.0, salud: 1.5 },
    acciones: {
      comer1: { nombre: 'Alimentar', emoji: '🍗', costo: 8000, txt: '+40 comida' },
      comer2: { nombre: 'Comida premium', emoji: '🍣', costo: 20000, txt: 'comida al 100 y +5 salud' },
      banar: { nombre: 'Bañar', emoji: '🛁', costo: 10000, txt: 'higiene al 100' },
      jugar: { nombre: 'Jugar', emoji: '🧶', costo: 0, txt: '+25 diversión · −20 energía · −5 higiene', energiaMin: 20 },
      vet: { nombre: 'Veterinario', emoji: '🩺', costo: 40000, txt: 'salud al 100' },
      // tienda: comida, juguetes y cuidado
      galletas: { nombre: 'Galletas para gato', emoji: '🍪', costo: 4000, txt: '+15 comida · +10 diversión', tienda: true },
      atun: { nombre: 'Lata de atún', emoji: '🐟', costo: 14000, txt: '+70 comida', tienda: true },
      raton: { nombre: 'Ratón de juguete', emoji: '🐭', costo: 6000, txt: '+40 diversión · −10 energía', energiaMin: 10, tienda: true },
      laser: { nombre: 'Puntero láser', emoji: '🔴', costo: 12000, txt: 'diversión al 100 · −25 energía', energiaMin: 25, tienda: true },
      cepillo: { nombre: 'Cepillado', emoji: '🪮', costo: 5000, txt: '+40 higiene', tienda: true },
      cama: { nombre: 'Cama mullida', emoji: '🛏️', costo: 9000, txt: 'energía al 100', tienda: true }
    },
    estados: [['comida', '🍗', 'Comida'], ['higiene', '🧼', 'Higiene'], ['diversion', '🎾', 'Diversión'], ['energia', '😴', 'Energía'], ['salud', '❤️', 'Salud']],
    cambioDias: 7,
    // ── Vida (en días de cuidado: las pausas de vacaciones no cuentan) ──
    // Normal 6 meses · bien cuidada 8 · mal cuidada entre 4 y 1 · con floración 1 año.
    // «bien» = fracción del tiempo en que estuvo bien cuidada (≥ 50 % → 8 meses).
    // «mal» = fracción del tiempo con comida, higiene o diversión en 0, o enferma (≥ 25 % → 4 meses, y baja hasta 1 mes al 75 %).
    vida: { base: 180, bien: 240, malMax: 120, malMin: 30, flor: 365, germinaH: 168, umbralBien: 0.5, umbralMal: 0.25 },
    // ── Boutique (Mercado → 🎀 Boutique): ropa (una prenda por zona), artículos para su rincón y la semilla de floración.
    // ¡Ojo! Precios y zonas también en firebase/firestore.rules (precioArticulo y zonaArticulo).
    zonas: [['cabeza', 'Cabeza'], ['cara', 'Cara'], ['cuello', 'Cuello']],
    articulos: {
      mono:     { nombre: 'Moño rosado',        emoji: '🎀', precio: 15000,  tipo: 'ropa', zona: 'cabeza' },
      jockey:   { nombre: 'Jockey',             emoji: '🧢', precio: 20000,  tipo: 'ropa', zona: 'cabeza' },
      paja:     { nombre: 'Sombrero de paja',   emoji: '👒', precio: 25000,  tipo: 'ropa', zona: 'cabeza' },
      copa:     { nombre: 'Sombrero de copa',   emoji: '🎩', precio: 40000,  tipo: 'ropa', zona: 'cabeza' },
      birrete:  { nombre: 'Birrete',            emoji: '🎓', precio: 60000,  tipo: 'ropa', zona: 'cabeza' },
      corona:   { nombre: 'Corona',             emoji: '👑', precio: 150000, tipo: 'ropa', zona: 'cabeza' },
      anteojos: { nombre: 'Anteojos de lectura', emoji: '👓', precio: 16000, tipo: 'ropa', zona: 'cara' },
      lentes:   { nombre: 'Lentes de sol',      emoji: '🕶️', precio: 22000,  tipo: 'ropa', zona: 'cara' },
      cascabel: { nombre: 'Collar con cascabel', emoji: '🔔', precio: 12000, tipo: 'ropa', zona: 'cuello' },
      bufanda:  { nombre: 'Bufanda',            emoji: '🧣', precio: 18000,  tipo: 'ropa', zona: 'cuello' },
      corbata:  { nombre: 'Corbata',            emoji: '👔', precio: 20000,  tipo: 'ropa', zona: 'cuello' },
      medalla:  { nombre: 'Medalla de honor',   emoji: '🏅', precio: 45000,  tipo: 'ropa', zona: 'cuello' },
      // artículos: se ven en su rincón (posición dentro de la escena)
      globo:    { nombre: 'Globo',              emoji: '🎈', precio: 6000,   tipo: 'articulo', pos: 'right:24%;top:10%;font-size:38px' },
      ovillo:   { nombre: 'Ovillo de lana',     emoji: '🧶', precio: 8000,   tipo: 'articulo', pos: 'left:28%;bottom:16px;font-size:30px' },
      plato:    { nombre: 'Plato de cerámica',  emoji: '🥣', precio: 10000,  tipo: 'articulo', pos: 'left:8%;bottom:14px;font-size:36px' },
      peluche:  { nombre: 'Peluche de pescado', emoji: '🐟', precio: 12000,  tipo: 'articulo', pos: 'right:28%;bottom:16px;font-size:30px' },
      farol:    { nombre: 'Farol',              emoji: '🏮', precio: 18000,  tipo: 'articulo', pos: 'right:8%;top:14%;font-size:36px' },
      cuadro:   { nombre: 'Cuadro',             emoji: '🖼️', precio: 25000,  tipo: 'articulo', pos: 'left:6%;top:22%;font-size:40px' },
      casita:   { nombre: 'Casita de cartón',   emoji: '🏠', precio: 35000,  tipo: 'articulo', pos: 'right:5%;bottom:12px;font-size:56px' },
      sofa:     { nombre: 'Sofá',               emoji: '🛋️', precio: 50000,  tipo: 'articulo', pos: 'left:12%;bottom:40px;font-size:58px;opacity:.9' },
      // semilla de floración (se gasta al sembrarla)
      semilla:  { nombre: 'Semilla de floración', emoji: '🌱', precio: 200000, tipo: 'semilla' }
    }
  };
  var ms = function (t) { return t && t.toMillis ? t.toMillis() : (typeof t === 'number' ? t : 0); };
  function bajar(v, r, h) { return Math.max(0, v - r * h); }
  function enCero(v, r, h) { return Math.max(0, h - v / r); }
  // Horas que cuentan: ninguna si el profe pausó (vacaciones); y nada de lo que pasó durante la pausa.
  M.horas = function (m, ahora, cfg) {
    cfg = cfg || {};
    if (cfg.pausa) return 0;
    var ini = Math.max(ms(m.t), cfg.reanudada ? ms(cfg.reanudada) : 0);
    return Math.max(0, (ahora - ini) / 3600000);
  };
  M.estado = function (m, ahora, cfg) {
    var h = M.horas(m, ahora, cfg), r = M.ritmo;
    return {
      comida: bajar(m.comida, r.comida, h), higiene: bajar(m.higiene, r.higiene, h), diversion: bajar(m.diversion, r.diversion, h),
      energia: Math.min(100, m.energia + r.energia * h),
      salud: bajar(m.salud, r.salud, enCero(m.comida, r.comida, h) + enCero(m.higiene, r.higiene, h) + enCero(m.diversion, r.diversion, h))
    };
  };
  // Bien cuidada: comida, higiene, diversión y energía ≥ 70 y salud ≥ 80 (da ×2 en el poder mensual de ese gatito).
  M.feliz = function (e) { return e.comida >= 70 && e.higiene >= 70 && e.diversion >= 70 && e.energia >= 70 && e.salud >= 80; };
  // Estado después de una acción (redondeado hacia abajo, como se guarda).
  M.aplicar = function (e, a) {
    var n = { comida: e.comida, higiene: e.higiene, diversion: e.diversion, energia: e.energia, salud: e.salud };
    if (a === 'comer1') n.comida = Math.min(100, e.comida + 40);
    if (a === 'comer2') { n.comida = 100; n.salud = Math.min(100, e.salud + 5); }
    if (a === 'banar') n.higiene = 100;
    if (a === 'jugar') { n.diversion = Math.min(100, e.diversion + 25); n.energia = e.energia - 20; n.higiene = Math.max(0, e.higiene - 5); }
    if (a === 'vet') n.salud = 100;
    if (a === 'galletas') { n.comida = Math.min(100, e.comida + 15); n.diversion = Math.min(100, e.diversion + 10); }
    if (a === 'atun') n.comida = Math.min(100, e.comida + 70);
    if (a === 'raton') { n.diversion = Math.min(100, e.diversion + 40); n.energia = e.energia - 10; }
    if (a === 'laser') { n.diversion = 100; n.energia = e.energia - 25; }
    if (a === 'cepillo') n.higiene = Math.min(100, e.higiene + 40);
    if (a === 'cama') n.energia = 100;
    Object.keys(n).forEach(function (k) { n[k] = Math.max(0, Math.min(100, Math.floor(n[k]))); });
    return n;
  };
  // Cómo se siente (para el texto y la cara).
  M.animo = function (e) {
    if (e.salud < 40) return { cara: '🤒', txt: 'Está enferma. Llévala al veterinario.', clase: 'enferma' };
    if (e.comida < 20) return { cara: '😿', txt: '¡Tiene mucha hambre!', clase: 'triste' };
    if (e.higiene < 20) return { cara: '🙀', txt: 'Necesita un baño urgente.', clase: 'triste' };
    if (e.diversion < 20) return { cara: '😾', txt: 'Está aburrida. ¡Juega con ella!', clase: 'triste' };
    if (e.energia < 20) return { cara: '😪', txt: 'Está cansada: déjala dormir un rato.', clase: '' };
    if (M.feliz(e)) return { cara: '😻', txt: '¡Está feliz y bien cuidada!', clase: 'feliz' };
    return { cara: '😺', txt: 'Está bien, pero podría estar mejor.', clase: '' };
  };

  /* ═════ Vida y floración ═════ (debe coincidir con relojMascota / vidaDias en las reglas)
     En la mascota se guardan las horas de cuidado acumuladas hasta «t»: edad, bien y mal.
     Lo que pasó desde «t» se calcula igual que los estados: cada estado baja en línea recta, así que se sabe
     exactamente cuántas horas estuvo bien cuidada y cuántas con algo en 0. */
  M.tramo = function (m, h) {
    var r = M.ritmo, bien = 0, mal;
    if (m.salud >= 80) {
      var ini = Math.max(0, (70 - m.energia) / r.energia);
      var fin = Math.min((m.comida - 70) / r.comida, (m.higiene - 70) / r.higiene, (m.diversion - 70) / r.diversion);
      bien = Math.max(0, Math.min(h, fin) - ini);
    }
    mal = m.salud < 40 ? h : Math.max(0, h - Math.min(m.comida / r.comida, m.higiene / r.higiene, m.diversion / r.diversion));
    return { bien: bien, mal: mal };
  };
  // Horas de vida acumuladas ahora (edad), cuántas bien cuidada y cuántas mal cuidada.
  M.reloj = function (m, ahora, cfg) {
    var h = M.horas(m, ahora, cfg), tr = M.tramo(m, h);
    return { edad: (m.edad || 0) + h, bien: (m.bien || 0) + tr.bien, mal: (m.mal || 0) + tr.mal };
  };
  M.sembrada = function (m) { return typeof m.semilla === 'number' && m.semilla >= 0; };
  // Esperanza de vida en días según cómo la han cuidado.
  M.vidaDias = function (c, sembrada) {
    var V = M.vida, rm = c.edad > 0 ? c.mal / c.edad : 0, rb = c.edad > 0 ? c.bien / c.edad : 0;
    if (rm >= V.umbralMal) return rm >= 0.75 ? V.malMin : V.malMax - 180 * (rm - V.umbralMal);   // igual que vidaDias() en las reglas
    if (sembrada) return V.flor;
    return rb >= V.umbralBien ? V.bien : V.base;
  };
  // Todo junto: fase ('gato', 'germina', 'flor' o 'partio'), edad y vida en días, progreso de la germinación.
  M.vidaDe = function (m, ahora, cfg) {
    var c = M.reloj(m, ahora, cfg), sem = M.sembrada(m), vida = M.vidaDias(c, sem), edadD = c.edad / 24;
    var fase = !m.gatito ? 'vacia' : edadD >= vida ? 'partio' : !sem ? 'gato' : c.edad >= m.semilla + M.vida.germinaH ? 'flor' : 'germina';
    return { reloj: c, fase: fase, vida: vida, edad: edadD, quedan: Math.max(0, vida - edadD),
      germina: sem ? Math.min(1, (c.edad - m.semilla) / M.vida.germinaH) : 0,
      pBien: c.edad > 0 ? c.bien / c.edad : 0, pMal: c.edad > 0 ? c.mal / c.edad : 0 };
  };
  // Para los poderes, la floración cuenta con la edad guardada en la última acción (igual que florecida() en las reglas).
  M.florGuardada = function (m) { return M.sembrada(m) && (m.edad || 0) >= m.semilla + M.vida.germinaH; };
  // Multiplicador del poder mensual de ESE gatito: ×2 si es tu mascota bien cuidada, ×3 si además floreció (×2 × 1,5).
  M.multiplicador = function (m, gid, ahora, cfg) {
    if (!m || m.gatito !== gid) return 1;
    if (M.vidaDe(m, ahora, cfg).fase === 'partio' || !M.feliz(M.estado(m, ahora, cfg))) return 1;
    return M.florGuardada(m) ? 3 : 2;
  };
  // Décimas semanales con la floración bien cuidada (+50 %, redondeado hacia arriba; tope 5). Igual que decimasFlor() en las reglas.
  M.decimasFlor = function (n) { return n === 1 ? 2 : n === 2 ? 3 : n >= 3 ? 5 : 0; };
  M.florFeliz = function (m, ahora, cfg) { return !!m && M.vidaDe(m, ahora, cfg).fase !== 'partio' && M.florGuardada(m) && M.feliz(M.estado(m, ahora, cfg)); };
  // Campos de vida que se guardan en cada acción.
  M.camposReloj = function (m, ahora, cfg) { var c = M.reloj(m, ahora, cfg); return { edad: c.edad, bien: c.bien, mal: c.mal }; };

  // Campos nuevos con su valor por defecto (las mascotas antiguas no los tienen; las reglas usan los mismos).
  M.defectos = function (m) {
    return { inv: m.inv || [], viste: m.viste || {}, vidas: m.vidas || {}, memorial: m.memorial || {},
      semilla: typeof m.semilla === 'number' ? m.semilla : -1, item: m.item || '' };
  };
  var fmtF = function (n) { return '₣' + new Intl.NumberFormat('es-CL').format(Math.round(n || 0)); };
  // Escritura de una acción sobre la mascota viva (cuidar, comprar en la boutique, vestir, sembrar…), con su cobro si tiene costo.
  // o: { uid, cuentaId, acc, cfg, costo, motivo, extra(m, d) → campos que cambian }
  M.escribir = async function (DF, o) {
    var x = await DF.listo(), F = x.F, db = x.db; if (DF.reloj) await DF.reloj();
    var ahora = DF.ahora ? DF.ahora() : Date.now();
    if (o.costo && !o.cuentaId) throw new Error('Necesitas tu cuenta del banco vinculada.');
    return F.runTransaction(db, async function (tx) {
      var rm = F.doc(db, 'mascotas', o.uid), rc = o.costo ? F.doc(db, 'banco_cuentas', o.cuentaId) : null;
      var sm = await tx.get(rm), sc = rc ? await tx.get(rc) : null;
      if (!sm.exists() || !sm.data().gatito) throw new Error('Primero adopta una mascota en «Mi mascota».');
      var m = sm.data(), v = M.vidaDe(m, ahora, o.cfg || {});
      if (v.fase === 'partio') throw new Error('Tu mascota terminó su vida: abre «Mi mascota» para despedirla.');
      var e = M.estado(m, ahora, o.cfg || {}), A = M.acciones[o.acc];
      if (A && A.energiaMin && e.energia < A.energiaMin) throw new Error('Está muy cansada para eso: deja que duerma un rato.');
      var d = Object.assign({}, m, M.aplicar(e, o.acc), M.camposReloj(m, ahora, o.cfg || {}), M.defectos(m),
        { acc: o.acc, t: F.serverTimestamp(), actualizado: F.serverTimestamp() });
      if (o.extra) Object.assign(d, o.extra(m, d));
      var saldo = null;
      if (o.costo) {
        var c = sc.data(); if (!c) throw new Error('No se encontró tu cuenta del banco.');
        if ((c.saldo || 0) < o.costo) throw new Error('No te alcanza: cuesta ' + fmtF(o.costo) + '.');
        saldo = (c.saldo || 0) - o.costo; var ops = (c.ops || 0) + 1;
        tx.update(rc, { saldo: saldo, ops: ops, actualizado: F.serverTimestamp() });
        tx.set(F.doc(db, 'banco_movs', 'op-' + o.cuentaId + '-' + ops), { cuenta: o.cuentaId, numero: String(c.numero || ''), nombre: ((c.nombre || '') + ' ' + (c.apellido || '')).trim(), curso: c.curso || '',
          monto: -o.costo, motivo: String(o.motivo || 'Mascota').slice(0, 200), tipo: 'mascota', saldoDespues: saldo, profe: '', fecha: F.serverTimestamp() });
      }
      tx.set(rm, d);
      return { d: d, saldo: saldo };
    });
  };
  // Comprar en la boutique (ropa, artículo o semilla): queda en el inventario de tu mascota.
  M.comprar = function (DF, uid, cuentaId, item, cfg, nombreGato) {
    var a = M.articulos[item]; if (!a) return Promise.reject(new Error('Ese artículo no existe.'));
    return M.escribir(DF, { uid: uid, cuentaId: cuentaId, acc: 'comprar', cfg: cfg, costo: a.precio,
      motivo: 'Boutique gatuna: ' + a.nombre.toLowerCase() + (nombreGato ? ' para ' + nombreGato : ''),
      extra: function (m, d) {
        if ((d.inv || []).indexOf(item) >= 0) throw new Error('Ya tienes ' + a.nombre.toLowerCase() + '.');
        if (item === 'semilla' && M.sembrada(m)) throw new Error('Tu mascota ya está sembrada.');
        return { item: item, inv: d.inv.concat([item]) };
      } });
  };

  // Despedida: cuando se le acaba la vida, el gatito sale de la colección y queda en el recuerdo.
  // Se hace sola al abrir la mascota o el Mercado. Devuelve el nombre del gatito, o null si no hacía falta.
  M.despedirSiToca = async function (DF, uid, cfg) {
    var x = await DF.listo(), F = x.F, db = x.db; if (DF.reloj) await DF.reloj();
    var ahora = DF.ahora ? DF.ahora() : Date.now();
    var rm = F.doc(db, 'mascotas', uid), rg = F.doc(db, 'gatitos', uid);
    return F.runTransaction(db, async function (tx) {
      var sm = await tx.get(rm), sg = await tx.get(rg);
      if (!sm.exists()) return null;
      var m = sm.data(), v = M.vidaDe(m, ahora, cfg || {});
      if (v.fase !== 'partio') return null;
      var memorial = Object.assign({}, m.memorial || {}); memorial[m.gatito] = Math.floor(v.edad);
      tx.set(rm, Object.assign({}, m, { gatito: '', acc: 'despedir', comida: 100, higiene: 100, diversion: 100, energia: 100, salud: 100,
        edad: 0, bien: 0, mal: 0, semilla: -1, memorial: memorial, inv: m.inv || [], viste: m.viste || {}, vidas: m.vidas || {}, item: m.item || '',
        t: F.serverTimestamp(), actualizado: F.serverTimestamp() }));
      if (sg.exists() && (sg.data().ids || []).indexOf(m.gatito) >= 0) {
        var ids = sg.data().ids.filter(function (i) { return i !== m.gatito; }), fav = sg.data().favorito;
        tx.update(rg, { ids: ids, favorito: fav === m.gatito || ids.indexOf(fav) < 0 ? (ids[0] || null) : fav, actualizado: F.serverTimestamp() });
      }
      return { gatito: m.gatito, dias: Math.floor(v.edad), flor: M.sembrada(m) };
    });
  };
})();
