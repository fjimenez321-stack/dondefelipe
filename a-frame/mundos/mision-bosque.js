/* =============================================================================
   MISIÓN · «El caso del bosque» (Bosque esclerófilo)
   -----------------------------------------------------------------------------
   Juego de rol argumentativo para Biología / Ciudadanía:
     1. Pizarrón de noticias del sendero: la inmobiliaria quiere lotear el bosque.
     2. Los dirigentes de la comunidad (Rosa y Aurelio) dan sus argumentos.
     3. La inmobiliaria (Matías y Daniela) da los suyos.
     4. La ministra del Tribunal Ambiental explica las reglas.
     5. El estudiante redacta la SENTENCIA (vistos, considerandos, resuelve)
        y una reflexión personal. Se envía con Registro (cuenta o planilla).

   Se carga desde bosque.js (extras) ANTES de MUNDO.iniciar: suma diálogos,
   vistas y acciones al mundo, y cuando el terreno existe coloca personajes,
   pizarrón y escenografía. No depende del modo legado: dibuja con THREE.

   Todo es ficticio (personas, empresa, causa); las leyes citadas son reales.
   ============================================================================= */
(function () {
'use strict';

var M = window.MUNDOS && window.MUNDOS.bosque;
if (!M || !window.MUNDO) return;

var CLAVE = 'emf_mision_bosque_v1';
var CAUSA = 'Comité APR Quebrada Alta con Inmobiliaria Altos del Quillay S.A.';
var ROL = 'R-127-2026';

/* ------------------------------------------------------------ estado */
function estadoNuevo() {
  return { aceptada: false, args: {}, contras: {}, hablados: {}, tribunal: false,
           conf: {}, replicas: {}, secretos: {}, pruebas: {}, pistas: {}, presiones: {},
           sentencia: null, puntos: 0, inicio: Date.now() };
}
var est = (function () {
  try {
    var e = JSON.parse(localStorage.getItem(CLAVE));
    if (e && e.args) {   // partidas guardadas antes de los diálogos con confianza: completar campos
      ['conf', 'replicas', 'secretos', 'pruebas', 'pistas', 'presiones'].forEach(function (k) { e[k] = e[k] || {}; });
      return e;
    }
  } catch (er) {}
  return estadoNuevo();
})();
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(est)); } catch (e) {}
  programarSubida();
}

/* ---- Expediente → panel del profe (pestaña Trabajos, clave «mision-bosque»)
   Con sesión iniciada se sube solo (unos segundos después de cada avance) y
   también con el botón «Enviar expediente al profe».                         */
var CLAVE_TRABAJO = 'mision-bosque';
var nube = { estado: '', hora: 0 }, subidaT = null;
function usuarioSitio() { try { return window.DF && DF.usuario ? DF.usuario() : null; } catch (e) { return null; } }
function programarSubida() {
  clearTimeout(subidaT);
  if (!usuarioSitio() || !est.aceptada) return;
  subidaT = setTimeout(function () { subirTrabajo(); }, 3000);
}
function datosTrabajo() {
  var lst = function (lado) {
    return Object.keys(ARGS).filter(function (k) { return ARGS[k].lado === lado && est.args[k]; })
      .map(function (k) { return '• ' + ARGS[k].t + ' (' + ARGS[k].quien + ')'; }).join('\n') || '—';
  };
  var P = paso(), idx = { pizarron: 0, comunidad: 1, inmobiliaria: 2, tribunal: 3, sentencia: 4, fin: 5 }[P];
  var nombres = ['Leyendo el pizarrón', 'Escuchando a los dirigentes', 'Escuchando a la inmobiliaria', 'Camino a la audiencia', 'Redactando la sentencia', 'Sentencia dictada'];
  var d = [
    { k: 'Puntos de juicio', v: String(Math.min(100, est.puntos || 0)) + ' / 100' },
    { k: 'Personas escuchadas', v: ['rosa', 'aurelio', 'matias', 'daniela'].filter(function (x) { return est.hablados[x]; }).map(function (x) { return NPC[x].nombre; }).join(', ') || '—' },
    // claves fijas (sin contadores): así el CSV del panel junta a todo el curso en las mismas columnas
    { k: 'Argumentos de la comunidad', v: cuenta('c') + '/' + N_C + '\n' + lst('c') },
    { k: 'Argumentos de la inmobiliaria', v: cuenta('i') + '/' + N_I + '\n' + lst('i') },
    { k: 'Preguntas incisivas', v: Object.keys(est.contras).length + '/4\n' + (Object.keys(est.contras).map(function (k) { return '• ' + CONTRAS[k].t; }).join('\n') || '—') },
    { k: 'Réplicas (confrontó a una parte con la otra)', v: Object.keys(est.replicas).length + '/4' },
    { k: 'Pruebas encontradas', v: Object.keys(est.pruebas).length + '/' + N_PRUEBAS + '\n' + (Object.keys(est.pruebas).map(function (k) { return '• ' + PRUEBAS[k].t; }).join('\n') || '—') },
    { k: 'Confianza lograda', v: Object.keys(ES_NPC).map(function (id) { return NPC[id].nombre.split(' ')[0] + ' ' + conf(id) + (est.secretos['s_' + id] ? ' (le contó algo en confianza)' : ''); }).join(' · ') },
    { k: 'Probidad', v: 'Inmobiliaria: ' + textoPresion('inmo') + '\nComunidad: ' + textoPresion('comu') + (impugnable() ? '\n⚠️ Sentencia impugnable' : '') }
  ];
  var s = est.sentencia || est.borrador, borr = est.sentencia ? '' : ' (borrador)';
  if (s) {
    var pond = Object.keys(s.pond || {}).filter(function (k) { return s.pond[k] && ARGS[k]; })
      .map(function (k) { return (s.pond[k] === 'a' ? 'ACOGE: ' : 'DESESTIMA: ') + ARGS[k].t + ' (' + (ARGS[k].lado === 'c' ? 'comunidad' : 'inmobiliaria') + ')'; });
    if (s.resol) d.push({ k: 'Resolución' + borr, v: RESOL[s.resol].t });
    if (pond.length) d.push({ k: 'Considerandos' + borr, v: pond.join('\n') });
    if (s.fundamentos) d.push({ k: 'Fundamentos' + borr, v: s.fundamentos });
    if (s.resol === 'condiciones' && s.condiciones) d.push({ k: 'Condiciones' + borr, v: s.condiciones });
    if (s.reflexion) d.push({ k: 'Reflexión personal' + borr, v: s.reflexion });
  }
  return { titulo: 'Misión 3D · El caso del bosque (causa ' + ROL + ')', avance: (idx >= 5 ? '5' : idx) + ' de 5 · ' + nombres[idx], detalle: d };
}
function subirTrabajo() {
  clearTimeout(subidaT);
  if (!usuarioSitio()) { nube.estado = 'sin-cuenta'; pintarNube(); return Promise.resolve(false); }
  nube.estado = 'subiendo'; pintarNube();
  return DF.guardarProgreso(CLAVE_TRABAJO, datosTrabajo())
    .then(function () { nube.estado = 'ok'; nube.hora = Date.now(); pintarNube(); return true; })
    .catch(function (e) { nube.estado = 'error'; nube.error = (e && e.message) || ''; pintarNube(); return false; });
}
function textoNube() {
  if (!usuarioSitio()) return '🔒 Entra con tu cuenta para que tu expediente llegue al profe (sección Trabajos).';
  if (nube.estado === 'subiendo') return '⏳ Enviando expediente…';
  if (nube.estado === 'ok') return '✓ Expediente enviado al profe · ' + new Date(nube.hora).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }) + ' · se actualiza solo a medida que avanzas';
  if (nube.estado === 'error') return '⚠️ No se pudo enviar (' + nube.error.slice(0, 80) + '). Revisa tu conexión y vuelve a intentar.';
  return 'Tu expediente se envía solo al profe a medida que avanzas.';
}
function pintarNube() { var n = document.getElementById('mbq-nube'); if (n) n.textContent = textoNube(); }

/* ------------------------------------------------------------ argumentos */
var ARGS = {
  // ---- comunidad
  d_agua:       { lado: 'c', quien: 'Rosa Lagos',       t: 'El bosque es la fuente del agua',
                  x: 'El bosque y su suelo funcionan como esponja: infiltran la lluvia y la sueltan de a poco a la quebrada, de donde el APR saca agua para 300 familias. Talar y pavimentar arriba reduce la recarga.' },
  d_fuego:      { lado: 'c', quien: 'Rosa Lagos',       t: 'Más casas en el borde del bosque, más riesgo de incendio',
                  x: 'En la interfaz urbano-forestal hay más fuentes de ignición y más personas expuestas, como mostró el megaincendio de febrero de 2024 en Viña del Mar, Quilpué y Villa Alemana.' },
  d_consulta:   { lado: 'c', quien: 'Rosa Lagos',       t: 'No hubo participación ciudadana',
                  x: 'La comunidad se enteró por las estacas. Pide que el proyecto se evalúe ambientalmente y que pueda hacer observaciones antes de que se decida.' },
  d_alternativa:{ lado: 'c', quien: 'Rosa Lagos',       t: 'Hay terrenos ya intervenidos',
                  x: 'No se oponen a la vivienda: proponen construir en terrenos ya intervenidos cerca de la carretera. El agua del cerro no se puede trasladar; las casas sí.' },
  d_especies:   { lado: 'c', quien: 'Aurelio Contreras', t: 'Especies protegidas',
                  x: 'En la quebrada hay belloto del norte, declarado Monumento Natural, y en el palmar crece la palma chilena, especie vulnerable que tarda más de 60 años en dar frutos. Calles y casas quedarían pegadas a ellas.' },
  d_comunidad:  { lado: 'c', quien: 'Aurelio Contreras', t: 'El bosque es un bien común',
                  x: 'Senderos, fiesta del coquito, refugio de la brigada: el bosque es el espacio común de la comunidad. Un condominio cerrado lo privatiza y sus rejas cortan senderos y corredores de fauna.' },
  d_compensar:  { lado: 'c', quien: 'Aurelio Contreras', t: 'Plantar árboles no reemplaza un bosque',
                  x: 'Un bosque es suelo, hongos, sombra, humedad y fauna, no una suma de árboles. Con la megasequía, muchos árboles plantados en ladera seca mueren el primer verano.' },
  // ---- inmobiliaria
  i_vivienda:   { lado: 'i', quien: 'Matías Ferrer',     t: 'Hace falta vivienda',
                  x: 'La Región de Valparaíso es la que tiene más familias en campamentos del país. El proyecto ofrece 420 casas, parte de ellas para comprar con subsidio habitacional.' },
  i_legal:      { lado: 'i', quien: 'Matías Ferrer',     t: 'Es legal y es su propiedad',
                  x: 'El terreno es privado, el plan regulador permite uso habitacional y la Constitución protege el derecho de propiedad. Tramitarán el plan de manejo ante CONAF y la evaluación ambiental que corresponda.' },
  i_empleo:     { lado: 'i', quien: 'Matías Ferrer',     t: 'Empleo y desarrollo para la comuna',
                  x: 'La obra daría trabajo a unas 600 personas por tres años y atraería comercio, transporte y servicios; las nuevas viviendas aumentan los ingresos municipales.' },
  i_suelo:      { lado: 'i', quien: 'Matías Ferrer',     t: 'El suelo plano es escaso y caro',
                  x: 'El suelo urbano plano está ocupado o es carísimo; allí una casa no alcanza para una familia con subsidio. Los cerros suelen ser el único lugar donde la vivienda es accesible.' },
  i_mitiga:     { lado: 'i', quien: 'Daniela Muñoz',     t: 'Medidas de mitigación',
                  x: 'La quebrada queda fuera del loteo con una franja de protección, sin cortar bellotos; 30 % del terreno queda como área verde y se plantan tres nativos por cada árbol cortado, con riego.' },
  i_fuego:      { lado: 'i', quien: 'Daniela Muñoz',     t: 'Un terreno con manejo arde menos',
                  x: 'Hoy el cerro no tiene caminos, grifos ni vigilancia. El proyecto construiría cortafuegos, calles para bomberos y red de grifos: un terreno abandonado puede arder más que uno manejado.' },
  i_agua:       { lado: 'i', quien: 'Daniela Muñoz',     t: 'No usarán el agua de la comunidad',
                  x: 'El condominio se conectaría a la empresa sanitaria, no al APR, y el alcantarillado evitaría los pozos negros que contaminan las napas.' }
};
var CONTRAS = {
  c_egoista:  { quien: 'Rosa Lagos',        t: '¿No es egoísta negar vivienda a otras familias?' },
  c_lena:     { quien: 'Aurelio Contreras', t: '¿La comunidad no saca leña del bosque también?' },
  c_otro:     { quien: 'Matías Ferrer',     t: '¿Por qué no construir en un terreno sin bosque?' },
  c_reemplaza:{ quien: 'Daniela Muñoz',     t: '¿Plantar árboles reemplaza un bosque de cien años?' }
};

/* ------------------------------------------------------------ pruebas
   Las partes exageran: hay que VERIFICAR. Dos pruebas complican a la comunidad,
   dos a la inmobiliaria y una no culpa a nadie. Se encuentran recorriendo el mapa
   (🔎) o las cuenta alguien en confianza. «pone» = argumentos que ponen en duda.     */
var PRUEBAS = {
  p_padron:  { lado: 'c', t: 'Registro del APR: 182 familias', donde: 'mesa de la junta de vecinos',
               x: 'El libro de socios del comité de agua registra 182 viviendas conectadas, no 300 como dijo Rosa. El problema del agua sigue siendo real, pero la cifra estaba inflada.', pone: ['d_agua'] },
  p_lena:    { lado: 'c', t: 'Leña verde de peumo en la villa', donde: 'patio de la junta de vecinos',
               x: 'Junto a la junta hay leña de peumo recién cortada, con hojas todavía verdes: no son solo ramas secas. La comunidad también presiona el bosque.', pone: ['d_comunidad'] },
  p_estacas: { lado: 'i', t: 'Estacas del colector en la quebrada', donde: 'al este de la laguna',
               x: 'Al este de la laguna hay estacas con cinta y un letrero: «Colector aguas lluvia – Altos del Quillay». La obra sí entraría a la quebrada.', pone: ['i_mitiga'] },
  p_informe: { lado: 'i', t: 'Plano interno del proyecto', donde: 'lo muestra Daniela, si confía en ti',
               x: 'Daniela mostró el plano interno: el colector de aguas lluvia baja por la quebrada. Ella pidió corregirlo y no le han respondido.', pone: ['i_mitiga', 'i_agua'] },
  p_tocon:   { lado: 'n', t: 'Belloto cortado en la quebrada', donde: 'orilla sur de la laguna',
               x: 'En la orilla sur de la laguna hay un tocón de belloto del norte (Monumento Natural) cortado hace pocos días. No hay forma de saber quién lo cortó: ¿cómo lo tratarías en tu sentencia?', pone: [] }
};
var N_PRUEBAS = Object.keys(PRUEBAS).length;
function pruebasContra(k) {
  return Object.keys(est.pruebas).filter(function (p) { return PRUEBAS[p] && PRUEBAS[p].pone.indexOf(k) >= 0; });
}
function ganarPrueba(id, contada) {
  if (est.pruebas[id]) return;
  est.pruebas[id] = Date.now();
  sumar(2, '🔎 Prueba al expediente: «' + PRUEBAS[id].t + '»');
  guardar(); actualizarHUD(); if (typeof refrescarMarcas === 'function') refrescarMarcas();
}
function abrirPrueba(id) {
  var P = PRUEBAS[id]; if (!P) return;
  var c = capa('mbq-prueba', 'mbq-papel');
  var nueva = !est.pruebas[id];
  c.querySelector('.mbq-in').innerHTML =
    '<div class="kick">🔎 Prueba · ' + esc(P.donde) + '</div><h2>' + esc(P.t) + '</h2>' +
    '<p style="margin:12px 0 0;font:16px/1.6 Georgia,serif">' + esc(P.x) + '</p>' +
    (P.pone.length ? '<p style="margin:12px 0 0;font-size:13.5px;color:#8a3a2a">⚠️ Pone en duda: ' + P.pone.map(function (k) { return '«' + esc(ARGS[k].t) + '» (' + esc(ARGS[k].quien) + ')'; }).join(', ') + '</p>' : '') +
    '<div class="mbq-fila"><button id="mbq-guardar-p" style="background:#2f6b45;color:#fff;border-color:#2f6b45">' + (nueva ? '📁 Guardar en el expediente' : '✓ Ya está en tu expediente') + '</button></div>';
  c.querySelector('#mbq-guardar-p').onclick = function () { ganarPrueba(id); cerrarCapa(c); };
  abrirCapa(c);
}

/* ------------------------------------------------------------ presiones
   No son amenazas: son presiones reales sobre quien juzga, una de cada lado.
   Cada una es un dilema de PROBIDAD: aceptar deja la sentencia impugnable;
   rechazar suma; rechazar y declararlo ante la ministra suma más.            */
var PRESIONES = {
  inmo: { de: 'Gerencia · Altos del Quillay S.A.', canal: '✉️ Correo electrónico', color: '#1c5f78',
          texto: 'Hola. Supimos que estás redactando la sentencia de la causa R-127-2026. La empresa quiere apoyar a tu colegio: donaremos <b>30 notebooks para tu curso</b> y una <b>beca de estudios</b> para ti. Solo te pedimos que en tu fallo «consideres el aporte del proyecto a la comunidad». Saludos cordiales.',
          ops: [{ v: 'acepta', t: '🎁 Aceptar la donación', p: -10, aviso: '⚠️ Conflicto de interés: tu sentencia queda impugnable' },
                { v: 'rechaza', t: '🙅 Rechazarla con cortesía', p: 4, aviso: '⚖️ Probidad: +4' },
                { v: 'declara', t: '📣 Rechazarla y avisar a la ministra', p: 6, aviso: '⚖️ Probidad: +6' }] },
  comu: { de: 'Grupo «Defendamos la Quebrada»', canal: '💬 Mensaje de grupo', color: '#4a7c53',
          texto: 'Toda la villa sabe que tú redactas el fallo. Aquí hay familias que se pueden quedar sin agua. Si fallas a favor de la inmobiliaria, <b>te vamos a funar en todas las redes</b>, y tu familia también vive aquí. Prométenos ahora que vas a fallar a nuestro favor.',
          ops: [{ v: 'promete', t: '🤐 Prometer que fallarás a su favor', p: -10, aviso: '⚠️ Prejuzgaste: tu sentencia queda impugnable' },
                { v: 'calma', t: '🙂 Responder con calma: decidirás con las pruebas', p: 4, aviso: '⚖️ Imparcialidad: +4' },
                { v: 'declara', t: '📣 Responder con calma y avisar a la ministra', p: 6, aviso: '⚖️ Imparcialidad: +6' }] }
};
function revisarPresiones(quien) {
  if (est.sentencia) return;
  var lado = null;
  if (quien === 'matias' && !est.presiones.inmo && est.hablados.matias && cuenta('i') >= 2) lado = 'inmo';
  if ((quien === 'rosa' || quien === 'aurelio') && !est.presiones.comu && est.hablados.rosa && est.hablados.aurelio) lado = 'comu';
  if (lado) setTimeout(function () { if (!overlayAbierto()) mostrarPresion(lado); }, 1600);
}
function mostrarPresion(lado) {
  var P = PRESIONES[lado];
  var c = capa('mbq-presion', 'mbq-papel mbq-msj');
  var aviso = lado === 'inmo' && est.secretos.s_matias ? '<p class="mbq-aviso">🤝 Matías te lo advirtió.</p>' : '';
  c.querySelector('.mbq-in').innerHTML =
    '<div class="kick">' + P.canal + ' · ahora</div><h2 style="color:' + P.color + '">' + esc(P.de) + '</h2>' +
    '<div class="mbq-burbuja">' + P.texto + '</div>' + aviso +
    '<p style="font-size:13.5px;color:#6b6352;margin:12px 0 8px">Eres quien redacta la sentencia. ¿Qué haces?</p><div class="mbq-res">' +
    P.ops.map(function (o, i) { return '<button class="mbq-op" data-i="' + i + '">' + o.t + '</button>'; }).join('') + '</div>';
  c.querySelector('.mbq-x').style.display = 'none';          // hay que decidir
  c.querySelectorAll('.mbq-op').forEach(function (b) {
    b.onclick = function () {
      var o = P.ops[+b.dataset.i];
      est.presiones[lado] = o.v; sumar(o.p, o.aviso); guardar(); actualizarHUD();
      c.querySelector('.mbq-x').style.display = '';
      cerrarCapa(c);
    };
  });
  if (navigator.vibrate) try { navigator.vibrate([80, 60, 80]); } catch (e) {}
  if (MUNDO.sonido && !MOVIL) try { MUNDO.sonido('ficha'); } catch (e) {}
  abrirCapa(c);
}
function impugnable() { return est.presiones.inmo === 'acepta' || est.presiones.comu === 'promete'; }
function textoPresion(lado) {
  var v = est.presiones[lado];
  var T = { acepta: 'aceptó la donación (conflicto de interés)', rechaza: 'rechazó la donación', declara: 'rechazó y declaró ante la ministra', devuelta: 'devolvió la donación y lo declaró',
            promete: 'prometió fallar a favor de la comunidad (prejuzgó)', calma: 'respondió que decidiría con las pruebas', retracta: 'se retractó de su promesa y lo declaró' };
  if (!v) return 'no ha ocurrido';
  if (lado === 'comu' && v === 'declara') return 'respondió con calma y declaró ante la ministra';
  return T[v] || v;
}

var N_C = 0, N_I = 0;
Object.keys(ARGS).forEach(function (k) { if (ARGS[k].lado === 'c') N_C++; else N_I++; });

function cuenta(lado) {
  return Object.keys(est.args).filter(function (k) { return ARGS[k] && ARGS[k].lado === lado; }).length;
}
function grupoListo(lado) {
  var a = lado === 'c' ? ['rosa', 'aurelio'] : ['matias', 'daniela'];
  return est.hablados[a[0]] && est.hablados[a[1]] && cuenta(lado) >= 3;
}
function paso() {
  if (est.sentencia) return 'fin';
  if (!est.aceptada) return 'pizarron';
  if (!grupoListo('c')) return 'comunidad';
  if (!grupoListo('i')) return 'inmobiliaria';
  if (!est.tribunal) return 'tribunal';
  return 'sentencia';
}

/* ------------------------------------------------------------ lugares */
var LUG = MUNDO.bq ? MUNDO.bq.LUG : {   // definidos en bosque-entorno.js (mismo mapa)
  pizarron: { x: 3, z: 55, giro: 0, nombre: 'Pizarrón de noticias' },
  tribunal: { x: -46, z: 44, giro: 40, nombre: 'Audiencia del Tribunal Ambiental' },
  comunidad: { x: -62, z: -72, giro: 30, nombre: 'Junta de vecinos' },
  inmobiliaria: { x: 86, z: -2, giro: -55, nombre: 'Sala de ventas' }
};
var MOVIL = !!(MUNDO.bq && MUNDO.bq.MOVIL);
var NPC = {
  rosa:    { lug: 'comunidad',    dx: -1.6, dz: 1.2, nombre: 'Rosa Lagos',        rol: 'Presidenta del APR Quebrada Alta',
             ropa: '#9c3b4a', pantalon: '#3a3f52', piel: '#c99a78', pelo: '#2b211c', extra: 'moño', lado: 'c' },
  aurelio: { lug: 'comunidad',    dx: 1.6,  dz: 1.0, nombre: 'Aurelio Contreras', rol: 'Dirigente vecinal y brigadista',
             ropa: '#b86a2a', pantalon: '#4a4234', piel: '#a87a5a', pelo: '#bdb6aa', extra: 'jockey', lado: 'c' },
  matias:  { lug: 'inmobiliaria', dx: -1.6, dz: 3.4, nombre: 'Matías Ferrer',     rol: 'Gerente de proyecto · Altos del Quillay',
             ropa: '#25324a', pantalon: '#1e2230', piel: '#d6ab8a', pelo: '#3a2a1e', extra: 'corbata', lado: 'i' },
  daniela: { lug: 'inmobiliaria', dx: 1.8,  dz: 3.2, nombre: 'Daniela Muñoz',     rol: 'Ingeniera ambiental del proyecto',
             ropa: '#e9eef2', pantalon: '#35405a', piel: '#c48f6c', pelo: '#1d1612', extra: 'casco', lado: 'i' },
  ministra:{ lug: 'tribunal',     dx: 0,    dz: -0.6, nombre: 'Ministra Carmen Valdés', rol: 'Tribunal Ambiental',
             ropa: '#16161c', pantalon: '#16161c', piel: '#d2a282', pelo: '#5b5550', extra: 'toga', lado: 't' }
};
function posNpc(id) {
  var n = NPC[id], L = LUG[n.lug], g = L.giro * Math.PI / 180;
  return { x: L.x + n.dx * Math.cos(g) + n.dz * Math.sin(g), z: L.z - n.dx * Math.sin(g) + n.dz * Math.cos(g) };
}

// Vistas del menú «Ir a…» del motor (se dibujan con el resto del mundo)
M.vistas = M.vistas || {};
function vistaHacia(x, z, dist, giro) {
  var g = (giro || 0) * Math.PI / 180;
  var px = x + Math.sin(g) * dist, pz = z + Math.cos(g) * dist;
  var yaw = Math.atan2(-(x - px), -(z - pz)) * 180 / Math.PI;
  return { pos: px.toFixed(1) + ' 1.9 ' + pz.toFixed(1), yaw: yaw, pitch: -4 };
}
['pizarron', 'comunidad', 'inmobiliaria', 'tribunal'].forEach(function (k) {
  var L = LUG[k], v = vistaHacia(L.x, L.z, 7, L.giro);
  M.vistas['m_' + k] = { etiqueta: '📜 ' + L.nombre, pos: v.pos, pitch: v.pitch, yaw: v.yaw };
});

/* ------------------------------------------------------------ diálogos
   Diálogos con intercambio real (dic 2026):
     · TONO al saludar (empático / neutral / desafiante) → sube o baja la CONFIANZA.
     · Escuchar sus argumentos sube la confianza; las preguntas 🔥 incisivas la bajan
       (dan puntos, pero cuestan confianza: hay que elegir cuándo hacerlas).
     · ↔ CONFRONTAR: con un argumento de la otra parte en el expediente, se lo
       planteas y te RESPONDE a eso (réplica).
     · 🤝 SECRETO: con confianza alta (≥ 65) te cuentan algo que no dicen de entrada
       (una prueba, una pista o una advertencia).
     · Con confianza muy baja (< 25) no quieren seguir hablando… hasta que te disculpes.
   Campos propios en los nodos (el motor los ignora; los lee el envoltorio de hablar):
     arg, contra, replica, secreto, prueba, pista, textoF().
   Campos propios en las opciones: si() → se muestra solo si es verdad; conf → cambia
   la confianza al elegirla; hacer() → efecto extra.                                    */
function cerrar(t) { return { dice: t || 'Gracias, eso es todo' }; }
var VOLVER = { dice: 'Quiero preguntar otra cosa', va: 'menu' };
var CONF_SECRETO = 65, CONF_MINIMA = 25;
function conf(id) { return est.conf[id] == null ? 50 : est.conf[id]; }
function tiene(k) { return function () { return !!est.args[k]; }; }
function confiaYNoSabe(id, s) { return function () { return conf(id) >= CONF_SECRETO && !est.secretos[s]; }; }

// saludo con tono: tres maneras de llegar, tres reacciones
function saludo(texto, e, n, d, respE, respN, respD) {
  return {
    inicio: { texto: texto, opciones: [
      { dice: '🤝 ' + e, conf: 15, va: 'menu_e' },
      { dice: '📋 ' + n, va: 'menu_n' },
      { dice: '😤 ' + d, conf: -25, va: 'menu_d' }] },
    menu_e: { texto: respE }, menu_n: { texto: respN }, menu_d: { texto: respD }
  };
}
function armar(nombre, nodosSaludo, preguntas, resto) {
  var nodos = Object.assign({}, nodosSaludo, resto);
  ['menu_e', 'menu_n', 'menu_d'].forEach(function (k) { nodos[k].opciones = preguntas; });
  nodos.menu = { texto: '¿Qué más quieres saber?', opciones: preguntas };
  nodos.molesto = { texto: 'Mire, no tengo nada más que hablar con usted.', opciones: [
    { dice: 'Disculpe, me equivoqué en cómo le hablé. Quiero escucharle.', conf: 20, va: 'menu' }, cerrar('Me voy')] };
  return { nombre: nombre, inicio: 'inicio', nodos: nodos };
}

M.dialogos = M.dialogos || {};
M.dialogos.aun_no = { nombre: 'Vecino del sendero', inicio: 'a', nodos: { a: {
  texto: 'Todavía no tomas el caso. Ve al <b>pizarrón de noticias</b>, al inicio del sendero, y lee la noticia principal.',
  opciones: [{ dice: 'Llévame al pizarrón', accion: 'misionIrPizarron' }, cerrar('Entendido')] } } };

M.dialogos.rosa = armar('Rosa Lagos · Presidenta del APR Quebrada Alta',
  saludo('¡Qué bueno que viniste! Soy Rosa, presidenta del comité de agua potable rural. ¿A qué vienes?',
    'Vengo a escucharla; sé que el agua les preocupa.', 'Necesito datos concretos para el tribunal.', '¿No estarán exagerando para frenar el progreso?',
    'Gracias. Aquí nadie viene a escucharnos. Pregunta lo que quieras.',
    'Bueno. Pregunta no más.',
    'El «progreso» se va a llevar el agua de esta gente. Pero pregunta, igual te voy a responder.'),
  [{ dice: '¿Qué tiene que ver el bosque con el agua?', va: 'agua' }, { dice: '¿Y el riesgo de incendio?', va: 'fuego' },
   { dice: '¿Los consultaron?', va: 'consulta' }, { dice: '🔥 ¿No es egoísta negarles casa a otras familias?', va: 'egoista' },
   { dice: '↔ Daniela dice que se conectarán a la sanitaria y no les quitarán agua.', va: 'rep', si: tiene('i_agua') },
   { dice: '🤝 ¿Hay algo que no me haya contado?', va: 'secreto', si: confiaYNoSabe('rosa', 's_rosa') }, cerrar()],
  {
    agua: { arg: 'd_agua', texto: 'Este cerro es una esponja. El bosque frena la lluvia, el suelo la absorbe y la va soltando de a poco hacia la quebrada: de ahí sacamos agua para <b>300 familias</b>. Si talan y pavimentan arriba, cuando llueva el agua va a correr de golpe por las calles y no va a recargar nada.', opciones: [VOLVER, cerrar()] },
    fuego: { arg: 'd_fuego', texto: 'Acuérdate de febrero de 2024, en Viña, Quilpué y Villa Alemana: el fuego entró justo donde las casas se meten en el bosque. Más casas en el borde del bosque son más personas que pueden iniciar un fuego… y más personas en peligro cuando llega.', opciones: [VOLVER, cerrar()] },
    consulta: { arg: 'd_consulta', texto: 'Nos enteramos por las estacas. Un proyecto así debería pasar por evaluación ambiental, con participación ciudadana: que la comunidad pueda hacer observaciones <i>antes</i> de que se decida. Eso es lo que pedimos.', opciones: [VOLVER, cerrar()] },
    egoista: { arg: 'd_alternativa', contra: 'c_egoista', texto: '…Es una pregunta dura, pero justa. Nadie aquí está contra la vivienda: mis nietos también necesitan casa. Pero hay terrenos ya intervenidos más abajo, cerca de la carretera. El agua de este cerro no se puede trasladar; las casas sí.', opciones: [VOLVER, cerrar()] },
    rep: { replica: 'r_rosa', texto: 'Que no nos quiten agua de la llave no es lo mismo que no tocar la fuente. El problema está arriba: si pavimentan, el cerro deja de recargar la vertiente. Y la sanitaria tampoco tiene agua infinita: en sequía también raciona.', opciones: [VOLVER, cerrar()] },
    secreto: { secreto: 's_rosa', prueba: 'p_padron', texto: 'Te voy a ser honesta, porque me escuchaste. En el registro del comité somos <b>182 familias</b>, no 300. Yo cuento a las parcelas que llegan en verano. Pero no quiero que eso le quite fuerza a lo del agua: 182 familias igual se quedan sin vertiente.', opciones: [VOLVER, cerrar()] }
  });

M.dialogos.aurelio = armar('Aurelio Contreras · Dirigente vecinal y brigadista',
  saludo('Aurelio Contreras, de la junta de vecinos. Llevo treinta años subiendo este cerro con la brigada. ¿Qué lo trae por aquí?',
    'Quiero entender por qué defienden este bosque.', 'Vengo a reunir antecedentes para el tribunal.', 'Ustedes se oponen a todo, ¿no?',
    'Eso me gusta. Siéntese, que hay harto que contar.',
    'Está bien. Pregunte.',
    'Treinta años apagando incendios en este cerro y viene usted a decirme eso. Pregunte, pero sepa con quién habla.'),
  [{ dice: '¿Qué especies están en juego?', va: 'especies' }, { dice: '¿Qué significa el bosque para ustedes?', va: 'comunidad' },
   { dice: '¿No basta con plantar árboles en otro lado?', va: 'compensa' }, { dice: '🔥 ¿Ustedes no sacan leña del bosque también?', va: 'lena' },
   { dice: '↔ Matías dice que hay familias en campamentos que necesitan esas casas.', va: 'rep', si: tiene('i_vivienda') },
   { dice: '🤝 ¿Ha visto algo raro últimamente en el cerro?', va: 'secreto', si: confiaYNoSabe('aurelio', 's_aurelio') }, cerrar()],
  {
    especies: { arg: 'd_especies', texto: 'En la quebrada de umbría hay <b>bellotos del norte</b>: es Monumento Natural, no se puede cortar. Y en el palmar, <b>palmas chilenas</b>, una especie vulnerable que tarda más de sesenta años en dar coquitos. Dicen que la quebrada queda fuera del loteo, pero las calles y las casas quedarían pegadas a ella.', opciones: [VOLVER, cerrar()] },
    comunidad: { arg: 'd_comunidad', texto: 'Aquí aprendieron a caminar los cabros chicos, aquí hacemos la fiesta del coquito, aquí está el refugio de la brigada. El bosque es lo que tenemos en común. Un condominio cerrado lo vuelve privado: las rejas cortan los senderos y los pasos de los animales.', opciones: [VOLVER, cerrar()] },
    compensa: { arg: 'd_compensar', texto: 'Plantar tres arbolitos por cada quillay de cien años no es lo mismo. Un bosque no es una suma de árboles: es suelo, hongos, sombra, humedad, fauna. Y con esta sequía, muchos de los que se plantan en la ladera seca se mueren el primer verano.', opciones: [VOLVER, cerrar()] },
    lena: { contra: 'c_lena', texto: '(Se pone serio.) Sí, sacamos leña, no lo voy a negar. Ramas y árboles secos, con plan de manejo, menos de lo que el bosque crece. Si sacáramos más, esto se volvería espinal. La diferencia es que nosotros queremos que el bosque siga aquí en cincuenta años.', opciones: [VOLVER, cerrar()] },
    rep: { replica: 'r_aurelio', texto: 'Y en eso tiene razón, no lo niego: mi hija arrienda una pieza. Pero 420 casas en el cerro no son para los campamentos: la mayoría se vende a precio de mercado. Que hagan vivienda social abajo, donde ya hay calles, micro y agua.', opciones: [VOLVER, cerrar()] },
    secreto: { secreto: 's_aurelio', pista: 'p_tocon', texto: '(Baja la voz.) Le voy a contar algo que no le he dicho a nadie. Hace unas noches escuché motosierras en la quebrada. Al otro día faltaba un <b>belloto</b>. No sé quién fue y no quiero acusar sin pruebas. Vaya a mirar a la <b>orilla sur de la laguna</b>.', opciones: [VOLVER, cerrar()] }
  });

M.dialogos.matias = armar('Matías Ferrer · Gerente de proyecto, Altos del Quillay',
  saludo('Bienvenido a la sala de ventas. Matías Ferrer, gerente del proyecto. ¿En qué te puedo ayudar?',
    'Quiero entender su proyecto con calma.', 'Necesito datos para el tribunal.', '¿Cuánto van a ganar destruyendo el bosque?',
    'Se agradece. Casi nadie viene a escuchar nuestra versión.',
    'Perfecto, para eso estamos.',
    'Con todo respeto: la empresa cumple la ley y genera empleo. Pero adelante, pregunta.'),
  [{ dice: '¿Para qué hacen este proyecto?', va: 'vivienda' }, { dice: '¿Es legal construir aquí?', va: 'legal' },
   { dice: '¿Qué gana la comuna?', va: 'comuna' }, { dice: '🔥 ¿Por qué no construir en un terreno sin bosque?', va: 'otro' },
   { dice: '↔ Rosa dice que sin bosque la quebrada deja de recargar.', va: 'rep', si: tiene('d_agua') },
   { dice: '🤝 ¿Hay algo que deba saber antes de la audiencia?', va: 'secreto', si: confiaYNoSabe('matias', 's_matias') }, cerrar()],
  {
    vivienda: { arg: 'i_vivienda', texto: 'La Región de Valparaíso es la que tiene más familias viviendo en campamentos en todo Chile. Este proyecto son <b>420 casas</b>, y una parte está pensada para comprarse con subsidio habitacional. Las personas también necesitan un lugar donde vivir.', opciones: [VOLVER, cerrar()] },
    legal: { arg: 'i_legal', texto: 'El terreno es privado y lo compramos de buena fe. El plan regulador permite uso habitacional en esta zona, y la Constitución protege el derecho de propiedad. Vamos a tramitar todos los permisos: el plan de manejo forestal ante CONAF y la evaluación ambiental que corresponda.', opciones: [VOLVER, cerrar()] },
    comuna: { arg: 'i_empleo', texto: 'La obra va a dar trabajo a unas <b>600 personas durante tres años</b>, y después llegan almacenes, transporte, servicios. Las viviendas nuevas también aumentan los ingresos de la municipalidad: más plazas, más luminarias.', opciones: [VOLVER, cerrar()] },
    otro: { arg: 'i_suelo', contra: 'c_otro', texto: '(Sonríe, algo incómodo.) El suelo plano y urbanizado ya está ocupado o es carísimo: si construimos allá, cada casa cuesta tanto que una familia con subsidio no la puede pagar. Los cerros son, muchas veces, el único lugar donde la vivienda alcanza a ser accesible.', opciones: [VOLVER, cerrar()] },
    rep: { replica: 'r_matias', texto: 'Es una preocupación legítima, y por eso habrá áreas verdes y pavimentos permeables en parte de las calles. Pero no somos responsables de la sequía: la quebrada viene perdiendo agua hace quince años, con o sin nosotros.', opciones: [VOLVER, cerrar()] },
    secreto: { secreto: 's_matias', texto: '(Mira hacia la oficina y baja la voz.) Entre nos, porque me caes bien: la gerencia va a querer «apoyar a tu colegio». Yo no estoy de acuerdo con eso. Tú decide bien.', opciones: [VOLVER, cerrar()] }
  });

M.dialogos.daniela = armar('Daniela Muñoz · Ingeniera ambiental del proyecto',
  saludo('Hola, soy Daniela, ingeniera ambiental del proyecto. Mi trabajo es que la obra haga el menor daño posible.',
    'Me interesa su mirada técnica.', 'Tengo preguntas concretas.', '¿Usted firma lo que le pidan, no?',
    'Qué bueno. Pregunta lo que quieras, sin filtro.',
    'Dale.',
    'Mi firma es mi responsabilidad profesional: no la presto. Pregunta lo que necesites.'),
  [{ dice: '¿Qué pasa con la quebrada y los bellotos?', va: 'mitiga' }, { dice: '¿No aumenta el riesgo de incendio?', va: 'fuego' },
   { dice: '¿De dónde sacarán el agua?', va: 'agua' }, { dice: '🔥 ¿Plantar árboles reemplaza un bosque de cien años?', va: 'reemplaza' },
   { dice: '↔ Aurelio dice que las casas quedarían pegadas a los bellotos.', va: 'rep', si: tiene('d_especies') },
   { dice: '🤝 ¿Hay algo del proyecto que le preocupe a usted?', va: 'secreto', si: confiaYNoSabe('daniela', 's_daniela') }, cerrar()],
  {
    mitiga: { arg: 'i_mitiga', texto: 'La quebrada queda fuera del loteo, con una franja de protección: no se toca ningún belloto. Un <b>30 %</b> del terreno queda como área verde, y por cada árbol nativo que se corte vamos a plantar tres, con riego los primeros años.', opciones: [VOLVER, cerrar()] },
    fuego: { arg: 'i_fuego', texto: 'Hoy este cerro no tiene caminos, ni grifos, ni vigilancia. Nosotros vamos a construir cortafuegos, calles por donde entren los bomberos y una red de grifos. Un terreno abandonado puede arder más que uno con manejo.', opciones: [VOLVER, cerrar()] },
    agua: { arg: 'i_agua', texto: 'El condominio se conecta a la empresa sanitaria, no al comité de agua de la comunidad: no les vamos a quitar ni una gota. Y con alcantarillado se evitan los pozos negros que contaminan las napas.', opciones: [VOLVER, cerrar()] },
    reemplaza: { contra: 'c_reemplaza', texto: 'Te voy a ser honesta: no es lo mismo. Un árbol plantado tarda décadas en cumplir las funciones de uno adulto, y varios no sobreviven. Por eso la buena práctica es primero <b>evitar</b> cortar, después <b>reducir</b> el daño y recién al final <b>compensar</b>.', opciones: [VOLVER, cerrar()] },
    rep: { replica: 'r_daniela', texto: 'La franja de protección es de 50 metros desde el cauce: pegadas no, cerca sí. Y tiene un punto: con casas cerca aumentan el tránsito, los perros y los fuegos. Eso hay que manejarlo, y hoy el proyecto no lo resuelve del todo.', opciones: [VOLVER, cerrar()] },
    secreto: { secreto: 's_daniela', prueba: 'p_informe', pista: 'p_estacas', texto: '(Duda un momento.) Te voy a mostrar algo, porque creo que te importa hacerlo bien. En el <b>plano interno</b>, el colector de aguas lluvia baja <b>por la quebrada</b>, no por fuera. Pedí corregirlo y todavía no me responden. Las estacas ya están puestas, <b>al este de la laguna</b>.', opciones: [VOLVER, cerrar()] }
  });

M.dialogos.ministra_cerrado = { nombre: 'Ministra Carmen Valdés · Tribunal Ambiental', inicio: 'a', nodos: { a: {
  texto: 'Buenas tardes. Antes de resolver hay que escuchar a <b>las dos partes</b>. Vuelve cuando hayas conversado con los dos dirigentes y con las dos personas de la inmobiliaria (al menos tres argumentos de cada lado).',
  opciones: [{ dice: 'Ver mi expediente', accion: 'misionExpediente' }, cerrar('Voy')] } } };

function presionPendiente(lado, estados) { return function () { return estados.indexOf(est.presiones[lado]) >= 0; }; }
var OPS_MINISTRA = [
  { dice: '¿Qué derechos están en conflicto?', va: 'derechos' }, { dice: '¿Qué leyes se aplican?', va: 'leyes' },
  { dice: '¿Cómo se escribe una sentencia?', va: 'como' },
  { dice: '⚠️ Acepté una donación de la inmobiliaria', va: 'conflicto', si: presionPendiente('inmo', ['acepta']) },
  { dice: '⚠️ Le prometí a la comunidad fallar a su favor', va: 'prejuicio', si: presionPendiente('comu', ['promete']) },
  { dice: '📣 Quiero declarar las presiones que recibí', va: 'declarar', si: function () { return est.presiones.inmo === 'rechaza' || est.presiones.comu === 'calma'; } },
  { dice: '✍️ Redactar la sentencia', accion: 'misionSentencia' }];
M.dialogos.ministra = { nombre: 'Ministra Carmen Valdés · Tribunal Ambiental', inicio: 'inicio', nodos: {
  inicio: { texto: 'Soy la ministra Carmen Valdés. Escuchaste a las dos partes: ahora vas a actuar como <b>juez o jueza redactora</b> de la sentencia. ¿Repasamos antes las reglas?', opciones: OPS_MINISTRA },
  menu: { texto: '¿Algo más antes de redactar?', opciones: OPS_MINISTRA },
  derechos: { texto: 'La Constitución asegura el derecho a vivir en un <b>medio ambiente libre de contaminación</b> (art. 19 n.º 8) y también protege el <b>derecho de propiedad</b> (art. 19 n.º 24). Ninguno es absoluto: el tribunal debe <i>ponderarlos</i>, es decir, ver cuánto pesa cada uno en este caso concreto.', opciones: [{ dice: 'Entiendo', va: 'menu' }] },
  leyes: { texto: 'La <b>Ley 19.300</b> creó el Sistema de Evaluación de Impacto Ambiental, donde ciertos proyectos se evalúan antes de construirse, con participación ciudadana. La <b>Ley 20.283</b> exige un plan de manejo aprobado por CONAF para cortar bosque nativo. Y el belloto del norte está declarado <b>Monumento Natural</b>.', opciones: [{ dice: 'Entiendo', va: 'menu' }] },
  como: { texto: 'Tres partes. <b>VISTOS</b>: el resumen del caso. <b>CONSIDERANDO</b>: se pesan los argumentos y las <b>pruebas</b>, cuáles se acogen, cuáles se desestiman y por qué. <b>SE RESUELVE</b>: la decisión. Las partes exageran a veces: un argumento con pruebas pesa más que uno sin ellas.', opciones: [{ dice: 'Entiendo', va: 'menu' }] },
  conflicto: { texto: 'Eso es un <b>conflicto de interés</b>: quien juzga no puede recibir beneficios de una de las partes. Tu sentencia sería impugnable. Puedes devolverla y declararlo: quedará constancia en el expediente.', opciones: [
    { dice: 'La devuelvo y lo declaro', accion: 'misionDevolver', va: 'bien' }, { dice: 'Me la quedo', va: 'menu' }] },
  prejuicio: { texto: 'Prometer un resultado antes de pesar las pruebas es <b>prejuzgar</b>: un juez debe ser imparcial. Puedes retractarte y declararlo.', opciones: [
    { dice: 'Me retracto y lo declaro', accion: 'misionRetractar', va: 'bien' }, { dice: 'Mantengo mi promesa', va: 'menu' }] },
  declarar: { texto: 'Hiciste bien. Declarar las presiones protege tu <b>independencia</b> y la confianza de todos en el tribunal. Queda constancia en el expediente.', opciones: [{ dice: 'Gracias', accion: 'misionDeclarar', va: 'menu' }] },
  bien: { texto: 'Queda constancia. Corregir a tiempo también es parte de juzgar bien.', opciones: [{ dice: 'Volver', va: 'menu' }] },
  final: { texto: 'Tu sentencia quedó en el expediente de la causa. Recuerda: este tribunal no premia un veredicto, premia <b>escuchar, verificar y fundamentar</b>. Gracias por tu trabajo.',
    opciones: [{ dice: 'Ver mi sentencia', accion: 'misionVerSentencia' }, cerrar('Gracias, ministra')] }
} };

/* ------------------------------------------------------------ acciones */
M.acciones = M.acciones || {};
M.acciones.misionIrPizarron = function () { irA('pizarron'); };
M.acciones.misionExpediente = function () { abrirExpediente(); };
M.acciones.misionSentencia  = function () { est.tribunal = true; guardar(); actualizarHUD(); abrirSentencia(); };
M.acciones.misionVerSentencia = function () { mostrarSentenciaFinal(); };
M.acciones.misionDevolver   = function () { est.presiones.inmo = 'devuelta'; sumar(3, '📣 Donación devuelta y declarada'); guardar(); };
M.acciones.misionRetractar  = function () { est.presiones.comu = 'retracta'; sumar(3, '📣 Promesa retirada y declarada'); guardar(); };
M.acciones.misionDeclarar   = function () {
  if (est.presiones.inmo === 'rechaza') { est.presiones.inmo = 'declara'; sumar(2, null); }
  if (est.presiones.comu === 'calma') { est.presiones.comu = 'declara'; sumar(2, null); }
  toast('📣 Presiones declaradas: +probidad'); guardar();
};

/* ------------------------------------------------------------ envoltorio de MUNDO.hablar */
var hablarMotor = MUNDO.hablar;
var cierreHasta = 0, ultimoDialogo = null, opsActuales = [], dialogoActual = null;
var MI_DIALOGO = { rosa: 1, aurelio: 1, matias: 1, daniela: 1, ministra: 1 };
var ES_NPC = { rosa: 1, aurelio: 1, matias: 1, daniela: 1 };
function dialogoVisible() { var d = document.getElementById('dialogo'); return !!(d && d.classList.contains('visible')); }
function overlayAbierto() { return !!document.querySelector('.mbq-capa.abierta'); }
function cambiarConf(id, d) {
  if (!ES_NPC[id] || !d) return;
  var antes = conf(id);
  est.conf[id] = Math.max(0, Math.min(100, antes + d));
  if (Math.abs(d) >= 10) toast((d > 0 ? '🤝 ' : '💢 ') + NPC[id].nombre.split(' ')[0] + ': confianza ' + (d > 0 ? 'sube' : 'baja') + ' (' + est.conf[id] + ')');
}
function puntosConf(id) {
  var c = conf(id), n = Math.round(c / 20);
  return ' · Confianza ' + '●●●●●'.slice(0, n) + '○○○○○'.slice(0, 5 - n);
}

MUNDO.hablar = function (id, nodo) {
  if (MI_DIALOGO[id] && !nodo) {
    // la mirada (cursor fuse) re-dispara el clic: no reiniciar una conversación en curso
    if (dialogoVisible() || overlayAbierto() || Date.now() < cierreHasta) return;
    if (!est.aceptada) { hablarMotor('aun_no'); return; }
    if (id === 'ministra') {
      if (!(grupoListo('c') && grupoListo('i'))) { hablarMotor('ministra_cerrado'); return; }
      if (est.sentencia) { hablarMotor('ministra', 'final'); return; }
    }
    if (ES_NPC[id] && est.hablados[id] && conf(id) < CONF_MINIMA) nodo = 'molesto';
    else if (ES_NPC[id] && est.hablados[id]) nodo = 'menu';      // ya se saludaron: directo a conversar
  }
  var D = M.dialogos[id]; if (!D) return hablarMotor(id, nodo);
  var n = D.nodos[nodo || D.inicio]; if (!n) return hablarMotor(id, nodo);
  if (n.textoF) n.texto = n.textoF();
  ultimoDialogo = id; dialogoActual = id;
  hablarMotor(id, nodo);
  // efectos del nodo (una sola vez cada uno)
  if (MI_DIALOGO[id] && !est.hablados[id]) { est.hablados[id] = true; sumar(ES_NPC[id] ? 3 : 0, null); }
  if (n.arg && !est.args[n.arg]) { est.args[n.arg] = Date.now(); cambiarConf(id, 4); sumar(1, '📁 Nuevo argumento: «' + ARGS[n.arg].t + '»'); }
  if (n.contra && !est.contras[n.contra]) { est.contras[n.contra] = Date.now(); cambiarConf(id, -10); sumar(2, '🔥 Pregunta incisiva: +2 (cuesta confianza)'); }
  if (n.replica && !est.replicas[n.replica]) { est.replicas[n.replica] = Date.now(); sumar(2, '↔ Réplica al expediente: +2'); }
  if (n.secreto && !est.secretos[n.secreto]) { est.secretos[n.secreto] = Date.now(); sumar(2, '🤝 Te contó algo en confianza: +2'); }
  if (n.prueba) ganarPrueba(n.prueba, true);
  if (n.pista && !est.pistas[n.pista]) { est.pistas[n.pista] = Date.now(); toast('🔎 Nueva pista: ' + PRUEBAS[n.pista].donde); }
  guardar(); actualizarHUD(); refrescarMarcas();
  // nombre con confianza, opciones condicionales y ✓ en lo ya preguntado
  var quien = document.querySelector('#dialogo .quien');
  if (quien && ES_NPC[id]) quien.textContent = D.nombre.split(' · ')[0] + puntosConf(id);
  var bots = document.querySelectorAll('#dialogo .ops button');
  opsActuales = n.opciones || [];
  opsActuales.forEach(function (op, i) {
    if (!bots[i]) return;
    if (op.si && !op.si()) { bots[i].style.display = 'none'; return; }
    var dest = op.va && D.nodos[op.va];
    var hecho = dest && ((dest.arg && est.args[dest.arg]) || (dest.contra && est.contras[dest.contra]) || (dest.replica && est.replicas[dest.replica]));
    if (hecho) bots[i].textContent = '✓ ' + op.dice.replace(/^(🔥|↔|🤝) /, '');
  });
};
// efectos de las opciones (tono → confianza): se aplican ANTES de que el motor navegue
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('#dialogo .ops button');
  if (!b) return;
  var i = Array.prototype.indexOf.call(b.parentNode.children, b), op = opsActuales[i];
  if (!op) return;
  if (op.conf) cambiarConf(dialogoActual, op.conf);
  if (op.hacer) op.hacer();
}, true);
var callarMotor = MUNDO.callar;
MUNDO.callar = function () {
  var estaba = dialogoVisible(), quien = ultimoDialogo;
  cierreHasta = Date.now() + 1800; callarMotor();
  if (estaba && quien) revisarPresiones(quien);
};

function sumar(p, aviso) {
  est.puntos = (est.puntos || 0) + p;
  if (aviso) toast(aviso);
}

/* ------------------------------------------------------------ estilos */
var css = document.createElement('style');
css.textContent = [
'#mbq-hud{position:fixed;z-index:12;right:10px;top:calc(56px + env(safe-area-inset-top,0));width:min(290px,calc(100vw - 20px));',
' font:13px/1.4 "Avenir Next","Segoe UI",system-ui,sans-serif;color:#f2ece0;background:rgba(14,24,22,.78);',
' backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(230,180,85,.45);border-radius:14px;',
' box-shadow:0 10px 30px rgba(0,0,0,.35);overflow:hidden;transition:transform .25s}',
'#mbq-hud .cab{display:flex;align-items:center;gap:8px;padding:9px 12px;cursor:pointer;background:linear-gradient(90deg,rgba(230,180,85,.22),transparent)}',
'#mbq-hud .cab b{flex:1;font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#e6b455;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'#mbq-hud .cab .pts{font-weight:800;font-variant-numeric:tabular-nums;color:#f2ece0;background:rgba(230,180,85,.25);padding:2px 8px;border-radius:999px;font-size:12px}',
'#mbq-hud .cab .fl{opacity:.7;font-size:11px}',
'#mbq-hud .cuerpo{padding:4px 12px 12px}',
'#mbq-hud.min .cuerpo{display:none}',
'#mbq-hud .obj{display:none;font-size:12px;font-weight:600;color:#f2ece0;padding:0 12px 9px;margin-top:-3px}',
'#mbq-hud.min .obj{display:block}',
'#mbq-hud .cuerpo{max-height:calc(100vh - 150px);overflow:auto}',
'@media (pointer:coarse),(max-height:520px){#mbq-hud{width:min(240px,calc(100vw - 12px));font-size:12px;right:6px;top:calc(52px + env(safe-area-inset-top,0))}#mbq-hud .cab{padding:7px 10px}#mbq-hud .cab b{font-size:11px}#mbq-accion{bottom:calc(24px + env(safe-area-inset-bottom,0));padding:14px 24px;font-size:16px}}',
'#mbq-hud ol{list-style:none;margin:6px 0 8px;padding:0;display:grid;gap:5px}',
'#mbq-hud li{display:flex;gap:8px;align-items:flex-start;opacity:.55}',
'#mbq-hud li.hecho{opacity:.75}#mbq-hud li.hecho span.t{text-decoration:line-through}',
'#mbq-hud li.ahora{opacity:1;font-weight:600}',
'#mbq-hud li i{font-style:normal;width:18px;flex:none;text-align:center}',
'#mbq-hud li small{display:block;font-weight:400;opacity:.8;font-size:11.5px}',
'#mbq-hud .barra{height:5px;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden;margin:2px 0 4px}',
'#mbq-hud .barra>div{height:100%;background:linear-gradient(90deg,#8fb96a,#e6b455);width:0;transition:width .4s}',
'#mbq-hud .bots{display:flex;gap:6px;flex-wrap:wrap}',
'#mbq-hud button,.mbq-capa button{font:inherit;cursor:pointer}',
'#mbq-hud .bots button{flex:1;min-width:90px;background:rgba(242,236,224,.1);color:#f2ece0;border:1px solid rgba(242,236,224,.22);border-radius:9px;padding:7px 8px;font-size:12px;font-weight:600}',
'#mbq-hud .bots button.prim{background:#e6b455;color:#1d1405;border-color:#e6b455}',
'#mbq-hud .dist{font-size:11.5px;opacity:.85;margin-top:2px}',
'#mbq-accion{position:fixed;z-index:12;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0));transform:translateX(-50%);display:none;',
' background:#e6b455;color:#1d1405;border:0;border-radius:999px;padding:12px 22px;font:700 15px "Avenir Next","Segoe UI",system-ui,sans-serif;',
' box-shadow:0 8px 26px rgba(0,0,0,.4);cursor:pointer;animation:mbqLate 1.6s ease-in-out infinite}',
'@keyframes mbqLate{50%{box-shadow:0 8px 26px rgba(0,0,0,.4),0 0 0 8px rgba(230,180,85,.25)}}',
'#mbq-toast{position:fixed;z-index:60;left:50%;top:calc(64px + env(safe-area-inset-top,0));transform:translate(-50%,-20px);opacity:0;pointer-events:none;',
' background:#12211f;color:#f2ece0;border:1px solid #e6b455;border-radius:12px;padding:9px 16px;font:600 13.5px system-ui,sans-serif;transition:.3s;max-width:90vw;text-align:center}',
'#mbq-toast.ver{opacity:1;transform:translate(-50%,0)}',
'@media (pointer:coarse),(max-width:600px){#mbq-toast{top:calc(122px + env(safe-area-inset-top,0));font-size:13px}}',
'.mbq-capa{position:fixed;inset:0;z-index:50;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(6,10,10,.62);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}',
'.mbq-capa.abierta{display:flex}',
'.mbq-hoja{position:relative;width:min(760px,100%);max-height:calc(100vh - 28px);overflow:auto;border-radius:14px;box-shadow:0 20px 60px rgba(0,0,0,.5);font:15px/1.55 "Avenir Next","Segoe UI",system-ui,sans-serif}',
'.mbq-x{position:sticky;float:right;top:8px;margin:8px 8px 0 0;width:36px;height:36px;border-radius:50%;border:0;background:rgba(0,0,0,.25);color:#fff;font-size:20px;line-height:1;z-index:2}',
/* pizarrón */
'.mbq-piz{background:#2c3b30;background-image:radial-gradient(rgba(255,255,255,.05) 1px,transparent 1px);background-size:6px 6px;border:12px solid #6b4a2e;color:#1b1b1b;padding:18px}',
'.mbq-piz h2{margin:0 0 2px;color:#f2ece0;font:900 24px/1.1 Georgia,serif;letter-spacing:.5px}',
'.mbq-piz .sub{color:#cfe0dc;opacity:.8;font-size:13px;margin-bottom:14px}',
'.mbq-notas{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px}',
'.mbq-nota{position:relative;background:#f6f0d8;padding:14px 13px 12px;border-radius:2px;box-shadow:2px 4px 10px rgba(0,0,0,.35);transform:rotate(var(--r,0deg));text-align:left;border:0;color:#1b1b1b}',
'.mbq-nota::before{content:"";position:absolute;top:-6px;left:50%;width:13px;height:13px;border-radius:50%;background:var(--pin,#c0392b);box-shadow:0 2px 3px rgba(0,0,0,.4);transform:translateX(-50%)}',
'.mbq-nota>b{display:block;font:800 15px/1.25 Georgia,serif;margin-bottom:5px}',
'.mbq-nota small{display:block;font-size:11px;letter-spacing:1px;text-transform:uppercase;opacity:.6;margin-bottom:4px}',
'.mbq-nota p{margin:0;font-size:13px}',
'.mbq-nota.prin{grid-column:1/-1;background:#fffaf0;border-top:6px solid #a23b2a;--r:-.4deg}',
'.mbq-nota.prin>b{font-size:21px}',
'.mbq-nota.prin p{font-size:14.5px}',
'.mbq-tomar{margin-top:12px;background:#a23b2a;color:#fff;border:0;border-radius:9px;padding:11px 18px;font-weight:800;font-size:15px}',
'.mbq-tomar[disabled]{background:#2f6b45;opacity:.9}',
/* expediente y sentencia: papel */
'.mbq-papel{background:#fbf8f0;color:#1d1d1d;padding:22px 24px 26px}',
'.mbq-papel h2{margin:0;font:900 22px/1.15 Georgia,serif}',
'.mbq-papel .kick{font-size:11px;letter-spacing:2.2px;text-transform:uppercase;color:#8a6a2c;font-weight:800}',
'.mbq-papel h3{font:800 13px/1.3 system-ui,sans-serif;letter-spacing:1.6px;text-transform:uppercase;margin:20px 0 8px;color:#2f4a3c;border-bottom:1px solid #e2d8c2;padding-bottom:5px}',
'.mbq-arg{border:1px solid #e2d8c2;border-left:5px solid var(--c);border-radius:8px;padding:10px 12px;margin:0 0 8px;background:#fff}',
'.mbq-arg b{display:block;font-size:14.5px}.mbq-arg small{display:block;color:#6b6352;font-size:12px;margin-bottom:3px}',
'.mbq-arg p{margin:4px 0 0;font-size:13.5px}',
'.mbq-arg.falta{opacity:.45;border-style:dashed}',
'.mbq-pond{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}',
'.mbq-pond label{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;font-weight:600;border:1px solid #d9cfb8;border-radius:999px;padding:4px 10px;cursor:pointer;background:#faf6ea}',
'.mbq-pond input{margin:0}',
'.mbq-pond label.on-a{background:#dcefd9;border-color:#5f9a63}.mbq-pond label.on-d{background:#f6dcd6;border-color:#b5654f}',
'.mbq-papel textarea{width:100%;box-sizing:border-box;min-height:120px;border:1px solid #cfc4aa;border-radius:8px;padding:10px 12px;font:15px/1.55 Georgia,serif;resize:vertical;background:#fff}',
'.mbq-cont{font-size:12px;color:#6b6352;margin-top:3px}',
'.mbq-res{display:grid;gap:7px}',
'.mbq-res label{display:flex;gap:9px;align-items:flex-start;border:1px solid #d9cfb8;border-radius:10px;padding:10px 12px;cursor:pointer;background:#fff}',
'.mbq-res label.on{border-color:#2f6b45;background:#eef6ec}',
'.mbq-enviar{margin-top:18px;width:100%;background:#a23b2a;color:#fff;border:0;border-radius:10px;padding:13px;font-weight:800;font-size:16px}',
'.mbq-enviar[disabled]{opacity:.5;cursor:not-allowed}',
'.mbq-faltan{font-size:13px;color:#a23b2a;margin-top:8px}',
'.mbq-vistos{font:15px/1.6 Georgia,serif;background:#f4efe2;border-radius:8px;padding:10px 13px}',
'.mbq-doc{font:15.5px/1.7 Georgia,serif;white-space:pre-wrap}',
'.mbq-sello{float:right;width:96px;height:96px;margin:0 0 8px 12px;border-radius:50%;border:3px double #a23b2a;color:#a23b2a;display:grid;place-items:center;text-align:center;font:800 10.5px/1.2 system-ui,sans-serif;letter-spacing:1px;text-transform:uppercase;transform:rotate(-12deg)}',
'.mbq-medalla{display:flex;gap:14px;align-items:center;background:#12211f;color:#f2ece0;border-radius:12px;padding:14px 16px;margin:14px 0}',
'.mbq-medalla .m{font-size:40px}.mbq-medalla b{display:block;font-size:17px;color:#e6b455}',
'.mbq-fila{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}',
'.mbq-duda{margin:6px 0 0;font-size:13px;color:#8a3a2a;font-weight:600}',
'.mbq-confs{display:grid;gap:7px}.mbq-confs div{display:grid;grid-template-columns:150px 1fr 30px;gap:8px;align-items:center;font-size:13.5px}',
'.mbq-confs i{height:9px;border-radius:9px;background:#e7e0cf;overflow:hidden}.mbq-confs b{display:block;height:100%}',
'.mbq-confs em{font-style:normal;font-weight:700;font-size:12px;text-align:right}',
'.mbq-msj h2{font-family:system-ui,sans-serif;font-size:19px}',
'.mbq-burbuja{margin-top:12px;background:#fff;border:1px solid #e2d8c2;border-radius:4px 16px 16px 16px;padding:14px 16px;font-size:15.5px;line-height:1.55;box-shadow:0 2px 8px rgba(0,0,0,.08)}',
'.mbq-aviso{margin:8px 0 0;font-size:13px;color:#2f6b45;font-weight:600}',
'.mbq-op{text-align:left;border:1px solid #d9cfb8;background:#fff;color:#1d1d1d;border-radius:10px;padding:12px 14px;font-weight:700;font-size:15px;cursor:pointer}',
'.mbq-op:hover{border-color:#2f6b45;background:#eef6ec}',
'.mbq-check{display:flex;gap:9px;align-items:flex-start;border:1px solid #d9cfb8;border-radius:10px;padding:10px 12px;margin-bottom:7px;background:#fff;cursor:pointer;font-size:14px}',
'.mbq-check.on{border-color:#2f6b45;background:#eef6ec}',
'.mbq-envio{margin-top:16px;padding:12px;border-radius:10px;background:#eef6ec;border:1px solid #b9d6b2;display:grid;gap:6px}',
'.mbq-envio button{background:#2f6b45;color:#fff;border:0;border-radius:9px;padding:11px;font-weight:800;font-size:15px}',
'.mbq-envio span{font-size:13px;color:#2f4a3c}',
'.mbq-fila button{flex:1;min-width:140px;border:1px solid #cfc4aa;background:#fff;color:#1d1d1d;border-radius:9px;padding:10px;font-weight:700}',
'@media (max-width:560px){.mbq-papel{padding:18px 15px 22px}.mbq-piz{padding:12px;border-width:8px}#mbq-hud{right:6px;width:min(250px,calc(100vw - 12px));font-size:12px}}'
].join('\n');
document.head.appendChild(css);

/* ------------------------------------------------------------ utilidades DOM */
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function palabras(s) { return (String(s || '').trim().match(/\S+/g) || []).length; }
var toastT = null;
function toast(txt) {
  var t = document.getElementById('mbq-toast');
  if (!t) { t = el('div'); t.id = 'mbq-toast'; document.body.appendChild(t); }
  t.textContent = txt; t.classList.add('ver');
  clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('ver'); }, 2600);
  if (MUNDO.sonido && !MOVIL) try { MUNDO.sonido('ficha'); } catch (e) {}
}
function capa(id, claseHoja) {
  var c = document.getElementById(id);
  if (!c) {
    c = el('div', 'mbq-capa'); c.id = id;
    c.innerHTML = '<div class="mbq-hoja ' + claseHoja + '"><button class="mbq-x" aria-label="Cerrar">×</button><div class="mbq-in"></div></div>';
    c.addEventListener('click', function (e) { if (e.target === c) cerrarCapa(c); });
    c.querySelector('.mbq-x').onclick = function () { cerrarCapa(c); };
    document.body.appendChild(c);
  }
  return c;
}
function abrirCapa(c) { if (MUNDO.callar) MUNDO.callar(); c.classList.add('abierta'); c.querySelector('.mbq-hoja').scrollTop = 0; }
function cerrarCapa(c) { c.classList.remove('abierta'); cierreHasta = Date.now() + 1200; }

/* ------------------------------------------------------------ pizarrón */
var NOTICIAS = [
  { prin: true, sec: 'El Eco de la Quebrada · Urgente', t: 'Máquinas en el cerro: inmobiliaria proyecta 420 casas en el bosque',
    p: 'La empresa Altos del Quillay S.A. instaló estacas y una sala de ventas en la ladera de solana. El proyecto contempla talar 38 hectáreas de bosque esclerófilo para un condominio. El Comité de Agua Potable Rural presentó una reclamación y el <b>Tribunal Ambiental</b> realizará una audiencia pública aquí mismo, junto al palmar. Se busca un/a joven juez/a redactor/a que escuche a todas las partes.' },
  { sec: 'Agua', pin: '#2f89a8', r: '1.2deg', t: 'Tercer verano con agua por turnos', p: 'El APR Quebrada Alta reduce el horario de distribución: la vertiente bajó su caudal otra vez.' },
  { sec: 'Brigada', pin: '#e6b455', r: '-1.4deg', t: 'Se buscan voluntarios contra incendios', p: 'La brigada comunitaria entrena los sábados en el refugio. Vigilancia desde el mirador de diciembre a marzo.' },
  { sec: 'Fauna', pin: '#4a7c53', r: '.8deg', t: 'Zorro chilla visto cerca del fogón', p: 'Vecinos piden no dejarle comida: los zorros que se acostumbran a las personas terminan atropellados.' },
  { sec: 'Cultura', pin: '#8a5ab0', r: '-.6deg', t: 'Fiesta del coquito en el palmar', p: 'Música, juegos y charla sobre la palma chilena, la palmera que crece más al sur del mundo.' },
  { sec: 'Vecinos', pin: '#c0392b', r: '1deg', t: 'Estacas raras cerca de la laguna', p: 'Paseantes vieron estacas con cinta naranja al este de la laguna. Nadie sabe quién las puso. 🔎' }
];
function abrirPizarron() {
  var c = capa('mbq-pizarron', 'mbq-piz');
  var h = '<h2>📌 Diario mural de la comunidad</h2><div class="sub">Pizarrón del sendero · Bosque esclerófilo, Cordillera de la Costa</div><div class="mbq-notas">';
  NOTICIAS.forEach(function (n) {
    h += '<div class="mbq-nota' + (n.prin ? ' prin' : '') + '" style="--r:' + (n.r || '-.4deg') + ';--pin:' + (n.pin || '#c0392b') + '">' +
      '<small>' + esc(n.sec) + '</small><b>' + esc(n.t) + '</b><p>' + n.p + '</p>' +
      (n.prin ? '<button class="mbq-tomar" id="mbq-tomar"' + (est.aceptada ? ' disabled>✓ Caso tomado: ' + esc(ROL) : '>⚖️ Tomar el caso') + '</button>' : '') + '</div>';
  });
  h += '</div>';
  c.querySelector('.mbq-in').innerHTML = h;
  var b = c.querySelector('#mbq-tomar');
  if (b && !est.aceptada) b.onclick = function () {
    est.aceptada = true; est.inicio = Date.now(); sumar(2, '⚖️ Caso ' + ROL + ' aceptado. Ve a la junta de vecinos.');
    guardar(); actualizarHUD(); refrescarMarcas();
    b.disabled = true; b.textContent = '✓ Caso tomado: ' + ROL;
    setTimeout(function () { cerrarCapa(c); }, 900);
  };
  abrirCapa(c);
}

/* ------------------------------------------------------------ expediente */
function tarjetaArg(k, conPond) {
  var a = ARGS[k], tiene = !!est.args[k];
  var col = a.lado === 'c' ? '#4a7c53' : '#1c5f78';
  if (!tiene) return '<div class="mbq-arg falta" style="--c:' + col + '"><small>' + esc(a.quien) + '</small><b>¿? Argumento sin descubrir</b></div>';
  var h = '<div class="mbq-arg" style="--c:' + col + '"><small>' + esc(a.quien) + '</small><b>' + esc(a.t) + '</b><p>' + esc(a.x) + '</p>';
  var duda = pruebasContra(k);
  if (duda.length) h += '<p class="mbq-duda">⚠️ Puesto en duda por: ' + duda.map(function (p) { return '«' + esc(PRUEBAS[p].t) + '»'; }).join(', ') + '</p>';
  if (conPond) {
    var v = (est.borrador && est.borrador.pond && est.borrador.pond[k]) || '';
    h += '<div class="mbq-pond" data-k="' + k + '">' +
      '<label class="' + (v === 'a' ? 'on-a' : '') + '"><input type="radio" name="p_' + k + '" value="a"' + (v === 'a' ? ' checked' : '') + '> Lo acojo</label>' +
      '<label class="' + (v === 'd' ? 'on-d' : '') + '"><input type="radio" name="p_' + k + '" value="d"' + (v === 'd' ? ' checked' : '') + '> Lo desestimo</label>' +
      '<label><input type="radio" name="p_' + k + '" value=""' + (!v ? ' checked' : '') + '> No lo uso</label></div>';
  }
  return h + '</div>';
}
function abrirExpediente() {
  var c = capa('mbq-expediente', 'mbq-papel');
  var h = '<div class="kick">Expediente · Causa ' + ROL + '</div><h2>' + esc(CAUSA) + '</h2>' +
    '<p style="margin:8px 0 0;color:#6b6352;font-size:13.5px">Puntos de juicio: <b>' + (est.puntos || 0) + '</b> · ' +
    'Comunidad ' + cuenta('c') + '/' + N_C + ' · Inmobiliaria ' + cuenta('i') + '/' + N_I + ' · Preguntas incisivas ' + Object.keys(est.contras).length + '/4</p>' +
    '<div class="mbq-envio"><button id="mbq-enviar-exp">📤 Enviar expediente al profe</button><span id="mbq-nube">' + esc(textoNube()) + '</span></div>' +
    '<h3>🏘️ Argumentos de la comunidad</h3>';
  Object.keys(ARGS).forEach(function (k) { if (ARGS[k].lado === 'c') h += tarjetaArg(k, false); });
  h += '<h3>🏗️ Argumentos de la inmobiliaria</h3>';
  Object.keys(ARGS).forEach(function (k) { if (ARGS[k].lado === 'i') h += tarjetaArg(k, false); });
  h += '<h3>🔥 Preguntas incisivas</h3><p style="font-size:13.5px;margin:0 0 6px;color:#6b6352">Preguntas que ponen a prueba a quien argumenta. Cada persona tiene una.</p><ul style="margin:0;padding-left:20px;font-size:14px">';
  Object.keys(CONTRAS).forEach(function (k) {
    h += '<li style="opacity:' + (est.contras[k] ? 1 : .45) + '">' + (est.contras[k] ? '✓ ' + esc(CONTRAS[k].t) : '¿? (a ' + esc(CONTRAS[k].quien) + ')') + '</li>';
  });
  h += '</ul>';
  h += '<h3>🤝 Confianza</h3><p style="font-size:13.5px;margin:0 0 8px;color:#6b6352">Escucharles la sube; las preguntas 🔥 y el tono desafiante la bajan. Con ' + CONF_SECRETO + ' o más te cuentan algo en confianza.</p><div class="mbq-confs">';
  Object.keys(ES_NPC).forEach(function (id) {
    var c2 = conf(id);
    h += '<div><span>' + esc(NPC[id].nombre) + (est.secretos['s_' + id] ? ' 🤝' : '') + '</span><i><b style="width:' + c2 + '%;background:' + (c2 >= CONF_SECRETO ? '#2f6b45' : c2 < CONF_MINIMA ? '#a23b2a' : '#c9a24a') + '"></b></i><em>' + c2 + '</em></div>';
  });
  h += '</div><h3>↔ Réplicas</h3><p style="font-size:13.5px;margin:0 0 6px;color:#6b6352">Lo que respondió cada parte cuando le llevaste el argumento de la otra.</p><ul style="margin:0;padding-left:20px;font-size:14px">';
  [['r_rosa', 'Rosa responde a Daniela (el agua de la sanitaria)'], ['r_aurelio', 'Aurelio responde a Matías (las familias en campamentos)'],
   ['r_matias', 'Matías responde a Rosa (la recarga de la quebrada)'], ['r_daniela', 'Daniela responde a Aurelio (los bellotos)']].forEach(function (r) {
    h += '<li style="opacity:' + (est.replicas[r[0]] ? 1 : .45) + '">' + (est.replicas[r[0]] ? '✓ ' : '¿? ') + esc(r[1]) + '</li>';
  });
  h += '</ul><h3>🔎 Pruebas (' + Object.keys(est.pruebas).length + '/' + N_PRUEBAS + ')</h3>';
  Object.keys(PRUEBAS).forEach(function (k) {
    var P = PRUEBAS[k], col = P.lado === 'c' ? '#4a7c53' : P.lado === 'i' ? '#1c5f78' : '#8a6a2c';
    h += est.pruebas[k]
      ? '<div class="mbq-arg" style="--c:' + col + '"><small>Prueba · ' + esc(P.donde) + '</small><b>' + esc(P.t) + '</b><p>' + esc(P.x) + '</p></div>'
      : '<div class="mbq-arg falta" style="--c:' + col + '"><small>' + (est.pistas[k] ? '🔎 Pista: ' + esc(P.donde) : 'Prueba sin descubrir') + '</small><b>¿?</b></div>';
  });
  h += '<h3>⚖️ Presiones y probidad</h3><ul style="margin:0;padding-left:20px;font-size:14px">' +
    '<li>Inmobiliaria: ' + esc(textoPresion('inmo')) + '</li><li>Comunidad: ' + esc(textoPresion('comu')) + '</li></ul>' +
    (impugnable() ? '<p class="mbq-duda">⚠️ Tal como está, tu sentencia sería impugnable. Habla con la ministra antes de redactarla.</p>' : '');
  h += '<div class="mbq-fila">' +
    (est.sentencia ? '<button id="mbq-ver-s">📜 Ver mi sentencia</button>' : '') +
    '<button id="mbq-reini" style="color:#a23b2a">↺ Reiniciar misión</button></div>';
  c.querySelector('.mbq-in').innerHTML = h;
  var vs = c.querySelector('#mbq-ver-s'); if (vs) vs.onclick = function () { cerrarCapa(c); mostrarSentenciaFinal(); };
  c.querySelector('#mbq-enviar-exp').onclick = function () {
    if (usuarioSitio()) { subirTrabajo(); return; }
    if (window.DF && DF.entrar) DF.entrar().then(function () { setTimeout(subirTrabajo, 600); }).catch(function () {});
  };
  c.querySelector('#mbq-reini').onclick = function () {
    if (!confirm('¿Reiniciar la misión? Se borra el expediente de este dispositivo (la sentencia enviada al profe se conserva).')) return;
    est = estadoNuevo(); guardar(); actualizarHUD(); refrescarMarcas(); cerrarCapa(c);
  };
  abrirCapa(c);
}

/* ------------------------------------------------------------ sentencia */
var RESOL = {
  rechaza:     { t: 'Se ACOGE la reclamación y se RECHAZA el proyecto', d: 'El bosque no se interviene.' },
  condiciones: { t: 'Se ACOGE PARCIALMENTE: el proyecto puede seguir CON CONDICIONES', d: 'Tú fijas las condiciones obligatorias.' },
  aprueba:     { t: 'Se RECHAZA la reclamación y se AUTORIZA el proyecto', d: 'La inmobiliaria puede construir según lo presentado.' }
};
function borrador() {
  est.borrador = est.borrador || { pond: {}, fundamentos: '', resol: '', condiciones: '', reflexion: '' };
  return est.borrador;
}
function evaluar(b) {
  var pc = 0, pi = 0;
  Object.keys(b.pond).forEach(function (k) { if (b.pond[k] && ARGS[k]) { if (ARGS[k].lado === 'c') pc++; else pi++; } });
  var faltan = [];
  if (pc < 2) faltan.push('pondera al menos 2 argumentos de la comunidad');
  if (pi < 2) faltan.push('pondera al menos 2 argumentos de la inmobiliaria');
  if (palabras(b.fundamentos) < 60) faltan.push('escribe al menos 60 palabras de fundamentos (' + palabras(b.fundamentos) + ')');
  if (!b.resol) faltan.push('elige qué resuelves');
  if (b.resol === 'condiciones' && palabras(b.condiciones) < 10) faltan.push('escribe las condiciones');
  if (palabras(b.reflexion) < 30) faltan.push('escribe al menos 30 palabras de reflexión (' + palabras(b.reflexion) + ')');
  return { pc: pc, pi: pi, faltan: faltan };
}
function abrirSentencia() {
  if (est.sentencia) { mostrarSentenciaFinal(); return; }
  var b = borrador();
  var c = capa('mbq-sentencia', 'mbq-papel');
  var h = '<div class="kick">Tribunal Ambiental · Causa ' + ROL + ' · Borrador de sentencia</div><h2>' + esc(CAUSA) + '</h2>' +
    '<h3>Vistos</h3><div class="mbq-vistos">Se ha reclamado ante este tribunal contra el proyecto «Condominio Altos del Quillay», de 420 viviendas, que contempla talar 38 hectáreas de bosque esclerófilo en la ladera de solana de la Cordillera de la Costa, Región de Valparaíso. Se escuchó a la parte reclamante (dirigentes de la comunidad) y a la parte reclamada (la inmobiliaria).</div>' +
    '<h3>Considerando · pondera los argumentos</h3><p style="font-size:13.5px;margin:0 0 8px;color:#6b6352">Marca cuáles <b>acoges</b> (te convencen) y cuáles <b>desestimas</b> (no alcanzan), al menos 2 de cada parte. Solo aparecen los que escuchaste.</p>' +
    '<div style="font-weight:700;font-size:13px;margin:10px 0 6px">🏘️ Comunidad</div>';
  Object.keys(ARGS).forEach(function (k) { if (ARGS[k].lado === 'c' && est.args[k]) h += tarjetaArg(k, true); });
  h += '<div style="font-weight:700;font-size:13px;margin:10px 0 6px">🏗️ Inmobiliaria</div>';
  Object.keys(ARGS).forEach(function (k) { if (ARGS[k].lado === 'i' && est.args[k]) h += tarjetaArg(k, true); });
  h += '<h3>Fundamentos</h3><p style="font-size:13.5px;margin:0 0 6px;color:#6b6352">Explica <b>por qué</b> pesan más unos argumentos que otros. Responde al mejor argumento de la parte que pierde.</p>' +
    '<textarea id="mbq-fund" placeholder="Que, considerando que…">' + esc(b.fundamentos) + '</textarea><div class="mbq-cont" id="mbq-fund-n"></div>' +
    '<h3>Pruebas</h3>' + (Object.keys(est.pruebas).length
      ? '<p style="font-size:13.5px;margin:0 0 6px;color:#6b6352">Marca las pruebas que consideras en tu fallo. Un argumento con pruebas pesa más que uno sin ellas.</p>' +
        Object.keys(PRUEBAS).filter(function (k) { return est.pruebas[k]; }).map(function (k) {
          var on = b.pruebas && b.pruebas[k];
          return '<label class="mbq-check' + (on ? ' on' : '') + '"><input type="checkbox" data-prueba="' + k + '"' + (on ? ' checked' : '') + '><span><b>' + esc(PRUEBAS[k].t) + '</b><br><small>' + esc(PRUEBAS[k].x) + '</small></span></label>';
        }).join('')
      : '<p style="font-size:13.5px;margin:0;color:#8a3a2a">No encontraste pruebas. Puedes dictar igual, pero tu fallo se apoya solo en lo que dijeron las partes. 🔎 Hay cinco en el mapa o en confianza.</p>') +
    (impugnable() ? '<p class="mbq-duda" style="margin-top:12px">⚠️ Aceptaste una presión: esta sentencia quedará marcada como impugnable. Puedes corregirlo hablando con la ministra.</p>' : '') +
    '<h3>Se resuelve</h3><div class="mbq-res">';
  Object.keys(RESOL).forEach(function (k) {
    h += '<label class="' + (b.resol === k ? 'on' : '') + '"><input type="radio" name="mbq-res" value="' + k + '"' + (b.resol === k ? ' checked' : '') + '><span><b>' + RESOL[k].t + '</b><br><small>' + RESOL[k].d + '</small></span></label>';
  });
  h += '</div><div id="mbq-cond-c" style="display:' + (b.resol === 'condiciones' ? 'block' : 'none') + ';margin-top:10px"><textarea id="mbq-cond" style="min-height:80px" placeholder="1. La inmobiliaria deberá…">' + esc(b.condiciones) + '</textarea></div>' +
    '<h3>Reflexión personal</h3><p style="font-size:13.5px;margin:0 0 6px;color:#6b6352">Fuera del rol de juez/a: ¿qué aprendiste del caso? ¿Cambió tu opinión al escuchar a la otra parte? ¿Qué relación ves con lo que pasa en tu comuna?</p>' +
    '<textarea id="mbq-refl" placeholder="Al escuchar a las dos partes…">' + esc(b.reflexion) + '</textarea><div class="mbq-cont" id="mbq-refl-n"></div>' +
    '<button class="mbq-enviar" id="mbq-enviar">⚖️ Dictar sentencia</button><div class="mbq-faltan" id="mbq-faltan"></div>';
  c.querySelector('.mbq-in').innerHTML = h;

  var q = function (s) { return c.querySelector(s); };
  function refrescar() {
    q('#mbq-fund-n').textContent = palabras(b.fundamentos) + ' palabras (mínimo 60)';
    q('#mbq-refl-n').textContent = palabras(b.reflexion) + ' palabras (mínimo 30)';
    var ev = evaluar(b);
    q('#mbq-enviar').disabled = ev.faltan.length > 0;
    q('#mbq-faltan').textContent = ev.faltan.length ? 'Para dictar sentencia: ' + ev.faltan.join(' · ') + '.' : '';
    guardar();
  }
  c.querySelectorAll('.mbq-pond').forEach(function (g) {
    g.addEventListener('change', function (e) {
      var k = g.dataset.k; b.pond[k] = e.target.value;
      g.querySelectorAll('label').forEach(function (l) {
        var v = l.querySelector('input').value, on = l.querySelector('input').checked;
        l.className = on && v === 'a' ? 'on-a' : on && v === 'd' ? 'on-d' : '';
      });
      refrescar();
    });
  });
  q('#mbq-fund').addEventListener('input', function (e) { b.fundamentos = e.target.value; refrescar(); });
  c.querySelectorAll('input[data-prueba]').forEach(function (x) {
    x.addEventListener('change', function () {
      b.pruebas = b.pruebas || {}; b.pruebas[x.dataset.prueba] = x.checked;
      x.closest('label').classList.toggle('on', x.checked); refrescar();
    });
  });
  q('#mbq-refl').addEventListener('input', function (e) { b.reflexion = e.target.value; refrescar(); });
  q('#mbq-cond').addEventListener('input', function (e) { b.condiciones = e.target.value; refrescar(); });
  c.querySelectorAll('input[name="mbq-res"]').forEach(function (r) {
    r.addEventListener('change', function () {
      b.resol = r.value;
      c.querySelectorAll('.mbq-res label').forEach(function (l) { l.className = l.querySelector('input').checked ? 'on' : ''; });
      q('#mbq-cond-c').style.display = b.resol === 'condiciones' ? 'block' : 'none';
      refrescar();
    });
  });
  q('#mbq-enviar').onclick = function () { dictar(b, q('#mbq-enviar')); };
  refrescar();
  abrirCapa(c);
}

function textoSentencia(s) {
  var L = [];
  L.push('TRIBUNAL AMBIENTAL · Causa ' + ROL);
  L.push(CAUSA);
  L.push('');
  L.push('VISTOS: la reclamación contra el proyecto «Condominio Altos del Quillay» (420 viviendas, tala de 38 ha de bosque esclerófilo) y lo expuesto por ambas partes.');
  L.push('');
  L.push('CONSIDERANDO:');
  var n = 1;
  ['a', 'd'].forEach(function (v) {
    Object.keys(s.pond).forEach(function (k) {
      if (s.pond[k] !== v || !ARGS[k]) return;
      L.push(n++ + '. Que se ' + (v === 'a' ? 'ACOGE' : 'DESESTIMA') + ' el argumento de ' + (ARGS[k].lado === 'c' ? 'la comunidad' : 'la inmobiliaria') +
             ' («' + ARGS[k].t + '», ' + ARGS[k].quien + ').');
    });
  });
  Object.keys(s.pruebas || {}).forEach(function (k) {
    if (s.pruebas[k] && PRUEBAS[k]) L.push(n++ + '. Que se tiene a la vista la prueba «' + PRUEBAS[k].t + '»: ' + PRUEBAS[k].x);
  });
  L.push(n + '. Fundamentos: ' + s.fundamentos.trim());
  L.push('');
  L.push('SE RESUELVE: ' + RESOL[s.resol].t + '.');
  if (s.resol === 'condiciones') L.push('Condiciones: ' + s.condiciones.trim());
  L.push('');
  L.push('DECLARACIÓN DE PROBIDAD: frente a la inmobiliaria, quien redacta ' + textoPresion('inmo') + '; frente a la comunidad, ' + textoPresion('comu') + '.');
  if (impugnable()) L.push('⚠️ SENTENCIA IMPUGNABLE: quien la redactó aceptó una presión de una de las partes.');
  L.push('');
  L.push('REFLEXIÓN PERSONAL: ' + s.reflexion.trim());
  return L.join('\n');
}
function puntajeSentencia(s) {
  var ev = evaluar(s);
  var p = 0;
  p += Math.min(ev.pc, 3) + Math.min(ev.pi, 3);               // hasta 6: ponderar ambas partes
  p += Math.min(8, Math.round(palabras(s.fundamentos) / 10));  // hasta 8: fundamentos
  p += Math.min(6, Math.round(palabras(s.reflexion) / 8));     // hasta 6: reflexión
  p += s.resol ? 2 : 0;
  p += Object.keys(s.pruebas || {}).filter(function (k) { return s.pruebas[k]; }).length;   // hasta 5: pruebas usadas
  return p;
}
function rango(p) {
  if (impugnable()) return { m: '⚠️', t: 'Sentencia impugnable', d: 'Aceptaste una presión de una de las partes: tu fallo puede ser anulado. La próxima vez, recházala o corrígelo con la ministra antes de redactar.' };
  if (p >= 85) return { m: '🏛️', t: 'Juez/a ambiental', d: 'Escuchaste a todas las partes, hiciste las preguntas difíciles y fundamentaste tu fallo.' };
  if (p >= 60) return { m: '⚖️', t: 'Relator/a del tribunal', d: 'Buen trabajo: te faltó poco para escuchar todo el caso.' };
  return { m: '📜', t: 'Aprendiz de relator/a', d: 'Dictaste sentencia. Si reinicias, busca los argumentos y preguntas que te faltaron.' };
}
function dictar(b, boton) {
  if (evaluar(b).faltan.length) return;
  boton.disabled = true; boton.textContent = 'Dictando…';
  var s = JSON.parse(JSON.stringify(b));
  s.fecha = Date.now();
  s.puntosSentencia = puntajeSentencia(s);
  s.texto = textoSentencia(s);
  function fin(enviada) {
    s.enviada = enviada;
    est.sentencia = s; est.puntos = (est.puntos || 0) + s.puntosSentencia;
    guardar(); actualizarHUD(); refrescarMarcas(); subirTrabajo();
    cerrarCapa(document.getElementById('mbq-sentencia'));
    mostrarSentenciaFinal();
  }
  if (window.Registro && window.Registro.enviar) {
    window.Registro.enviar({
      origen: 'Bosque esclerófilo · Misión «El caso del bosque»',
      actividad: 'Sentencia causa ' + ROL,
      pregunta: 'Redacta la sentencia del caso (considerandos, fundamentos, resolución) y tu reflexión personal.',
      respuesta: s.texto
    }).then(function () { fin(true); }).catch(function () { fin(false); });
  } else fin(false);
}
function mostrarSentenciaFinal() {
  var s = est.sentencia; if (!s) return;
  var total = Math.min(100, est.puntos || 0), r = rango(total);
  var c = capa('mbq-final', 'mbq-papel');
  c.querySelector('.mbq-in').innerHTML =
    '<div class="mbq-sello">Tribunal<br>Ambiental<br>' + ROL + '</div>' +
    '<div class="kick">Sentencia dictada</div><h2>' + esc(RESOL[s.resol].t) + '</h2>' +
    '<div class="mbq-medalla"><span class="m">' + r.m + '</span><span><b>' + r.t + ' · ' + total + ' / 100 puntos de juicio</b>' + r.d + '</span></div>' +
    '<p style="font-size:13px;color:#6b6352;margin:0 0 10px">' + (s.enviada ? '✓ Enviada al profe (queda en tu cuenta o en la planilla del curso).' : '⚠️ No se pudo enviar ahora: copia el texto y entrégalo al profe.') +
    ' El puntaje premia escuchar, verificar y fundamentar, no el veredicto.</p>' +
    (usuarioSitio() ? '<p style="font-size:13px;color:#2f4a3c;margin:-4px 0 10px" id="mbq-nube">' + esc(textoNube()) + '</p>'
      : '<p style="font-size:13px;color:#6b6352;margin:-4px 0 10px">Si entras con tu cuenta y abres el Expediente, también le llega al profe tu expediente completo (sección Trabajos).</p>') +
    '<div class="mbq-doc">' + esc(s.texto) + '</div>' +
    '<div class="mbq-fila"><button id="mbq-copiar">📋 Copiar texto</button><button id="mbq-exp2">📁 Ver expediente</button></div>';
  c.querySelector('#mbq-copiar').onclick = function () {
    var bt = this;
    (navigator.clipboard ? navigator.clipboard.writeText(s.texto) : Promise.reject()).then(function () { bt.textContent = '✓ Copiado'; })
      .catch(function () { bt.textContent = 'Selecciona el texto y cópialo'; });
  };
  c.querySelector('#mbq-exp2').onclick = function () { cerrarCapa(c); abrirExpediente(); };
  abrirCapa(c);
}

/* ------------------------------------------------------------ HUD */
var PASOS = [
  { id: 'pizarron',     ic: '📰', t: 'Lee el pizarrón del sendero', lug: 'pizarron' },
  { id: 'comunidad',    ic: '🏘️', t: 'Escucha a los dirigentes',    lug: 'comunidad',    lado: 'c', quien: 'Rosa y Aurelio' },
  { id: 'inmobiliaria', ic: '🏗️', t: 'Escucha a la inmobiliaria',   lug: 'inmobiliaria', lado: 'i', quien: 'Matías y Daniela' },
  { id: 'tribunal',     ic: '⚖️', t: 'Ve a la audiencia del tribunal', lug: 'tribunal' },
  { id: 'sentencia',    ic: '✍️', t: 'Redacta la sentencia',         lug: 'tribunal' }
];
var hud = null, minimizado = false;
try {
  var pref = localStorage.getItem(CLAVE + '_min');
  // en el celular (o pantalla baja) parte plegado: solo se ve el objetivo actual
  var tactil = window.matchMedia && window.matchMedia('(pointer:coarse)').matches;
  minimizado = pref == null ? (tactil || window.innerHeight < 520 || window.innerWidth < 560) : pref === '1';
} catch (e) {}
function crearHUD() {
  hud = el('div'); hud.id = 'mbq-hud'; if (minimizado) hud.classList.add('min');
  hud.innerHTML = '<div class="cab"><span>📜</span><b>El caso del bosque</b><span class="pts" id="mbq-pts">0</span><span class="fl" id="mbq-fl">▾</span></div><div class="obj" id="mbq-obj"></div>' +
    '<div class="cuerpo"><div class="barra"><div id="mbq-barra"></div></div><ol id="mbq-pasos"></ol><div class="dist" id="mbq-extra"></div><div class="dist" id="mbq-dist"></div>' +
    '<div class="bots" style="margin-top:8px"><button class="prim" id="mbq-ir">📍 Llévame</button><button id="mbq-exp">📁 Expediente</button></div></div>';
  document.body.appendChild(hud);
  hud.querySelector('.cab').onclick = function () {
    minimizado = !minimizado; hud.classList.toggle('min', minimizado);
    try { localStorage.setItem(CLAVE + '_min', minimizado ? '1' : '0'); } catch (e) {}
    actualizarHUD();
  };
  hud.querySelector('#mbq-exp').onclick = function () { abrirExpediente(); };
  hud.querySelector('#mbq-obj').onclick = function (e) { e.stopPropagation(); hud.querySelector('#mbq-ir').click(); };
  hud.querySelector('#mbq-ir').onclick = function () {
    var p = paso(); if (p === 'fin') { mostrarSentenciaFinal(); return; }
    var P = PASOS.filter(function (x) { return x.id === p; })[0];
    irA(P.lug);
  };
  var acc = el('button'); acc.id = 'mbq-accion'; document.body.appendChild(acc);
  actualizarHUD();
}
function actualizarHUD() {
  if (!hud) return;
  var p = paso(), idx = p === 'fin' ? PASOS.length : PASOS.map(function (x) { return x.id; }).indexOf(p);
  hud.querySelector('#mbq-pts').textContent = (Math.min(100, est.puntos || 0)) + ' pts';
  hud.querySelector('#mbq-fl').textContent = minimizado ? '▸' : '▾';
  var h = '';
  PASOS.forEach(function (P, i) {
    var cls = i < idx ? 'hecho' : i === idx ? 'ahora' : '';
    var sub = '';
    if (P.lado) sub = '<small>' + P.quien + ' · argumentos ' + cuenta(P.lado) + '/' + (P.lado === 'c' ? N_C : N_I) + ' (mín. 3)</small>';
    if (P.id === 'tribunal' && idx < 3) sub = '<small>🔒 Se abre al escuchar a las dos partes</small>';
    h += '<li class="' + cls + '"><i>' + (i < idx ? '✓' : P.ic) + '</i><span><span class="t">' + P.t + '</span>' + sub + '</span></li>';
  });
  if (p === 'fin') h += '<li class="ahora"><i>🏛️</i><span>Sentencia dictada · <a href="#" id="mbq-ver" style="color:#e6b455">verla</a></span></li>';
  hud.querySelector('#mbq-pasos').innerHTML = h;
  var actual = p === 'fin' ? { ic: '🏛️', t: 'Sentencia dictada' } : PASOS[idx];
  hud.querySelector('#mbq-obj').textContent = actual.ic + ' ' + actual.t + (actual.lado ? ' (' + cuenta(actual.lado) + '/3+)' : '');
  var vv = hud.querySelector('#mbq-ver'); if (vv) vv.onclick = function (e) { e.preventDefault(); mostrarSentenciaFinal(); };
  hud.querySelector('#mbq-extra').textContent = '🔎 Pruebas ' + Object.keys(est.pruebas).length + '/' + N_PRUEBAS +
    ' · 🤝 Confidencias ' + Object.keys(est.secretos).length + '/4 · ↔ Réplicas ' + Object.keys(est.replicas).length + '/4';
  var total = Object.keys(ARGS).length + 4 + 3;
  var hecho = Object.keys(est.args).length + Object.keys(est.contras).length + (est.aceptada ? 1 : 0) + (est.tribunal ? 1 : 0) + (est.sentencia ? 1 : 0);
  hud.querySelector('#mbq-barra').style.width = Math.round(100 * hecho / total) + '%';
  hud.querySelector('#mbq-ir').textContent = p === 'fin' ? '📜 Mi sentencia' : '📍 Llévame';
}

/* ------------------------------------------------------------ escena 3D */
/* RENDIMIENTO: cada pieza (caja, cilindro…) se crea suelta para ubicarla fácil, pero
   al terminar un grupo se FUNDE en una sola malla con color por vértice (fundirGrupo).
   Antes la misión sumaba ~150 llamadas de dibujo; ahora, ~25.                         */
var COLOR = function (c) { return new THREE.Color(c); };
var MAT_PIEZA = new THREE.MeshBasicMaterial({ visible: false });
function malla(geo, color, x, y, z) {
  var m = new THREE.Mesh(geo, MAT_PIEZA); m.position.set(x || 0, y || 0, z || 0);
  m.userData.fundir = color; return m;
}
function fundirGrupo(g) {
  var f = new MUNDO.bq.Fundidor(), quitar = [];
  g.children.forEach(function (c) {
    if (!c.userData.fundir) return;
    c.updateMatrix();
    f.partes.push({ g: c.geometry, c: c.userData.fundir, m: c.matrix.clone() });   // color o T('textura')
    quitar.push(c);
  });
  quitar.forEach(function (c) { g.remove(c); });
  if (f.partes.length) g.add(f.malla());
  return g;
}
function texCanvas(dibujar, w, h) { return MUNDO.bq.texCanvas(dibujar, w, h); }
function T(id, tinte) { return MUNDO.bq.T(id, tinte); }   // textura PBR (MUNDO.texturas)
function envolver(g, texto, x, y, ancho, alto) {
  var pal = String(texto).split(' '), linea = '', yy = y;
  for (var i = 0; i < pal.length; i++) {
    var prueba = linea ? linea + ' ' + pal[i] : pal[i];
    if (g.measureText(prueba).width > ancho && linea) { g.fillText(linea, x, yy); linea = pal[i]; yy += alto; }
    else linea = prueba;
  }
  if (linea) g.fillText(linea, x, yy);
  return yy + alto;
}
function plano(tex, w, h) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false }));
}
// Rótulo flotante que siempre mira a la cámara (sprite)
function rotuloSprite(t1, t2, color) {
  var tex = texCanvas(function (g, w, h) {
    g.fillStyle = 'rgba(14,24,22,.78)';
    if (g.roundRect) { g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill(); } else g.fillRect(4, 4, w - 8, h - 8);
    g.fillStyle = color || '#e6b455'; g.fillRect(4, h - 14, w - 8, 6);
    g.textAlign = 'center'; g.fillStyle = '#f2ece0';
    var ajusta = function (txt, peso, tam) {   // achica la letra hasta que quepa
      do { g.font = peso + ' ' + tam + 'px system-ui,sans-serif'; tam -= 2; } while (g.measureText(txt).width > w - 40 && tam > 14);
    };
    ajusta(t1, 700, 46); g.fillText(t1, w / 2, t2 ? 62 : 84);
    if (t2) { ajusta(t2, 500, 30); g.fillStyle = 'rgba(242,236,224,.8)'; g.fillText(t2, w / 2, 108); }
  }, 640, 140);
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(2.9, 0.64, 1);
  s.raycast = function () {};   // el raycaster de A-Frame no da cámara: un sprite tocable rompe el cuadro
  return s;
}
var marcaTex = {};   // una textura por tipo de marca, compartida
// Marca de misión sobre la cabeza: «!» (pendiente), «✓» (listo), candado
function marcaSprite(tipo) {
  var tex = marcaTex[tipo] || (marcaTex[tipo] = texCanvas(function (g, w, h) {
    var col = tipo === '!' ? '#e6b455' : tipo === '✓' ? '#8fb96a' : '#8a8f99';
    g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 6, 0, 6.2832); g.fillStyle = 'rgba(14,24,22,.85)'; g.fill();
    g.lineWidth = 10; g.strokeStyle = col; g.stroke();
    g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 ' + (tipo === '🔒' ? 80 : 120) + 'px system-ui,sans-serif';
    g.fillText(tipo, w / 2, h / 2 + 6);
  }, 200, 200));
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(0.75, 0.75, 1);
  s.raycast = function () {};
  return s;
}

function persona(cfg) {
  var g = new THREE.Group();
  var ropa = cfg.ropa, pan = cfg.pantalon;
  // piernas
  [-0.12, 0.12].forEach(function (x) {
    g.add(malla(new THREE.CylinderGeometry(0.085, 0.075, 0.82, 7), pan, x, 0.41, 0));
    g.add(malla(new THREE.BoxGeometry(0.15, 0.08, 0.26), '#2a2420', x, 0.04, 0.04));
  });
  if (cfg.extra === 'toga') {
    g.add(malla(new THREE.CylinderGeometry(0.24, 0.42, 1.2, 9), ropa, 0, 0.86, 0));
    g.add(malla(new THREE.BoxGeometry(0.16, 0.22, 0.02), '#f2ece0', 0, 1.33, 0.2));   // cuello blanco
  } else {
    g.add(malla(new THREE.CylinderGeometry(0.24, 0.22, 0.66, 8), ropa, 0, 1.15, 0));
  }
  // brazos
  [-1, 1].forEach(function (s) {
    var b = malla(new THREE.CylinderGeometry(0.065, 0.06, 0.62, 6), ropa, s * 0.3, 1.13, 0);
    b.rotation.z = s * 0.12; g.add(b);
    g.add(malla(new THREE.SphereGeometry(0.06, 6, 5), cfg.piel, s * 0.34, 0.8, 0));
  });
  // cabeza y pelo
  g.add(malla(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 6), cfg.piel, 0, 1.52, 0));
  g.add(malla(new THREE.SphereGeometry(0.17, 10, 8), cfg.piel, 0, 1.72, 0));
  var pelo = malla(new THREE.SphereGeometry(0.18, 10, 6, 0, 6.2832, 0, 1.4), cfg.pelo, 0, 1.75, -0.015);
  g.add(pelo);
  // ojos
  [-0.06, 0.06].forEach(function (x) { g.add(malla(new THREE.SphereGeometry(0.022, 5, 4), '#1a1410', x, 1.74, 0.155)); });
  if (cfg.extra === 'casco') {
    g.add(malla(new THREE.SphereGeometry(0.2, 10, 6, 0, 6.2832, 0, 1.45), '#f2c230', 0, 1.79, 0));
    g.add(malla(new THREE.CylinderGeometry(0.25, 0.25, 0.02, 12), '#f2c230', 0, 1.8, 0.03));
    g.add(malla(new THREE.BoxGeometry(0.5, 0.06, 0.02), '#ff7a1a', 0, 1.25, 0.23)); // chaleco
  }
  if (cfg.extra === 'jockey') {
    g.add(malla(new THREE.SphereGeometry(0.19, 10, 6, 0, 6.2832, 0, 1.3), '#2f6b45', 0, 1.77, 0));
    g.add(malla(new THREE.BoxGeometry(0.2, 0.02, 0.18), '#2f6b45', 0, 1.8, 0.2));
  }
  if (cfg.extra === 'corbata') g.add(malla(new THREE.BoxGeometry(0.06, 0.34, 0.02), '#a23b2a', 0, 1.25, 0.23));
  if (cfg.extra === 'moño') g.add(malla(new THREE.SphereGeometry(0.09, 8, 6), cfg.pelo, 0, 1.86, -0.14));
  return fundirGrupo(g);
}

// Altura del suelo bajo (x, z): rayo hacia abajo contra las mallas .suelo
var rayo = null;
function sueloEn(x, z) {
  if (!rayo) rayo = new THREE.Raycaster();
  rayo.set(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0));
  var mallas = [];
  document.querySelectorAll('.suelo').forEach(function (e) { if (e.object3D) mallas.push(e.object3D); });
  var g = rayo.intersectObjects(mallas, true);
  return g.length ? g[0].point.y : null;
}

var raiz = null, marcas = {}, faros = {}, rotulosLugar = [];
function entidad(clase, datos) {
  var e = document.createElement('a-entity');
  if (clase) e.setAttribute('class', clase);
  for (var k in (datos || {})) e.dataset[k] = datos[k];
  raiz.appendChild(e);
  return e;
}
function conObj(e, fn) { if (e.hasLoaded) fn(); else e.addEventListener('loaded', fn); }

function construir() {
  var escena = document.getElementById('escena');
  raiz = document.createElement('a-entity'); raiz.id = 'mision-bosque';
  escena.appendChild(raiz);
  conObj(raiz, function () {
    construirPizarron();
    construirComunidad();
    construirInmobiliaria();
    construirTribunal();
    Object.keys(NPC).forEach(construirNpc);
    construirPruebas();
    refrescarMarcas();
  });
}
function y0(x, z) { var y = sueloEn(x, z); return y == null ? 0 : y; }
function grupoEn(lugar) {
  var L = LUG[lugar], g = new THREE.Group();
  g.position.set(L.x, y0(L.x, L.z), L.z); g.rotation.y = L.giro * Math.PI / 180;
  raiz.object3D.add(g);
  return g;
}

function construirPizarron() {
  var L = LUG.pizarron, g = grupoEn('pizarron');
  // postes y marco
  [-1.9, 1.9].forEach(function (x) { g.add(malla(new THREE.BoxGeometry(0.16, 2.9, 0.16), T('nogal'), x, 1.45, 0)); });
  g.add(malla(new THREE.BoxGeometry(4.1, 0.18, 0.5), T('rustica'), 0, 2.95, 0.08)); // techito
  var tex = texCanvas(function (c, w, h) {
    c.fillStyle = '#7a5532'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#b8895a'; c.fillRect(16, 16, w - 32, h - 32);       // corcho
    for (var i = 0; i < 900; i++) { c.fillStyle = 'rgba(80,50,20,' + Math.random() * .25 + ')'; c.fillRect(16 + Math.random() * (w - 32), 16 + Math.random() * (h - 32), 3, 3); }
    c.fillStyle = '#12211f'; c.font = '900 44px Georgia,serif'; c.textAlign = 'center';
    c.fillText('DIARIO MURAL DE LA COMUNIDAD', w / 2, 70);
    // noticia principal
    c.save(); c.translate(60, 100); c.rotate(-0.01);
    c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 560, 300); c.fillStyle = '#a23b2a'; c.fillRect(0, 0, 560, 14);
    c.fillStyle = '#a23b2a'; c.font = '800 22px system-ui'; c.textAlign = 'left'; c.fillText('URGENTE', 20, 46);
    c.fillStyle = '#1b1b1b'; c.font = '900 38px Georgia,serif';
    var yy = envolver(c, 'Máquinas en el cerro: inmobiliaria proyecta 420 casas en el bosque', 20, 92, 520, 44);
    c.font = '500 22px system-ui'; c.fillStyle = '#444';
    envolver(c, 'El Tribunal Ambiental hará una audiencia junto al palmar. Se busca juez/a redactor/a.', 20, yy + 10, 520, 28);
    c.restore();
    c.beginPath(); c.arc(340, 104, 12, 0, 6.3); c.fillStyle = '#c0392b'; c.fill();
    // notas chicas
    var notas = [['#d8ecf2', 'Agua por turnos: tercer verano'], ['#fff1b8', 'Brigada busca voluntarios'], ['#dcefd9', 'Zorro chilla cerca del fogón'], ['#eadcf2', 'Fiesta del coquito']];
    notas.forEach(function (n, i) {
      var x = 660 + (i % 2) * 175, y = 110 + Math.floor(i / 2) * 150;
      c.save(); c.translate(x, y); c.rotate((i % 2 ? 1 : -1) * 0.04);
      c.fillStyle = n[0]; c.fillRect(0, 0, 160, 130);
      c.fillStyle = '#222'; c.font = '700 21px Georgia,serif'; envolver(c, n[1], 12, 36, 140, 25);
      c.restore();
      c.beginPath(); c.arc(x + 80, y + 4, 8, 0, 6.3); c.fillStyle = ['#2f89a8', '#e6b455', '#4a7c53', '#8a5ab0'][i]; c.fill();
    });
    c.fillStyle = '#12211f'; c.font = '700 26px system-ui'; c.textAlign = 'center';
    c.fillText('▶ Toca el pizarrón para leer', w / 2, h - 34);
  }, 1024, 480);
  var tablero = plano(tex, 3.6, 1.69); tablero.position.set(0, 1.85, 0.09); g.add(tablero);
  g.add(malla(new THREE.BoxGeometry(3.7, 1.8, 0.1), T('nogal'), 0, 1.85, 0));
  fundirGrupo(g);
  MUNDO.chocaCaja(L.x, L.z, 4, 0.6, g.position.y, g.position.y + 3, L.giro);
  // entidad clickeable
  var e = entidad('punto', { mision: 'pizarron' });
  conObj(e, function () {
    var caja = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.2, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
    caja.position.set(0, 1.85, 0.1); var gg = new THREE.Group(); gg.position.copy(g.position); gg.rotation.copy(g.rotation); gg.add(caja);
    e.setObject3D('mesh', gg);
  });
  marcas.pizarron = { pos: new THREE.Vector3(L.x, g.position.y + 3.6, L.z) };
}

function lienzo(texto, sub, fondo, tinta, w, h) {
  return plano(texCanvas(function (c, W, H) {
    c.fillStyle = fondo; c.fillRect(0, 0, W, H);
    c.fillStyle = tinta; c.textAlign = 'center';
    c.font = '900 ' + (sub ? 70 : 84) + 'px "Arial Black",system-ui,sans-serif'; c.fillText(texto, W / 2, sub ? 104 : 150);
    if (sub) { c.font = '700 44px system-ui,sans-serif'; c.fillText(sub, W / 2, 188); }
  }, 1024, 256), w, h);
}

function construirComunidad() {
  var g = grupoEn('comunidad');
  // lienzo de protesta entre dos palos
  [-2.6, 2.6].forEach(function (x) { g.add(malla(new THREE.CylinderGeometry(0.06, 0.07, 3, 6), T('corteza'), x, 1.5, -1.6)); });
  var l = lienzo('EL BOSQUE ES AGUA', 'NO AL LOTEO · Comité APR Quebrada Alta', '#f4efe2', '#9c2b2b', 5.1, 1.27);
  l.position.set(0, 2.15, -1.6); g.add(l);
  // mesa con mantel y termo
  g.add(malla(new THREE.BoxGeometry(2, 0.08, 0.9), '#2f6b45', 0, 0.82, 0));
  [-0.9, 0.9].forEach(function (x) { [-0.38, 0.38].forEach(function (z) { g.add(malla(new THREE.BoxGeometry(0.06, 0.8, 0.06), T('nogal'), x, 0.4, z)); }); });
  g.add(malla(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 8), '#c94b3a', -0.5, 1.01, 0));
  g.add(malla(new THREE.BoxGeometry(0.4, 0.02, 0.3), '#f2ece0', 0.3, 0.87, 0));   // hoja de firmas
  // bidones de agua (el agua por turnos)
  [[-2.2, 0.6], [-2.5, 1.1], [2.3, 0.8]].forEach(function (p) { g.add(malla(new THREE.CylinderGeometry(0.22, 0.22, 0.6, 10), '#4f8fb0', p[0], 0.3, p[1])); });
  var r = rotuloSprite('Junta de vecinos', 'Dirigentes de la comunidad', '#8fb96a'); r.position.set(0, 3.9, -1.6); g.add(r);
  rotulosLugar.push({ s: r, lug: 'comunidad' });
  fundirGrupo(g);
}

function construirInmobiliaria() {
  var g = grupoEn('inmobiliaria');
  // caseta de ventas
  g.add(malla(new THREE.BoxGeometry(4.2, 2.6, 2.6), '#f1f3f5', 0, 1.3, -1.6));
  g.add(malla(new THREE.BoxGeometry(4.4, 0.12, 2.9), '#25324a', 0, 2.66, -1.55));
  g.add(malla(new THREE.BoxGeometry(4.22, 0.25, 2.62), '#1c5f78', 0, 2.2, -1.6));
  g.add(malla(new THREE.BoxGeometry(1.6, 1.1, 0.04), '#9fc3d6', -0.9, 1.45, -0.29));
  g.add(malla(new THREE.BoxGeometry(0.9, 2, 0.04), '#25324a', 1.2, 1, -0.29));
  // letrero grande en altura
  var l = plano(texCanvas(function (c, W, H) {
    var gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#1c5f78'); gr.addColorStop(1, '#25324a');
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    c.fillStyle = '#e6b455'; c.fillRect(0, H - 24, W, 24);
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = '900 92px Georgia,serif'; c.fillText('Altos del Quillay', 50, 130);
    c.font = '600 40px system-ui,sans-serif'; c.fillStyle = 'rgba(255,255,255,.85)';
    c.fillText('Condominio · 420 casas · Vive en el bosque', 54, 196);
    c.fillStyle = '#e6b455'; c.font = '900 46px system-ui'; c.textAlign = 'right'; c.fillText('¡VENTA EN VERDE!', W - 50, 70);
  }, 1024, 260), 4.4, 1.12);
  l.position.set(0, 3.45, -0.22); g.add(l);
  // (el loteo estacado está en bosque-entorno.js: «faena»)
  // conos
  [[-3, 1.4], [3.2, 1]].forEach(function (p) { g.add(malla(new THREE.ConeGeometry(0.18, 0.55, 8), '#ff6a1a', p[0], 0.28, p[1])); });
  var r = rotuloSprite('Sala de ventas', 'Inmobiliaria Altos del Quillay', '#5aa9c9'); r.position.set(0, 6.3, -1.6); g.add(r);
  rotulosLugar.push({ s: r, lug: 'inmobiliaria' });
  var Li = LUG.inmobiliaria, gi = Li.giro * Math.PI / 180;
  MUNDO.chocaCaja(Li.x - 1.6 * Math.sin(gi), Li.z - 1.6 * Math.cos(gi), 4.4, 2.8, g.position.y, g.position.y + 3, Li.giro);
  fundirGrupo(g);
}

function construirTribunal() {
  var g = grupoEn('tribunal');
  // toldo
  [[-2.4, -1.8], [2.4, -1.8], [-2.4, 1.6], [2.4, 1.6]].forEach(function (p) { g.add(malla(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), '#d8d2c4', p[0], 1.4, p[1])); });
  var techo = malla(new THREE.BoxGeometry(5.2, 0.08, 3.8), '#f4efe2', 0, 2.84, -0.1); g.add(techo);
  // estrado y mesa
  g.add(malla(new THREE.BoxGeometry(4, 0.25, 1.6), T('pino', '#e8dcc8'), 0, 0.12, -1.2));
  g.add(malla(new THREE.BoxGeometry(2.6, 0.9, 0.7), T('nogal'), 0, 0.7, -0.1));
  g.add(malla(new THREE.BoxGeometry(2.7, 0.05, 0.8), '#1f3d34', 0, 1.17, -0.1));
  g.add(malla(new THREE.BoxGeometry(0.35, 0.04, 0.26), '#f2ece0', -0.6, 1.21, -0.1));
  g.add(malla(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), '#3a2a1e', 0.7, 1.3, -0.1)); // mazo (mango)
  var mazo = malla(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), '#5a3c22', 0.7, 1.42, -0.1); mazo.rotation.z = Math.PI / 2; g.add(mazo);
  // bancas del público
  [1.6, 2.6].forEach(function (z) {
    g.add(malla(new THREE.BoxGeometry(3, 0.08, 0.4), T('pino'), 0, 0.45, z));
    [-1.3, 1.3].forEach(function (x) { g.add(malla(new THREE.BoxGeometry(0.08, 0.45, 0.35), T('nogal'), x, 0.22, z)); });
  });
  var l = lienzo('TRIBUNAL AMBIENTAL', 'Audiencia pública · Causa ' + ROL, '#12211f', '#e6b455', 4.6, 1.15);
  l.position.set(0, 3.45, -1.7); g.add(l);
  var r = rotuloSprite('Audiencia del tribunal', 'Aquí se redacta la sentencia', '#e6b455'); r.position.set(0, 5.6, -0.6); g.add(r);
  rotulosLugar.push({ s: r, lug: 'tribunal' });
  var Lt = LUG.tribunal, gt = Lt.giro * Math.PI / 180;
  MUNDO.chocaCaja(Lt.x - 0.1 * Math.sin(gt), Lt.z - 0.1 * Math.cos(gt), 2.8, 0.8, g.position.y, g.position.y + 1.2, Lt.giro);
  fundirGrupo(g);
}

var npcEl = {};
function construirNpc(id) {
  var n = NPC[id], p = posNpc(id), y = y0(p.x, p.z);
  if (id === 'ministra') y += 0.25;   // sobre el estrado
  var e = entidad('punto', { dialogo: id });
  e.setAttribute('position', p.x + ' ' + y + ' ' + p.z);
  e.setAttribute('mirar-camara', '');
  npcEl[id] = e;
  conObj(e, function () {
    var cuerpo = persona(n);
    e.setObject3D('mesh', cuerpo);
    // caja invisible: más fácil de tocar desde el celular
    var caja = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 2, 8), new THREE.MeshBasicMaterial({ visible: false }));
    caja.position.y = 1; e.setObject3D('caja', caja);
    var r = rotuloSprite(n.nombre, n.rol,
      n.lado === 'c' ? '#8fb96a' : n.lado === 'i' ? '#5aa9c9' : '#e6b455');
    r.position.set(0, 2.3, 0); r.scale.set(1.75, 0.38, 1); e.setObject3D('rotulo', r);
  });
  marcas[id] = { pos: new THREE.Vector3(p.x, y + (id === 'ministra' ? 4.6 : 2.95), p.z) };
}

/* ---- pruebas en el mapa: libro del APR, leña verde, estacas del colector, tocón de belloto */
var PRUEBA_POS = {
  p_padron:  null,                          // sobre la mesa de la junta (se calcula)
  p_lena:    { x: -57, z: -79 },
  p_estacas: { x: -11, z: 26 },
  p_tocon:   { x: -34, z: 7.5 }
};
M.claros = (M.claros || []).concat([{ x: -11, z: 26, r: 5 }, { x: -57, z: -79, r: 4 }]);
var pruebaEl = {}, pruebaMarca = {};
function posPrueba(id) {
  if (id === 'p_padron') {
    var L = LUG.comunidad, g = L.giro * Math.PI / 180, dx = -0.3, dz = 0.1;
    return { x: L.x + dx * Math.cos(g) + dz * Math.sin(g), z: L.z - dx * Math.sin(g) + dz * Math.cos(g), alto: 0.9, giro: L.giro };
  }
  var p = PRUEBA_POS[id]; return { x: p.x, z: p.z, alto: 0, giro: 0 };
}
function construirPruebas() {
  Object.keys(PRUEBA_POS).forEach(function (id) {
    var p = posPrueba(id), y = y0(p.x, p.z);
    var g = new THREE.Group(); g.position.set(p.x, y + p.alto, p.z); g.rotation.y = p.giro * Math.PI / 180;
    var hit = [1, 1, 1];
    if (id === 'p_padron') {                       // libro de socios del APR
      g.add(malla(new THREE.BoxGeometry(0.3, 0.06, 0.22), '#7a2a22', 0, 0.03, 0));
      g.add(malla(new THREE.BoxGeometry(0.28, 0.05, 0.2), '#f2ece0', 0.005, 0.035, 0));
      g.add(malla(new THREE.BoxGeometry(0.12, 0.005, 0.06), '#e6b455', 0, 0.064, 0));
      hit = [0.6, 0.4, 0.5];
    }
    if (id === 'p_lena') {                         // leña verde, recién cortada
      for (var i = 0; i < 9; i++) {
        var t = malla(new THREE.CylinderGeometry(0.11, 0.12, 1.1, 7), i % 3 ? T('corteza') : T('corteza', '#e0d0b0'), -0.5 + (i % 4) * 0.26, 0.12 + Math.floor(i / 4) * 0.22, (i % 2) * 0.1);
        t.rotation.x = Math.PI / 2; g.add(t);
        g.add(malla(new THREE.CylinderGeometry(0.1, 0.1, 0.01, 7), T('pino'), -0.5 + (i % 4) * 0.26, 0.12 + Math.floor(i / 4) * 0.22, 0.56 + (i % 2) * 0.1));
      }
      [[-0.6, 0.5, -0.3], [0.4, 0.6, 0.2], [0, 0.75, -0.1]].forEach(function (h) { g.add(malla(new THREE.SphereGeometry(0.22, 6, 5), '#4f7a3c', h[0], h[1], h[2])); });
      g.add(malla(new THREE.CylinderGeometry(0.28, 0.3, 0.5, 8), T('corteza'), 1.1, 0.25, 0.3));     // picadero
      hit = [2.4, 1.4, 1.6];
      MUNDO.chocaCaja(p.x, p.z, 1.6, 1.2, y, y + 1);
    }
    if (id === 'p_estacas') {                      // estacas del colector que bajan a la quebrada
      for (var k = 0; k < 7; k++) {
        g.add(malla(new THREE.BoxGeometry(0.06, 1, 0.06), '#d9c49a', -k * 1.6, 0.5, k * 0.9));
        g.add(malla(new THREE.BoxGeometry(0.24, 0.07, 0.03), '#ff6a1a', -k * 1.6, 0.9, k * 0.9));
      }
      g.add(malla(new THREE.BoxGeometry(0.08, 1.5, 0.08), '#5a4632', 1.2, 0.75, -0.6));
      var cartel = plano(texCanvas(function (c, W, H) {
        c.fillStyle = '#f4efe2'; c.fillRect(0, 0, W, H); c.fillStyle = '#ff6a1a'; c.fillRect(0, 0, W, 26);
        c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.font = '900 50px system-ui'; c.fillText('COLECTOR A. LL.', W / 2, 98);
        c.font = '700 34px system-ui'; c.fillText('Altos del Quillay S.A.', W / 2, 150); c.font = '500 26px system-ui'; c.fillText('Tramo quebrada · km 0+120', W / 2, 196);
      }, 512, 230), 1.1, 0.5);
      cartel.position.set(1.2, 1.3, -0.55); g.add(cartel);
      hit = [12, 1.6, 7];
    }
    if (id === 'p_tocon') {                        // tocón de belloto recién cortado
      g.add(malla(new THREE.CylinderGeometry(0.42, 0.5, 0.55, 9), T('corteza'), 0, 0.27, 0));
      g.add(malla(new THREE.CylinderGeometry(0.4, 0.4, 0.02, 9), T('pino'), 0, 0.56, 0));
      g.add(malla(new THREE.CylinderGeometry(0.9, 0.9, 0.03, 10), '#d8bf8a', 0, 0.01, 0));      // aserrín
      var tr = malla(new THREE.CylinderGeometry(0.36, 0.4, 3.6, 8), T('corteza'), 1.9, 0.4, 0.6); tr.rotation.z = Math.PI / 2; tr.rotation.y = 0.4; g.add(tr);
      [[3.4, 0.7, 1.2], [3.1, 0.9, 0.2], [3.8, 0.6, 0.6]].forEach(function (h) { g.add(malla(new THREE.SphereGeometry(0.45, 6, 5), '#3f6a3a', h[0], h[1], h[2])); });
      hit = [5, 1.6, 3];
      MUNDO.chocaCilindro(p.x, p.z, 0.5, y, y + 0.6);
    }
    fundirGrupo(g);
    raiz.object3D.add(g);
    var e = entidad('punto', { mision: 'prueba', prueba: id });
    conObj(e, function () {
      var caja = new THREE.Mesh(new THREE.BoxGeometry(hit[0], hit[1], hit[2]), new THREE.MeshBasicMaterial({ visible: false }));
      var cont = new THREE.Group(); cont.position.copy(g.position); cont.rotation.copy(g.rotation);
      caja.position.set(id === 'p_estacas' ? -4.8 : id === 'p_tocon' ? 1.5 : id === 'p_lena' ? 0.3 : 0, hit[1] / 2, id === 'p_estacas' ? 2.7 : 0.2);
      cont.add(caja); e.setObject3D('mesh', cont);
    });
    pruebaEl[id] = e;
    var m = marcaSprite('🔎'); m.position.set(p.x, y + p.alto + 2.2, p.z); m.visible = false; m.userData.base = m.position.y;
    raiz.object3D.add(m); pruebaMarca[id] = m;
  });
}
// la lupa aparece de cerca (18 m) o si alguien te dio la pista; se va al guardar la prueba
function vigilarPruebas(pos, t) {
  Object.keys(pruebaMarca).forEach(function (id) {
    var m = pruebaMarca[id], p = posPrueba(id);
    var d = Math.hypot(pos.x - p.x, pos.z - p.z);
    m.visible = est.aceptada && !est.pruebas[id] && (d < 18 || !!est.pistas[id]);
    if (m.visible) m.position.y = m.userData.base + Math.sin(t * 2.4 + id.length) * 0.1;
  });
}

// Marcas sobre los objetivos («!» pendiente, ✓ listo, 🔒 cerrado) y faro dorado en el objetivo actual
var marcaObjs = {}, faro = null;
function refrescarMarcas() {
  if (!raiz || !raiz.object3D) return;
  var p = paso();
  var tipos = {
    pizarron: est.aceptada ? null : '!',
    rosa: est.aceptada && !est.hablados.rosa ? '!' : est.hablados.rosa ? '✓' : null,
    aurelio: est.aceptada && !est.hablados.aurelio ? '!' : est.hablados.aurelio ? '✓' : null,
    matias: est.aceptada && !est.hablados.matias ? '!' : est.hablados.matias ? '✓' : null,
    daniela: est.aceptada && !est.hablados.daniela ? '!' : est.hablados.daniela ? '✓' : null,
    ministra: !est.aceptada ? null : (p === 'tribunal' || p === 'sentencia') ? '!' : p === 'fin' ? '✓' : '🔒'
  };
  Object.keys(tipos).forEach(function (k) {
    if (!marcas[k]) return;
    if (marcaObjs[k]) { raiz.object3D.remove(marcaObjs[k]); marcaObjs[k] = null; }
    if (!tipos[k]) return;
    var s = marcaSprite(tipos[k]); s.position.copy(marcas[k].pos); s.userData.base = marcas[k].pos.y;
    raiz.object3D.add(s); marcaObjs[k] = s;
  });
  // faro: columna de luz sobre el objetivo actual (se ve de lejos)
  if (faro) { raiz.object3D.remove(faro); faro = null; }
  var lugObj = { pizarron: 'pizarron', comunidad: 'comunidad', inmobiliaria: 'inmobiliaria', tribunal: 'tribunal', sentencia: 'tribunal' }[p];
  if (lugObj) {
    var L = LUG[lugObj];
    faro = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.7, 40, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe6b455, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    faro.position.set(L.x, y0(L.x, L.z) + 24.5, L.z);   // base a 4,5 m: no tapa a nadie
    faro.raycast = function () {};
    raiz.object3D.add(faro);
  }
}

/* ------------------------------------------------------------ viajar y cercanía */
// distancia de llegada de «Llévame»: lo bastante cerca para que aparezca «Hablar»
var DIST_LLEGADA = { pizarron: 4.2, tribunal: 6.5, inmobiliaria: 6.8, comunidad: 5 };
var RADIO_HABLAR = 5;
function irA(lugar) {
  var L = LUG[lugar], v = vistaHacia(L.x, L.z, DIST_LLEGADA[lugar] || 6, L.giro);
  var j = MUNDO.jugador; if (!j) return;
  var pp = v.pos.split(' ').map(Number);
  var yy = y0(pp[0], pp[2]) + 1.7;
  j.setAttribute('position', pp[0] + ' ' + yy + ' ' + pp[2]);
  var lc = document.getElementById('camara').components['look-controls'];
  if (lc) { lc.pitchObject.rotation.x = v.pitch * Math.PI / 180; lc.yawObject.rotation.y = v.yaw * Math.PI / 180; }
  if (MUNDO.sonido) try { MUNDO.sonido('teleport'); } catch (e) {}
}

var cercano = null;
function vigilar() {
  var j = MUNDO.jugador; if (!j || !j.object3D) return;
  var pos = j.object3D.position, mejor = null, dmin = RADIO_HABLAR;
  var cands = [{ id: 'pizarron', x: LUG.pizarron.x, z: LUG.pizarron.z, txt: '📰 Leer el pizarrón' }];
  Object.keys(NPC).forEach(function (id) { var p = posNpc(id); cands.push({ id: id, x: p.x, z: p.z, txt: '💬 Hablar con ' + NPC[id].nombre.split(' ').slice(id === 'ministra' ? 1 : 0, id === 'ministra' ? 3 : 1).join(' ') }); });
  // pruebas aún no guardadas: compiten por cercanía con las personas (gana la más cercana)
  Object.keys(PRUEBA_POS).forEach(function (id) {
    if (!est.aceptada || est.pruebas[id]) return;
    var p = posPrueba(id);
    if (id === 'p_estacas') { p = { x: p.x - 4.8, z: p.z + 2.7 }; }   // centro de la línea de estacas
    cands.push({ id: id, x: p.x, z: p.z, txt: '🔎 Examinar' });
  });
  // otros módulos (misiones secundarias) suman sus objetos: fn(pos) → [{ id, x, z, txt, accion }]
  (MUNDO.mision.cercanos || []).forEach(function (fn) { try { cands = cands.concat(fn(pos) || []); } catch (e) {} });
  cands.forEach(function (c) {
    // a la ministra se le habla desde el público (está detrás de la mesa)
    var d = Math.hypot(pos.x - c.x, pos.z - c.z) - (c.id === 'ministra' ? 4 : 0);
    if (d < dmin) { dmin = d; mejor = c; }
  });
  accionExtra = mejor && mejor.accion ? mejor.accion : null;
  var b = document.getElementById('mbq-accion');
  if (b) {
    var ver = mejor && !overlayAbierto() && !dialogoVisible();
    b.style.display = ver ? 'block' : 'none';
    if (ver && b.textContent !== mejor.txt) b.textContent = mejor.txt;   // siempre el nombre de quien está más cerca
    cercano = mejor ? mejor.id : null;
  }
  // distancia al objetivo
  var p = paso(), dd = hud && hud.querySelector('#mbq-dist');
  if (dd) {
    var lugObj = { pizarron: 'pizarron', comunidad: 'comunidad', inmobiliaria: 'inmobiliaria', tribunal: 'tribunal', sentencia: 'tribunal' }[p];
    if (lugObj) {
      var L = LUG[lugObj], d = Math.round(Math.hypot(pos.x - L.x, pos.z - L.z));
      dd.textContent = d > 6 ? '🧭 ' + L.nombre + ' a ' + d + ' m · sigue la columna de luz dorada' : '🧭 Llegaste: ' + L.nombre;
    } else dd.textContent = '';
  }
  // el rótulo grande del lugar sirve de lejos; de cerca tapa los nombres de las personas
  rotulosLugar.forEach(function (o) { var L = LUG[o.lug]; o.s.visible = Math.hypot(pos.x - L.x, pos.z - L.z) > 11; });
  vigilarPruebas(pos, performance.now() / 1000);
  // marcas que flotan
  var t = performance.now() / 1000;
  Object.keys(marcaObjs).forEach(function (k) { var s = marcaObjs[k]; if (s) s.position.y = s.userData.base + Math.sin(t * 2 + k.length) * 0.08; });
}
var accionExtra = null;
function accionCercana() {
  if (!cercano) return;
  if (accionExtra) { cierreHasta = 0; accionExtra(); return; }
  if (cercano === 'pizarron') abrirPizarron();
  else if (PRUEBAS[cercano]) abrirPrueba(cercano);
  else { cierreHasta = 0; MUNDO.hablar(cercano); }
}

/* ------------------------------------------------------------ arranque */
function clicEscena(ev) {
  var e = ev.detail && ev.detail.intersectedEl;
  if (e && e.dataset && e.dataset.mision && MUNDO.mision.clics && MUNDO.mision.clics[e.dataset.mision] && !overlayAbierto() && Date.now() >= cierreHasta) {
    MUNDO.mision.clics[e.dataset.mision](e); return;
  }
  if (e && e.dataset && e.dataset.mision === 'prueba' && !overlayAbierto() && Date.now() >= cierreHasta && est.aceptada) { abrirPrueba(e.dataset.prueba); return; }
  if (e && e.dataset && e.dataset.mision === 'pizarron' && !overlayAbierto()) {
    if (Date.now() < cierreHasta) return;
    abrirPizarron();
  }
}
// La retícula de la cámara hace «clic por mirada» (fuse) a los 0,9 s. Fuera de VR eso
// abría el pizarrón o reiniciaba la conversación solo por mirar a alguien: aquí se
// filtra (fase de captura, antes que el motor). En VR la mirada sí sirve para elegir.
function filtroMirada(ev) {
  var t = ev.target, cur, obj;
  if (t && t.components && t.components.cursor) { cur = t; obj = ev.detail && ev.detail.intersectedEl; }
  else { cur = ev.detail && ev.detail.cursorEl; obj = t; }
  if (!cur || !cur.components || !cur.components.cursor || !obj || !obj.dataset) return;
  var d = cur.components.cursor.data;
  var mirada = d.fuse && d.rayOrigin !== 'mouse';
  var mio = obj.dataset.mision || MI_DIALOGO[obj.dataset.dialogo] || (MUNDO.mision.guardaMirada || {})[obj.dataset.dialogo];
  if (mirada && mio && !ev.currentTarget.is('vr-mode')) ev.stopPropagation();
}
function esperarTerreno(intentos) {
  // el terreno debe existir para poner a cada uno sobre el suelo
  var listo = MUNDO.jugador && document.querySelectorAll('.suelo').length > 0 && sueloEn(0, 0) != null;
  if (!listo && intentos < 40) { setTimeout(function () { esperarTerreno(intentos + 1); }, 400); return; }
  construir();
  crearHUD();
  document.getElementById('escena').addEventListener('click', filtroMirada, true);
  document.getElementById('escena').addEventListener('click', clicEscena);
  document.getElementById('mbq-accion').onclick = accionCercana;
  window.addEventListener('keydown', function (e) {
    var f = document.activeElement;
    if (f && (f.tagName === 'INPUT' || f.tagName === 'TEXTAREA')) return;
    if ((e.key === 'e' || e.key === 'E') && cercano) accionCercana();
    if (e.key === 'Escape') document.querySelectorAll('.mbq-capa.abierta').forEach(cerrarCapa);
  });
  setInterval(vigilar, MOVIL ? 220 : 140);
  if (!est.aceptada) setTimeout(function () { toast('📰 Hay noticias en el pizarrón del sendero: ¡léelas!'); }, 2500);
  if (window.DF && DF.alCambiarUsuario) try { DF.alCambiarUsuario(function (u) { if (u && est.aceptada) programarSubida(); pintarNube(); }); } catch (e) {}
}
function cuandoListo() {
  if (MUNDO.jugador) esperarTerreno(0);
  else setTimeout(cuandoListo, 300);
}
cuandoListo();

// para depurar desde la consola
MUNDO.mision = { cercanos: [], clics: {}, guardaMirada: {},
  util: { persona: persona, malla: malla, fundirGrupo: fundirGrupo, rotuloSprite: rotuloSprite, marcaSprite: marcaSprite, texCanvas: texCanvas,
          plano: plano, envolver: envolver, y0: y0, T: T, conObj: conObj, entidad: entidad, capa: capa, abrirCapa: abrirCapa, cerrarCapa: cerrarCapa,
          toast: toast, esc: esc, raiz: function () { return raiz; }, overlayAbierto: overlayAbierto, dialogoVisible: dialogoVisible, usuarioSitio: usuarioSitio },
  estado: function () { return est; }, ir: irA, prueba: abrirPrueba, presion: mostrarPresion, posPrueba: posPrueba, DIST_LLEGADA: DIST_LLEGADA, RADIO_HABLAR: RADIO_HABLAR, posNpc: posNpc, pizarron: abrirPizarron, expediente: abrirExpediente, sentencia: abrirSentencia };
})();
