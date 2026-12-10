/* =============================================================================
   MISIONES SECUNDARIAS del Bosque esclerófilo (dic 2026)
   -----------------------------------------------------------------------------
   Tres misiones cortas, independientes del caso del tribunal (se pueden jugar
   sin haberlo tomado):

     🌿 Inventario de flora     · Dra. Ana Rojas, botánica (inicio del sendero)
        Seis ejemplares con placa E1…E6: leer sus rasgos e identificar la especie.
     🔥 Patrulla contra incendios · Tomás, brigada comunitaria (mirador)
        Tres riesgos de incendio: elegir qué hacer con cada uno.
     🌱 Semillas para el vivero  · Don Lucho, vivero de la villa
        Recolectar 6 semillas nativas (coquitos, peumo, quillay) y entregarlas.

   Usa las utilidades y los ganchos que expone mision-bosque.js (MUNDO.mision.util,
   .cercanos, .clics, .guardaMirada). Guarda su avance aparte y lo sube a Trabajos
   del panel con la clave «bosque-misiones».
   ============================================================================= */
(function () {
'use strict';
var M = window.MUNDOS && window.MUNDOS.bosque;
if (!M || !window.MUNDO || !MUNDO.mision || !MUNDO.mision.util) return;
var U = MUNDO.mision.util;
var MOVIL = !!(MUNDO.bq && MUNDO.bq.MOVIL);
var CLAVE = 'emf_bosque_misiones_v1';

/* ------------------------------------------------------------ estado */
function nuevo() { return { activas: {}, hechas: {}, especies: {}, intentos: {}, riesgos: {}, semillas: {}, entregadas: 0 }; }
var est = (function () { try { var e = JSON.parse(localStorage.getItem(CLAVE)); if (e && e.hechas) return Object.assign(nuevo(), e); } catch (x) {} return nuevo(); })();
var subidaT = null;
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(est)); } catch (x) {}
  clearTimeout(subidaT);
  if (U.usuarioSitio() && Object.keys(est.activas).length) subidaT = setTimeout(subir, 3000);
  pintarBoton(); refrescarMarcas();
}

/* ------------------------------------------------------------ contenido */
// Especies: rasgos para identificar (sin el nombre) y una curiosidad al acertar.
var ESPECIES = {
  E1: { sp: 'quillay', nombre: 'Quillay', cientifico: 'Quillaja saponaria', x: 18, z: 47,
        rasgos: 'Árbol de copa redondeada. Hojas simples, duras y brillantes, con el borde levemente dentado. Su corteza hace espuma con agua.',
        dato: 'Su corteza tiene saponinas: se usó como jabón y hoy se exporta para vacunas y bebidas.' },
  E2: { sp: 'palma', nombre: 'Palma chilena', cientifico: 'Jubaea chilensis', x: -10, z: 40,
        rasgos: 'Tronco grueso, gris y sin ramas, más ancho al medio. Corona de hojas largas y divididas. Da pequeños frutos tipo coco.',
        dato: 'Es la palmera que crece más al sur del mundo y está clasificada como especie vulnerable.' },
  E3: { sp: 'peumo', nombre: 'Peumo', cientifico: 'Cryptocarya alba', x: -6, z: 15,
        rasgos: 'Árbol de quebradas húmedas. Hojas verde oscuro y aromáticas al estrujarlas. Frutos rojos, pequeños y comestibles.',
        dato: 'Sus frutos rojos («peumos») se comían cocidos; su presencia indica suelo con más humedad.' },
  E4: { sp: 'belloto', nombre: 'Belloto del norte', cientifico: 'Beilschmiedia miersii', x: -50, z: 23,
        rasgos: 'Árbol grande de quebradas, junto al agua. Hojas grandes, coriáceas y opuestas. Frutos ovalados parecidos a una aceituna grande.',
        dato: 'Está declarado Monumento Natural: no se puede cortar. Quedan pocas poblaciones.' },
  E5: { sp: 'litre', nombre: 'Litre', cientifico: 'Lithrea caustica', x: 42, z: 3,
        rasgos: 'Arbusto o árbol de laderas secas y soleadas. Hojas duras y lisas, con nervios marcados. Mejor no tocarlo: a algunas personas les irrita la piel.',
        dato: 'Su resina puede causar dermatitis («alergia al litre») en personas sensibles.' },
  E6: { sp: 'boldo', nombre: 'Boldo', cientifico: 'Peumus boldus', x: -20, z: -22,
        rasgos: 'Arbusto o árbol pequeño. Hojas ásperas al tacto, con pequeñas protuberancias, y un aroma intenso. Se usa en infusiones.',
        dato: 'Su hoja se usa en infusiones digestivas; es una especie endémica de Chile.' }
};
var NOMBRES = ['Quillay', 'Palma chilena', 'Peumo', 'Belloto del norte', 'Litre', 'Boldo', 'Espino', 'Eucalipto'];

var RIESGOS = {
  R1: { t: 'Fogata mal apagada', x: 12, z: -6, tipo: 'fogata',
        texto: 'Alguien dejó una fogata. Ya no hay llamas, pero sale humo y las cenizas están calientes.',
        ops: [{ t: 'Taparla con hojas secas para que no se vea', ok: false, r: 'Las hojas secas son combustible: así se reaviva.' },
              { t: 'Echar agua, revolver y volver a echar hasta que no salga humo ni haya calor', ok: true, r: 'Exacto: una fogata se apaga con agua y tierra hasta que las cenizas estén frías al tacto.' },
              { t: 'Dejarla: sin llamas ya no es peligrosa', ok: false, r: 'Las brasas pueden reavivarse con el viento horas después.' }] },
  R2: { t: 'Basura con botellas', x: 58, z: -10, tipo: 'basura',
        texto: 'Un microbasural junto al pasto seco: bolsas, latas y botellas de vidrio al sol.',
        ops: [{ t: 'Quemar la basura para que desaparezca', ok: false, r: 'Quemar basura es una de las causas de incendios forestales, y está prohibido.' },
              { t: 'Recogerla en bolsas, llevarla al punto limpio y avisar a la municipalidad', ok: true, r: 'Bien: los microbasurales acumulan combustible y atraen a quienes queman basura.' },
              { t: 'Enterrar las botellas ahí mismo', ok: false, r: 'Enterrar basura contamina el suelo; hay que retirarla.' }] },
  R3: { t: 'Quema de ramas en día de viento', x: -26, z: -32, tipo: 'quema',
        texto: 'Un vecino quiere quemar ramas de poda hoy, que hay viento y hace 32 °C.',
        ops: [{ t: 'Ayudarle a encender rápido antes de que suba el viento', ok: false, r: 'Con calor y viento, una chispa basta para un incendio.' },
              { t: 'Explicarle el riesgo y proponer picar las ramas para compost o llevarlas a un punto de acopio', ok: true, r: 'Sí: las quemas agrícolas tienen restricciones, y en verano es mejor no hacerlas.' },
              { t: 'Decirle que lo haga de noche, que hace menos calor', ok: false, r: 'De noche nadie vigila: el riesgo sigue siendo alto.' }] }
};

var SEMILLAS = {
  S1: { t: 'Coquitos de palma', de: 'E2', x: -7, z: 43 }, S2: { t: 'Coquitos de palma', de: 'E2', x: -13, z: 37 },
  S3: { t: 'Frutos de peumo', de: 'E3', x: -3, z: 13 },   S4: { t: 'Frutos de peumo', de: 'E3', x: -9, z: 18 },
  S5: { t: 'Semillas de quillay', de: 'E1', x: 21, z: 45 }, S6: { t: 'Semillas de quillay', de: 'E1', x: 15, z: 50 }
};

var NPCS = {
  ana:   { nombre: 'Dra. Ana Rojas', rol: 'Botánica · inventario de flora', x: 13, z: 58, mision: 'flora',
           ropa: '#e8e2d0', pantalon: '#4a5a40', piel: '#c99a78', pelo: '#3a2418', extra: 'moño' },
  tomas: { nombre: 'Tomás', rol: 'Brigada comunitaria', x: 35, z: -21, mision: 'fuego',
           ropa: '#c94b2a', pantalon: '#3a3f48', piel: '#b98a68', pelo: '#2a1e16', extra: 'casco' },
  lucho: { nombre: 'Don Lucho', rol: 'Vivero comunitario', x: -46, z: -68, mision: 'vivero',
           ropa: '#5f7a44', pantalon: '#4a4234', piel: '#a87a5a', pelo: '#c9c2b6', extra: 'jockey' }
};
var MISIONES = {
  flora:  { ic: '🌿', t: 'Inventario de flora', npc: 'ana', insignia: '🌿 Botánica/o de terreno' },
  fuego:  { ic: '🔥', t: 'Patrulla contra incendios', npc: 'tomas', insignia: '🔥 Brigadista' },
  vivero: { ic: '🌱', t: 'Semillas para el vivero', npc: 'lucho', insignia: '🌱 Viverista' }
};
function n(o) { return Object.keys(o).filter(function (k) { return o[k]; }).length; }
function progreso(m) {
  if (m === 'flora') return n(est.especies) + '/6 especies';
  if (m === 'fuego') return n(est.riesgos) + '/3 riesgos';
  return (n(est.semillas) - est.entregadas + est.entregadas) + '/6 semillas';
}
function listo(m) {
  if (m === 'flora') return n(est.especies) >= 6;
  if (m === 'fuego') return n(est.riesgos) >= 3;
  return n(est.semillas) >= 6;
}

// los árboles .glb no crecen encima de estas piezas
M.claros = (M.claros || []).concat(
  Object.keys(ESPECIES).map(function (k) { return { x: ESPECIES[k].x, z: ESPECIES[k].z, r: 5 }; }),
  Object.keys(RIESGOS).map(function (k) { return { x: RIESGOS[k].x, z: RIESGOS[k].z, r: 4 }; }),
  Object.keys(NPCS).map(function (k) { return { x: NPCS[k].x, z: NPCS[k].z, r: 3.5 }; }),
  [{ x: -42, z: -64, r: 6 }]
);
M.vistas = M.vistas || {};
M.vistas.s_ana = { etiqueta: '🌿 Dra. Ana Rojas (inventario)', pos: '13 1.9 63', pitch: -4, yaw: 0 };
M.vistas.s_tomas = { etiqueta: '🔥 Tomás (brigada)', pos: '35 1.9 -15', pitch: -2, yaw: 0 };
M.vistas.s_lucho = { etiqueta: '🌱 Don Lucho (vivero)', pos: '-42 1.9 -63', pitch: -2, yaw: 40 };

/* ------------------------------------------------------------ diálogos */
function cerrar(t) { return { dice: t || 'Hasta luego' }; }
M.dialogos.ana = { nombre: 'Dra. Ana Rojas · Botánica', inicio: 'inicio', nodos: {
  inicio: { textoF: function () {
      if (est.hechas.flora) return '¡Gracias otra vez! Con tu inventario actualizamos el registro de flora del cerro. Cuando quieras, vuelve a mirar las placas: siempre se aprende algo.';
      if (est.activas.flora && listo('flora')) return '¡Identificaste las seis especies! Eso es trabajo de terreno de verdad. ¿Me entregas tu inventario?';
      if (est.activas.flora) return 'Vas en ' + progreso('flora') + '. Busca las placas E1 a E6: lee los rasgos y decide qué especie es. Si dudas, fíjate en las hojas y en dónde crece.';
      return 'Hola, soy Ana, botánica. Estoy haciendo el inventario de flora de este cerro y me falta ayuda. Marqué <b>seis ejemplares con placas (E1 a E6)</b>. ¿Me ayudas a identificarlos por sus rasgos?';
    },
    opciones: [
      { dice: '🌿 Sí, te ayudo', accion: 'secFloraAcepta', si: function () { return !est.activas.flora; } },
      { dice: '📋 Entregar el inventario', accion: 'secFloraEntrega', si: function () { return est.activas.flora && !est.hechas.flora && listo('flora'); } },
      { dice: '¿Dónde están las placas?', va: 'donde', si: function () { return est.activas.flora && !est.hechas.flora; } },
      cerrar()] },
  donde: { texto: 'Hay una cerca del inicio del sendero y otra en el palmar; una en la umbría y otra junto a la laguna, en la quebrada. Las últimas dos están en la ladera soleada y en el matorral. Busca la 🔍 placa con la cinta verde.', opciones: [{ dice: 'Gracias', va: 'inicio' }] }
} };
M.dialogos.tomas = { nombre: 'Tomás · Brigada comunitaria', inicio: 'inicio', nodos: {
  inicio: { textoF: function () {
      if (est.hechas.fuego) return 'Con gente como tú el cerro está más seguro. Recuerda: casi todos los incendios en Chile los causan personas, por descuido o a propósito.';
      if (est.activas.fuego && listo('fuego')) return '¡Revisaste los tres riesgos! Cuéntame qué hiciste.';
      if (est.activas.fuego) return 'Vas en ' + progreso('fuego') + '. Hay una fogata en la ladera soleada, un basural al este del matorral y un vecino con ramas cerca de la junta de vecinos.';
      return '¡Hola! Soy Tomás, de la brigada. Desde el mirador vimos <b>tres situaciones de riesgo de incendio</b> en el cerro. No alcanzo a ir a todas. ¿Me ayudas a revisarlas?';
    },
    opciones: [
      { dice: '🔥 Sí, voy', accion: 'secFuegoAcepta', si: function () { return !est.activas.fuego; } },
      { dice: '📋 Ya revisé los tres riesgos', accion: 'secFuegoEntrega', si: function () { return est.activas.fuego && !est.hechas.fuego && listo('fuego'); } },
      cerrar()] }
} };
M.dialogos.lucho = { nombre: 'Don Lucho · Vivero comunitario', inicio: 'inicio', nodos: {
  inicio: { textoF: function () {
      if (est.hechas.vivero) return 'Tus semillas ya están en sus bolsitas. En unos años serán árboles… si llueve. Un bosque se planta en una tarde y se cuida durante décadas.';
      if (est.activas.vivero && listo('vivero')) return '¡Trajiste las seis semillas! A ver, déjame ver…';
      if (est.activas.vivero) return 'Llevas ' + progreso('vivero') + '. Los coquitos caen bajo las palmas, los peumos en la umbría y las semillas de quillay junto al quillay marcado. Busca las 🌰.';
      return 'Buenas, mijo/a. Soy Lucho; tengo el vivero de la villa. Queremos reforestar con <b>especies nativas</b>, pero nos faltan semillas: <b>dos coquitos de palma, dos frutos de peumo y dos de quillay</b>. ¿Me las juntas?';
    },
    opciones: [
      { dice: '🌱 Claro, las busco', accion: 'secViveroAcepta', si: function () { return !est.activas.vivero; } },
      { dice: '🌰 Entregar las semillas', accion: 'secViveroEntrega', si: function () { return est.activas.vivero && !est.hechas.vivero && listo('vivero'); } },
      { dice: '¿Por qué semillas de aquí y no compradas?', va: 'porque' },
      cerrar()] },
  porque: { texto: 'Porque las plantas de este mismo cerro ya están adaptadas a su clima y su suelo: aguantan mejor la sequía. Y así no traemos especies de otros lugares que pueden volverse plaga.', opciones: [{ dice: 'Tiene sentido', va: 'inicio' }] }
} };
['ana', 'tomas', 'lucho'].forEach(function (id) { MUNDO.mision.guardaMirada[id] = 1; });

function aceptar(m) { est.activas[m] = Date.now(); guardar(); U.toast(MISIONES[m].ic + ' Misión aceptada: ' + MISIONES[m].t); }
function completar(m, mensaje) {
  est.hechas[m] = Date.now(); guardar(); subir();
  U.toast('🏅 Insignia: ' + MISIONES[m].insignia);
  setTimeout(function () { mostrarInsignia(m, mensaje); }, 400);
}
M.acciones = M.acciones || {};
M.acciones.secFloraAcepta = function () { aceptar('flora'); };
M.acciones.secFuegoAcepta = function () { aceptar('fuego'); };
M.acciones.secViveroAcepta = function () { aceptar('vivero'); };
M.acciones.secFloraEntrega = function () {
  var errores = Object.keys(est.intentos).reduce(function (a, k) { return a + Math.max(0, est.intentos[k] - 1); }, 0);
  completar('flora', errores === 0 ? 'Identificaste las seis especies sin equivocarte. Ana anota tu nombre en el registro.' : 'Identificaste las seis especies (con ' + errores + ' intento' + (errores > 1 ? 's' : '') + ' fallido' + (errores > 1 ? 's' : '') + '). Así se aprende en terreno.');
};
M.acciones.secFuegoEntrega = function () { completar('fuego', 'Revisaste los tres riesgos e hiciste lo correcto con cada uno. Tomás te invita a la brigada del verano.'); };
M.acciones.secViveroEntrega = function () { est.entregadas = 6; completar('vivero', 'Seis semillas nativas para el vivero. Don Lucho te muestra dónde quedarán tus plantas.'); };

/* ------------------------------------------------------------ ventanas */
function abrirEspecie(id) {
  var E = ESPECIES[id], c = U.capa('sec-especie', 'mbq-papel');
  var hecho = est.especies[id];
  var opciones = NOMBRES.slice().sort(function (a, b) { return (a + id).length % 3 - (b + id).length % 3 || a.localeCompare(b); });
  c.querySelector('.mbq-in').innerHTML =
    '<div class="kick">🌿 Inventario de flora · Ejemplar ' + id + '</div><h2>' + (hecho ? U.esc(E.nombre) + ' <i style="font-weight:400;font-size:17px">(' + U.esc(E.cientifico) + ')</i>' : '¿Qué especie es?') + '</h2>' +
    '<p style="margin:12px 0 0;font:16px/1.6 Georgia,serif">' + U.esc(E.rasgos) + '</p>' +
    (hecho ? '<p class="mbq-aviso" style="font-size:14px">✓ Identificado. ' + U.esc(E.dato) + '</p>'
      : (!est.activas.flora ? '<p style="font-size:13.5px;color:#6b6352;margin-top:12px">Para registrarlo, habla primero con la Dra. Ana Rojas, al inicio del sendero.</p>' : '') +
        '<div class="mbq-res" style="margin-top:12px">' + opciones.map(function (o) { return '<button class="mbq-op" data-o="' + U.esc(o) + '">' + U.esc(o) + '</button>'; }).join('') + '</div><p id="sec-fb" class="mbq-duda" style="display:none"></p>');
  c.querySelectorAll('.mbq-op').forEach(function (b) {
    b.onclick = function () {
      if (!est.activas.flora) aceptar('flora');
      est.intentos[id] = (est.intentos[id] || 0) + 1;
      if (b.dataset.o === E.nombre) {
        est.especies[id] = Date.now(); guardar();
        U.toast('🌿 ' + E.nombre + ' identificado (' + progreso('flora') + ')');
        abrirEspecie(id);
      } else {
        guardar();
        b.disabled = true; b.style.opacity = .45;
        var fb = c.querySelector('#sec-fb'); fb.style.display = 'block';
        fb.textContent = 'No es ' + b.dataset.o + '. Vuelve a leer los rasgos: ¿dónde crece y cómo son sus hojas?';
      }
    };
  });
  U.abrirCapa(c);
}
function abrirRiesgo(id) {
  var R = RIESGOS[id], c = U.capa('sec-riesgo', 'mbq-papel');
  var hecho = est.riesgos[id];
  c.querySelector('.mbq-in').innerHTML =
    '<div class="kick">🔥 Patrulla contra incendios · Riesgo ' + id.slice(1) + ' de 3</div><h2>' + U.esc(R.t) + '</h2>' +
    '<p style="margin:12px 0 0;font:16px/1.6 Georgia,serif">' + U.esc(R.texto) + '</p>' +
    (hecho ? '<p class="mbq-aviso" style="font-size:14px">✓ Resuelto. ' + U.esc(R.ops.filter(function (o) { return o.ok; })[0].r) + '</p>'
      : '<p style="font-size:13.5px;color:#6b6352;margin:12px 0 8px">¿Qué haces?</p><div class="mbq-res">' +
        R.ops.map(function (o, i) { return '<button class="mbq-op" data-i="' + i + '">' + U.esc(o.t) + '</button>'; }).join('') + '</div><p id="sec-fb" class="mbq-duda" style="display:none"></p>');
  c.querySelectorAll('.mbq-op').forEach(function (b) {
    b.onclick = function () {
      var o = R.ops[+b.dataset.i];
      if (!est.activas.fuego) aceptar('fuego');
      if (o.ok) { est.riesgos[id] = Date.now(); guardar(); U.toast('🔥 Riesgo resuelto (' + progreso('fuego') + ')'); abrirRiesgo(id); }
      else { b.disabled = true; b.style.opacity = .45; var fb = c.querySelector('#sec-fb'); fb.style.display = 'block'; fb.textContent = '✗ ' + o.r + ' Elige otra opción.'; }
    };
  });
  U.abrirCapa(c);
}
function recoger(id) {
  if (est.semillas[id]) return;
  if (!est.activas.vivero) { U.toast('🌰 Don Lucho, en el vivero de la villa, necesita semillas como esta'); return; }
  est.semillas[id] = Date.now(); guardar();
  if (semillaObj[id]) semillaObj[id].visible = false;
  U.toast('🌰 ' + SEMILLAS[id].t + ' (' + progreso('vivero') + ')');
}
function mostrarInsignia(m, mensaje) {
  var c = U.capa('sec-insignia', 'mbq-papel');
  c.querySelector('.mbq-in').innerHTML = '<div class="kick">Misión cumplida</div><h2>' + MISIONES[m].ic + ' ' + U.esc(MISIONES[m].t) + '</h2>' +
    '<div class="mbq-medalla"><span class="m">🏅</span><span><b>' + U.esc(MISIONES[m].insignia) + '</b>' + U.esc(mensaje) + '</span></div>' +
    '<p style="font-size:13.5px;color:#6b6352">Insignias: ' + n(est.hechas) + ' de 3.' + (U.usuarioSitio() ? ' Quedó registrado en tu cuenta.' : ' Entra con tu cuenta para que le llegue al profe.') + '</p>';
  U.abrirCapa(c);
}
function abrirLista() {
  var c = U.capa('sec-lista', 'mbq-papel');
  var h = '<div class="kick">Bosque esclerófilo</div><h2>🏅 Misiones del bosque</h2><p style="font-size:13.5px;color:#6b6352;margin:6px 0 8px">Misiones cortas que puedes hacer en cualquier momento, aparte del caso del tribunal. Insignias: <b>' + n(est.hechas) + '/3</b>.</p>';
  Object.keys(MISIONES).forEach(function (m) {
    var Mi = MISIONES[m], N = NPCS[Mi.npc];
    var estado = est.hechas[m] ? '✓ Cumplida · ' + Mi.insignia : est.activas[m] ? (listo(m) ? '¡Lista! Vuelve donde ' + N.nombre : 'En curso · ' + progreso(m)) : 'Habla con ' + N.nombre;
    h += '<div class="mbq-arg" style="--c:' + (est.hechas[m] ? '#2f6b45' : '#c9a24a') + '"><small>' + U.esc(N.nombre) + ' · ' + U.esc(N.rol) + '</small><b>' + Mi.ic + ' ' + U.esc(Mi.t) + '</b><p>' + U.esc(estado) + '</p>' +
      (est.hechas[m] ? '' : '<div class="mbq-fila" style="margin-top:8px"><button data-ir="' + Mi.npc + '">📍 Llévame donde ' + U.esc(N.nombre.split(' ').slice(-1)[0]) + '</button></div>') + '</div>';
  });
  c.querySelector('.mbq-in').innerHTML = h;
  c.querySelectorAll('[data-ir]').forEach(function (b) { b.onclick = function () { U.cerrarCapa(c); irA(NPCS[b.dataset.ir].x, NPCS[b.dataset.ir].z); }; });
  U.abrirCapa(c);
}
function irA(x, z) {
  var j = MUNDO.jugador; if (!j) return;
  var px = x, pz = z + 4;
  j.setAttribute('position', px + ' ' + (U.y0(px, pz) + 1.7) + ' ' + pz);
  var lc = document.getElementById('camara').components['look-controls'];
  if (lc) { lc.pitchObject.rotation.x = -0.05; lc.yawObject.rotation.y = 0; }
  if (MUNDO.sonido) try { MUNDO.sonido('teleport'); } catch (e) {}
}

/* ------------------------------------------------------------ botón «Misiones» */
var boton = null;
function crearBoton() {
  var css = document.createElement('style');
  css.textContent = '#sec-btn{position:fixed;z-index:12;right:10px;bottom:calc(16px + env(safe-area-inset-bottom,0));background:rgba(14,24,22,.82);color:#f2ece0;' +
    'border:1px solid rgba(143,185,106,.6);border-radius:999px;padding:9px 15px;font:700 13px "Avenir Next","Segoe UI",system-ui,sans-serif;cursor:pointer;' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);box-shadow:0 8px 22px rgba(0,0,0,.35)}' +
    '#sec-btn b{color:#8fb96a}';
  document.head.appendChild(css);
  boton = document.createElement('button'); boton.id = 'sec-btn';
  boton.onclick = abrirLista;
  document.body.appendChild(boton);
  pintarBoton();
}
function pintarBoton() { if (boton) boton.innerHTML = '🏅 Misiones <b>' + n(est.hechas) + '/3</b>'; }

/* ------------------------------------------------------------ escena 3D */
var semillaObj = {}, marcas = {};
function arbol(g, sp) {
  var m = U.malla, T = U.T;
  var cfg = {
    quillay: { tronco: 4, r: 0.28, copa: [[0, 5.2, 0, 2.6], [1.4, 4.6, 0.6, 1.8], [-1.3, 4.8, -0.4, 1.9]], color: '#7d8f4a' },
    peumo:   { tronco: 3.6, r: 0.3, copa: [[0, 4.8, 0, 2.4], [1.2, 4.2, 0.9, 1.8], [-1.1, 4.4, -0.8, 1.9], [0.2, 5.8, 0.3, 1.6]], color: '#2f5a32' },
    belloto: { tronco: 5, r: 0.45, copa: [[0, 6.4, 0, 3.2], [1.9, 5.6, 0.8, 2.3], [-1.8, 5.8, -0.6, 2.4], [0.4, 7.6, -0.3, 2]], color: '#3d6a3a' },
    litre:   { tronco: 2, r: 0.18, copa: [[0, 2.6, 0, 1.6], [0.9, 2.3, 0.4, 1.1], [-0.8, 2.4, -0.3, 1.2]], color: '#6f7d3c' },
    boldo:   { tronco: 2.4, r: 0.2, copa: [[0, 3.1, 0, 1.7], [0.8, 2.8, 0.5, 1.2], [-0.7, 3, -0.4, 1.3]], color: '#5a7a3e' }
  }[sp];
  if (sp === 'palma') {
    g.add(m(new THREE.CylinderGeometry(0.5, 0.55, 7, 10), T('corteza', '#cfcac0'), 0, 3.5, 0));
    g.add(m(new THREE.CylinderGeometry(0.46, 0.5, 3, 10), T('corteza', '#bdb8ae'), 0, 8.4, 0));
    for (var h = 0; h < 18; h++) {
      var a = h / 18 * 6.2832, hoja = m(new THREE.ConeGeometry(0.38, 4.2, 3), h % 3 ? '#5f7a44' : '#7b8f52', Math.sin(a) * 1.6, 10.1, Math.cos(a) * 1.6);
      hoja.rotation.set(1.6, a, 0, 'YXZ'); g.add(hoja);
    }
    return;
  }
  g.add(m(new THREE.CylinderGeometry(cfg.r * 0.8, cfg.r, cfg.tronco, 8), T('corteza'), 0, cfg.tronco / 2, 0));
  cfg.copa.forEach(function (q, i) { g.add(m(new THREE.IcosahedronGeometry(q[3], 0), i % 2 ? cfg.color : new THREE.Color(cfg.color).offsetHSL(0, 0, 0.05).getStyle(), q[0], q[1], q[2])); });
  if (sp === 'peumo') [[0.9, 4, 1.9], [-1.6, 4.1, 0.4], [0.3, 3.6, -1.7]].forEach(function (f) { g.add(m(new THREE.SphereGeometry(0.12, 5, 4), '#b8322a', f[0], f[1], f[2])); });
}
function placa(id) {
  return U.plano(U.texCanvas(function (c, W, H) {
    c.fillStyle = '#f4efe2'; c.fillRect(0, 0, W, H); c.fillStyle = '#2f6b45'; c.fillRect(0, 0, W, 34);
    c.fillStyle = '#fff'; c.font = '800 24px system-ui'; c.textAlign = 'center'; c.fillText('INVENTARIO DE FLORA', W / 2, 25);
    c.fillStyle = '#1b1b1b'; c.font = '900 120px system-ui'; c.fillText(id, W / 2, 160);
    c.font = '600 26px system-ui'; c.fillStyle = '#2f6b45'; c.fillText('¿Qué especie es? 🔍', W / 2, 210);
  }, 360, 236), 0.62, 0.41);
}
// Junta todas las piezas estáticas en un solo grupo (pocas llamadas de dibujo)
var fijo = null;
function aFijo(g, raiz) {
  g.children.slice().forEach(function (c) {
    c.position.add(g.position);
    if (c.userData.fundir) fijo.add(c); else raiz.object3D.add(c);
  });
}
function construir() {
  var raiz = U.raiz(); if (!raiz || !raiz.object3D) return setTimeout(construir, 400);
  fijo = new THREE.Group();
  // ejemplares del inventario
  Object.keys(ESPECIES).forEach(function (id) {
    var E = ESPECIES[id], y = U.y0(E.x, E.z), g = new THREE.Group();
    g.position.set(E.x, y, E.z);
    arbol(g, E.sp);
    // estaca con cinta verde y placa, a 1,8 m del tronco, hacia +z
    g.add(U.malla(new THREE.BoxGeometry(0.08, 1.2, 0.08), U.T('rustica'), 0, 0.6, 2.2));
    g.add(U.malla(new THREE.BoxGeometry(0.5, 0.06, 0.03), '#3fae5a', 0, 1.05, 2.25));
    var p = placa(id); p.position.set(0, 1.42, 2.26); g.add(p);
    aFijo(g, raiz);
    MUNDO.chocaCilindro(E.x, E.z, E.sp === 'belloto' ? 0.5 : 0.35, y, y + 4);
    var e = U.entidad('punto', { mision: 'sec-especie', sec: id });
    U.conObj(e, function () {
      var caja = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
      caja.position.set(E.x, y + 1, E.z + 2.2); e.setObject3D('mesh', caja);
    });
    var mk = U.marcaSprite('🔍'); mk.position.set(E.x, y + 2.3, E.z + 2.2); mk.userData.base = mk.position.y; mk.visible = false;
    raiz.object3D.add(mk); marcas[id] = mk;
  });
  // riesgos de incendio
  Object.keys(RIESGOS).forEach(function (id) {
    var R = RIESGOS[id], y = U.y0(R.x, R.z), g = new THREE.Group(), m = U.malla;
    g.position.set(R.x, y, R.z);
    if (R.tipo === 'fogata') {
      for (var i = 0; i < 9; i++) { var a = i / 9 * 6.28; g.add(m(new THREE.DodecahedronGeometry(0.22, 0), U.T('piedra'), Math.cos(a) * 0.7, 0.12, Math.sin(a) * 0.7)); }
      g.add(m(new THREE.CylinderGeometry(0.55, 0.6, 0.08, 10), '#2a2420', 0, 0.04, 0));
      [[0.1, 0.15, 0], [-0.2, 0.14, 0.15], [0.15, 0.13, -0.2]].forEach(function (b) { g.add(m(new THREE.SphereGeometry(0.1, 5, 4), '#ff6a1a', b[0], b[1], b[2])); });
      var t1 = m(new THREE.CylinderGeometry(0.08, 0.09, 0.9, 6), U.T('corteza'), 0, 0.12, 0); t1.rotation.z = 1.4; g.add(t1);
    }
    if (R.tipo === 'basura') {
      g.add(m(new THREE.SphereGeometry(0.45, 7, 5), '#2a2a2a', 0, 0.3, 0)); g.add(m(new THREE.SphereGeometry(0.35, 7, 5), '#3a5a8a', 0.7, 0.25, 0.3));
      for (var k = 0; k < 6; k++) { var bo = m(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 6), k % 2 ? '#5aa05a' : '#8a6a2a', -0.6 + k * 0.25, 0.07, 0.5 - (k % 3) * 0.3); bo.rotation.z = 1.57; g.add(bo); }
      [[-0.5, -0.5], [0.4, -0.6], [1, -0.1]].forEach(function (l) { g.add(m(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 6), '#c0c4c8', l[0], 0.06, l[1])); });
      g.add(m(new THREE.CylinderGeometry(1.6, 1.6, 0.03, 12), '#b8a060', 0, 0.015, 0));   // pasto seco
    }
    if (R.tipo === 'quema') {
      for (var r = 0; r < 14; r++) { var ra = m(new THREE.CylinderGeometry(0.04, 0.06, 1.6, 5), U.T('corteza'), Math.sin(r * 2.1) * 0.5, 0.2 + (r % 4) * 0.12, Math.cos(r * 1.3) * 0.5); ra.rotation.set(1.3 + (r % 3) * 0.2, r, 0, 'YXZ'); g.add(ra); }
      g.add(m(new THREE.SphereGeometry(0.5, 6, 5), '#6f8a4a', 0.9, 0.35, -0.4));
      g.add(m(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 8), '#c94b3a', -1.1, 0.22, 0.4));   // bidón
    }
    aFijo(g, raiz);
    var e = U.entidad('punto', { mision: 'sec-riesgo', sec: id });
    U.conObj(e, function () {
      var caja = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
      caja.position.set(R.x, y + 0.7, R.z); e.setObject3D('mesh', caja);
    });
    var mk = U.marcaSprite('!'); mk.position.set(R.x, y + 2.2, R.z); mk.userData.base = mk.position.y; mk.visible = false;
    raiz.object3D.add(mk); marcas[id] = mk;
  });
  // semillas (una malla chica cada una: se oculta al recogerla)
  Object.keys(SEMILLAS).forEach(function (id) {
    var S = SEMILLAS[id], y = U.y0(S.x, S.z), g = new THREE.Group(), sp = ESPECIES[S.de].sp;
    g.position.set(S.x, y, S.z);
    var col = sp === 'palma' ? '#c9a24a' : sp === 'peumo' ? '#b8322a' : '#8a6a3a';
    for (var i = 0; i < 5; i++) g.add(U.malla(new THREE.SphereGeometry(sp === 'palma' ? 0.1 : 0.06, 6, 5), col, Math.sin(i * 2.4) * 0.22, 0.07, Math.cos(i * 2.4) * 0.22));
    g.add(U.malla(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 9), '#7a6a44', 0, 0.01, 0));
    U.fundirGrupo(g); raiz.object3D.add(g); semillaObj[id] = g;
    g.visible = !!est.activas.vivero && !est.semillas[id];   // aparecen al aceptar la misión
    var e = U.entidad('punto', { mision: 'sec-semilla', sec: id });
    U.conObj(e, function () {
      var caja = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 1), new THREE.MeshBasicMaterial({ visible: false }));
      caja.position.set(S.x, y + 0.3, S.z); e.setObject3D('mesh', caja);
    });
    var mk = U.marcaSprite('🌰'); mk.position.set(S.x, y + 1.3, S.z); mk.scale.set(0.5, 0.5, 1); mk.userData.base = mk.position.y; mk.visible = false;
    raiz.object3D.add(mk); marcas[id] = mk;
  });
  // vivero de don Lucho: mesón con bolsitas y malla de sombra
  var vx = -42, vz = -64, vy = U.y0(vx, vz), v = new THREE.Group(); v.position.set(vx, vy, vz);
  [[-2, -1], [2, -1], [-2, 1], [2, 1]].forEach(function (q) { v.add(U.malla(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), U.T('corteza'), q[0], 1.2, q[1])); });
  v.add(U.malla(new THREE.BoxGeometry(4.3, 0.04, 2.3), '#2f5a32', 0, 2.42, 0));          // malla raschel
  v.add(U.malla(new THREE.BoxGeometry(3.4, 0.08, 1), U.T('pino'), 0, 0.8, 0));            // mesón
  [[-1.5, -0.4], [1.5, -0.4], [-1.5, 0.4], [1.5, 0.4]].forEach(function (q) { v.add(U.malla(new THREE.BoxGeometry(0.06, 0.8, 0.06), U.T('nogal'), q[0], 0.4, q[1])); });
  for (var b = 0; b < 12; b++) {
    var bx = -1.4 + (b % 6) * 0.55, bz = -0.25 + Math.floor(b / 6) * 0.5;
    v.add(U.malla(new THREE.CylinderGeometry(0.11, 0.1, 0.2, 7), '#1e1e1e', bx, 0.94, bz));
    v.add(U.malla(new THREE.ConeGeometry(0.1, 0.22 + (b % 3) * 0.08, 5), '#5f8a44', bx, 1.15 + (b % 3) * 0.04, bz));
  }
  aFijo(v, raiz);
  U.fundirGrupo(fijo); raiz.object3D.add(fijo);
  MUNDO.chocaCaja(vx, vz, 3.6, 1.2, vy, vy + 1);
  var rv = U.rotuloSprite('Vivero comunitario', 'Plantas nativas de la quebrada', '#8fb96a'); rv.position.set(vx, vy + 3.2, vz); raiz.object3D.add(rv);
  // personajes
  Object.keys(NPCS).forEach(function (id) {
    var N = NPCS[id], y = U.y0(N.x, N.z);
    var e = U.entidad('punto', { dialogo: id });
    e.setAttribute('position', N.x + ' ' + y + ' ' + N.z);
    e.setAttribute('mirar-camara', '');
    U.conObj(e, function () {
      e.setObject3D('mesh', U.persona(N));
      var caja = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2, 8), new THREE.MeshBasicMaterial({ visible: false }));
      caja.position.y = 1; e.setObject3D('caja', caja);
      var r = U.rotuloSprite(N.nombre, N.rol, '#8fb96a'); r.position.set(0, 2.3, 0); r.scale.set(1.75, 0.38, 1); e.setObject3D('rotulo', r);
    });
    var mk = U.marcaSprite('!'); mk.position.set(N.x, y + 2.95, N.z); mk.userData.base = mk.position.y; mk.visible = false;
    raiz.object3D.add(mk); marcas[id] = mk;
  });
  crearBoton();
  refrescarMarcas();
  setInterval(animar, MOVIL ? 220 : 140);
}
// «!» sobre quien tiene una misión para ti, «?» cuando puedes entregarla
var marcaTipo = {};
function refrescarMarcas() {
  var raiz = U.raiz(); if (!raiz) return;
  Object.keys(NPCS).forEach(function (id) {
    var m = NPCS[id].mision, tipo = est.hechas[m] ? null : !est.activas[m] ? '!' : listo(m) ? '?' : null;
    if (marcaTipo[id] === tipo || !marcas[id]) return;
    marcaTipo[id] = tipo;
    var viejo = marcas[id], nuevo2 = tipo ? U.marcaSprite(tipo) : null;
    if (nuevo2) { nuevo2.position.copy(viejo.position); nuevo2.userData.base = viejo.userData.base; raiz.object3D.add(nuevo2); }
    raiz.object3D.remove(viejo);
    marcas[id] = nuevo2 || viejo; if (!nuevo2) viejo.visible = false; else nuevo2.visible = true;
  });
  Object.keys(SEMILLAS).forEach(function (id) { if (semillaObj[id]) semillaObj[id].visible = !!est.activas.vivero && !est.semillas[id]; });
}
function animar() {
  var j = MUNDO.jugador; if (!j) return;
  var p = j.object3D.position, t = performance.now() / 1000;
  function ver(id, cond, x, z, lejos) {
    var mk = marcas[id]; if (!mk) return;
    mk.visible = cond && Math.hypot(p.x - x, p.z - z) < lejos;
    if (mk.visible) mk.position.y = mk.userData.base + Math.sin(t * 2.2 + id.charCodeAt(1)) * 0.08;
  }
  Object.keys(ESPECIES).forEach(function (id) { ver(id, est.activas.flora && !est.especies[id], ESPECIES[id].x, ESPECIES[id].z, 40); });
  Object.keys(RIESGOS).forEach(function (id) { ver(id, est.activas.fuego && !est.riesgos[id], RIESGOS[id].x, RIESGOS[id].z, 60); });
  Object.keys(SEMILLAS).forEach(function (id) { ver(id, est.activas.vivero && !est.semillas[id], SEMILLAS[id].x, SEMILLAS[id].z, 20); });
  Object.keys(NPCS).forEach(function (id) { var mk = marcas[id]; if (mk && marcaTipo[id]) { mk.visible = true; mk.position.y = mk.userData.base + Math.sin(t * 2) * 0.08; } });
}

/* ------------------------------------------------------------ ganchos: «Hablar», clics, mirada */
MUNDO.mision.cercanos.push(function () {
  var c = [];
  Object.keys(NPCS).forEach(function (id) {
    c.push({ id: id, x: NPCS[id].x, z: NPCS[id].z, txt: '💬 Hablar con ' + NPCS[id].nombre.replace('Dra. ', ''), accion: function () { MUNDO.hablar(id); } });
  });
  Object.keys(ESPECIES).forEach(function (id) {
    if (est.especies[id]) return;
    c.push({ id: id, x: ESPECIES[id].x, z: ESPECIES[id].z + 2.2, txt: '🔍 Ejemplar ' + id, accion: function () { abrirEspecie(id); } });
  });
  if (est.activas.fuego) Object.keys(RIESGOS).forEach(function (id) {
    c.push({ id: id, x: RIESGOS[id].x, z: RIESGOS[id].z, txt: '🔥 Revisar: ' + RIESGOS[id].t, accion: function () { abrirRiesgo(id); } });
  });
  if (est.activas.vivero) Object.keys(SEMILLAS).forEach(function (id) {
    if (est.semillas[id]) return;
    c.push({ id: id, x: SEMILLAS[id].x, z: SEMILLAS[id].z, txt: '🌰 Recoger ' + SEMILLAS[id].t.toLowerCase(), accion: function () { recoger(id); } });
  });
  return c;
});
MUNDO.mision.clics['sec-especie'] = function (e) { abrirEspecie(e.dataset.sec); };
MUNDO.mision.clics['sec-riesgo'] = function (e) { if (est.activas.fuego) abrirRiesgo(e.dataset.sec); else U.toast('🔥 Habla con Tomás, en el mirador'); };
MUNDO.mision.clics['sec-semilla'] = function (e) { recoger(e.dataset.sec); };

/* ------------------------------------------------------------ panel del profe (Trabajos) */
function subir() {
  if (!U.usuarioSitio() || !window.DF || !DF.guardarProgreso) return;
  var d = [
    { k: 'Insignias', v: n(est.hechas) + '/3' + (n(est.hechas) ? '\n' + Object.keys(est.hechas).map(function (m) { return '• ' + MISIONES[m].insignia; }).join('\n') : '') },
    { k: 'Inventario de flora', v: progreso('flora') + (n(est.especies) ? '\n' + Object.keys(est.especies).map(function (k) { return '• ' + k + ' ' + ESPECIES[k].nombre + ' (' + (est.intentos[k] || 1) + ' intento' + ((est.intentos[k] || 1) > 1 ? 's' : '') + ')'; }).join('\n') : '') },
    { k: 'Patrulla contra incendios', v: progreso('fuego') },
    { k: 'Semillas para el vivero', v: progreso('vivero') + (est.hechas.vivero ? ' · entregadas' : '') }
  ];
  DF.guardarProgreso('bosque-misiones', { titulo: 'Misiones del bosque (inventario, incendios, vivero)', avance: n(est.hechas) + ' de 3 insignias', detalle: d }).catch(function () {});
}

/* ------------------------------------------------------------ arranque */
(function esperar() {
  if (MUNDO.jugador && U.raiz() && U.raiz().hasLoaded && document.getElementById('mbq-hud')) construir();
  else setTimeout(esperar, 400);
})();
MUNDO.secundarias = { estado: function () { return est; }, lista: abrirLista, especie: abrirEspecie, riesgo: abrirRiesgo, recoger: recoger, ir: irA };
})();
