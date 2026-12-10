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
           sentencia: null, puntos: 0, inicio: Date.now() };
}
var est = (function () {
  try { var e = JSON.parse(localStorage.getItem(CLAVE)); if (e && e.args) return e; } catch (e) {}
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
    { k: 'Preguntas incisivas', v: Object.keys(est.contras).length + '/4\n' + (Object.keys(est.contras).map(function (k) { return '• ' + CONTRAS[k].t; }).join('\n') || '—') }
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
   Campos propios de la misión dentro de cada nodo:
     arg: 'id'     → al mostrarse, el argumento entra al expediente
     contra: 'id'  → pregunta incisiva (bonus)
   El motor ignora esos campos; el envoltorio de MUNDO.hablar los lee.       */
function cerrar(t) { return { dice: t || 'Gracias, eso es todo' }; }
var VOLVER = { dice: 'Quiero preguntar otra cosa', va: 'menu' };

M.dialogos = M.dialogos || {};
M.dialogos.aun_no = { nombre: 'Vecino del sendero', inicio: 'a', nodos: { a: {
  texto: 'Todavía no tomas el caso. Ve al <b>pizarrón de noticias</b>, al inicio del sendero, y lee la noticia principal.',
  opciones: [{ dice: 'Llévame al pizarrón', accion: 'misionIrPizarron' }, cerrar('Entendido')] } } };

M.dialogos.rosa = { nombre: 'Rosa Lagos · Presidenta del APR Quebrada Alta', inicio: 'inicio', nodos: {
  inicio: { texto: '¡Qué bueno que viniste! Soy Rosa, presidenta del comité de agua potable rural. Si talan la ladera, la quebrada se seca. Pregúntame lo que quieras… y después anda a escuchar a la empresa, que así es lo justo.',
    opciones: [{ dice: '¿Qué tiene que ver el bosque con el agua?', va: 'agua' }, { dice: '¿Y el riesgo de incendio?', va: 'fuego' },
               { dice: '¿Los consultaron?', va: 'consulta' }, { dice: '🔥 ¿No es egoísta negarles casa a otras familias?', va: 'egoista' }, cerrar()] },
  menu: { texto: '¿Qué más quieres saber?',
    opciones: [{ dice: '¿Qué tiene que ver el bosque con el agua?', va: 'agua' }, { dice: '¿Y el riesgo de incendio?', va: 'fuego' },
               { dice: '¿Los consultaron?', va: 'consulta' }, { dice: '🔥 ¿No es egoísta negarles casa a otras familias?', va: 'egoista' }, cerrar()] },
  agua: { arg: 'd_agua', texto: 'Este cerro es una esponja. El bosque frena la lluvia, el suelo la absorbe y la va soltando de a poco hacia la quebrada: de ahí sacamos agua para <b>300 familias</b>. Si talan y pavimentan arriba, cuando llueva el agua va a correr de golpe por las calles y no va a recargar nada.', opciones: [VOLVER, cerrar()] },
  fuego: { arg: 'd_fuego', texto: 'Acuérdate de febrero de 2024, en Viña, Quilpué y Villa Alemana: el fuego entró justo donde las casas se meten en el bosque. Más casas en el borde del bosque son más personas que pueden iniciar un fuego… y más personas en peligro cuando llega.', opciones: [VOLVER, cerrar()] },
  consulta: { arg: 'd_consulta', texto: 'Nos enteramos por las estacas. Un proyecto así debería pasar por evaluación ambiental, con participación ciudadana: que la comunidad pueda hacer observaciones <i>antes</i> de que se decida. Eso es lo que pedimos.', opciones: [VOLVER, cerrar()] },
  egoista: { arg: 'd_alternativa', contra: 'c_egoista', texto: 'Es una pregunta justa, y me la hago. Nadie aquí está contra la vivienda: mis nietos también necesitan casa. Pero hay terrenos ya intervenidos más abajo, cerca de la carretera. El agua de este cerro no se puede trasladar; las casas sí.', opciones: [VOLVER, cerrar()] }
} };

M.dialogos.aurelio = { nombre: 'Aurelio Contreras · Dirigente vecinal y brigadista', inicio: 'inicio', nodos: {
  inicio: { texto: 'Aurelio Contreras, de la junta de vecinos. Llevo treinta años subiendo este cerro con la brigada. ¿Quieres saber por qué lo defendemos?',
    opciones: [{ dice: '¿Qué especies están en juego?', va: 'especies' }, { dice: '¿Qué significa el bosque para ustedes?', va: 'comunidad' },
               { dice: '¿No basta con plantar árboles en otro lado?', va: 'compensa' }, { dice: '🔥 ¿Ustedes no sacan leña del bosque también?', va: 'lena' }, cerrar()] },
  menu: { texto: 'Dale, pregunta no más.',
    opciones: [{ dice: '¿Qué especies están en juego?', va: 'especies' }, { dice: '¿Qué significa el bosque para ustedes?', va: 'comunidad' },
               { dice: '¿No basta con plantar árboles en otro lado?', va: 'compensa' }, { dice: '🔥 ¿Ustedes no sacan leña del bosque también?', va: 'lena' }, cerrar()] },
  especies: { arg: 'd_especies', texto: 'En la quebrada de umbría hay <b>bellotos del norte</b>: es Monumento Natural, no se puede cortar. Y en el palmar, <b>palmas chilenas</b>, una especie vulnerable que tarda más de sesenta años en dar coquitos. Dicen que la quebrada queda fuera del loteo, pero las calles y las casas quedarían pegadas a ella.', opciones: [VOLVER, cerrar()] },
  comunidad: { arg: 'd_comunidad', texto: 'Aquí aprendieron a caminar los cabros chicos, aquí hacemos la fiesta del coquito, aquí está el refugio de la brigada. El bosque es lo que tenemos en común. Un condominio cerrado lo vuelve privado: las rejas cortan los senderos y los pasos de los animales.', opciones: [VOLVER, cerrar()] },
  compensa: { arg: 'd_compensar', texto: 'Plantar tres arbolitos por cada quillay de cien años no es lo mismo. Un bosque no es una suma de árboles: es suelo, hongos, sombra, humedad, fauna. Y con esta sequía, muchos de los que se plantan en la ladera seca se mueren el primer verano.', opciones: [VOLVER, cerrar()] },
  lena: { contra: 'c_lena', texto: 'Sí, sacamos leña, no lo voy a negar. Pero ramas y árboles secos, con plan de manejo, menos de lo que el bosque crece. Si sacáramos más, esto se volvería espinal, y lo sabemos. La diferencia es que nosotros queremos que el bosque siga aquí en cincuenta años.', opciones: [VOLVER, cerrar()] }
} };

M.dialogos.matias = { nombre: 'Matías Ferrer · Gerente de proyecto, Altos del Quillay', inicio: 'inicio', nodos: {
  inicio: { texto: 'Bienvenido a la sala de ventas. Matías Ferrer, gerente del proyecto. Sé que en la comunidad hay preocupación, y por eso te agradezco que vengas a escuchar nuestra versión.',
    opciones: [{ dice: '¿Para qué hacen este proyecto?', va: 'vivienda' }, { dice: '¿Es legal construir aquí?', va: 'legal' },
               { dice: '¿Qué gana la comuna?', va: 'comuna' }, { dice: '🔥 ¿Por qué no construir en un terreno sin bosque?', va: 'otro' }, cerrar()] },
  menu: { texto: 'Adelante, sin problema.',
    opciones: [{ dice: '¿Para qué hacen este proyecto?', va: 'vivienda' }, { dice: '¿Es legal construir aquí?', va: 'legal' },
               { dice: '¿Qué gana la comuna?', va: 'comuna' }, { dice: '🔥 ¿Por qué no construir en un terreno sin bosque?', va: 'otro' }, cerrar()] },
  vivienda: { arg: 'i_vivienda', texto: 'La Región de Valparaíso es la que tiene más familias viviendo en campamentos en todo Chile. Este proyecto son <b>420 casas</b>, y una parte está pensada para comprarse con subsidio habitacional. Las personas también necesitan un lugar donde vivir.', opciones: [VOLVER, cerrar()] },
  legal: { arg: 'i_legal', texto: 'El terreno es privado y lo compramos de buena fe. El plan regulador permite uso habitacional en esta zona, y la Constitución protege el derecho de propiedad. Vamos a tramitar todos los permisos: el plan de manejo forestal ante CONAF y la evaluación ambiental que corresponda.', opciones: [VOLVER, cerrar()] },
  comuna: { arg: 'i_empleo', texto: 'La obra va a dar trabajo a unas <b>600 personas durante tres años</b>, y después llegan almacenes, transporte, servicios. Las viviendas nuevas también aumentan los ingresos de la municipalidad: más plazas, más luminarias.', opciones: [VOLVER, cerrar()] },
  otro: { arg: 'i_suelo', contra: 'c_otro', texto: 'Buena pregunta. El suelo plano y urbanizado ya está ocupado o es carísimo: si construimos allá, cada casa cuesta tanto que una familia con subsidio no la puede pagar. Los cerros son, muchas veces, el único lugar donde la vivienda alcanza a ser accesible.', opciones: [VOLVER, cerrar()] }
} };

M.dialogos.daniela = { nombre: 'Daniela Muñoz · Ingeniera ambiental del proyecto', inicio: 'inicio', nodos: {
  inicio: { texto: 'Hola, soy Daniela, ingeniera ambiental del proyecto. Mi trabajo es que la obra haga el menor daño posible. ¿Qué quieres saber?',
    opciones: [{ dice: '¿Qué pasa con la quebrada y los bellotos?', va: 'mitiga' }, { dice: '¿No aumenta el riesgo de incendio?', va: 'fuego' },
               { dice: '¿De dónde sacarán el agua?', va: 'agua' }, { dice: '🔥 ¿Plantar árboles reemplaza un bosque de cien años?', va: 'reemplaza' }, cerrar()] },
  menu: { texto: '¿Algo más?',
    opciones: [{ dice: '¿Qué pasa con la quebrada y los bellotos?', va: 'mitiga' }, { dice: '¿No aumenta el riesgo de incendio?', va: 'fuego' },
               { dice: '¿De dónde sacarán el agua?', va: 'agua' }, { dice: '🔥 ¿Plantar árboles reemplaza un bosque de cien años?', va: 'reemplaza' }, cerrar()] },
  mitiga: { arg: 'i_mitiga', texto: 'La quebrada queda fuera del loteo, con una franja de protección: no se toca ningún belloto. Un <b>30 %</b> del terreno queda como área verde, y por cada árbol nativo que se corte vamos a plantar tres, con riego los primeros años.', opciones: [VOLVER, cerrar()] },
  fuego: { arg: 'i_fuego', texto: 'Hoy este cerro no tiene caminos, ni grifos, ni vigilancia. Nosotros vamos a construir cortafuegos, calles por donde entren los bomberos y una red de grifos. Un terreno abandonado puede arder más que uno con manejo.', opciones: [VOLVER, cerrar()] },
  agua: { arg: 'i_agua', texto: 'El condominio se conecta a la empresa sanitaria, no al comité de agua de la comunidad: no les vamos a quitar ni una gota. Y con alcantarillado se evitan los pozos negros que contaminan las napas.', opciones: [VOLVER, cerrar()] },
  reemplaza: { contra: 'c_reemplaza', texto: 'Te voy a ser honesta: no es lo mismo. Un árbol plantado tarda décadas en cumplir las funciones de uno adulto, y varios no sobreviven. Por eso la buena práctica es primero <b>evitar</b> cortar, después <b>reducir</b> el daño y recién al final <b>compensar</b>.', opciones: [VOLVER, cerrar()] }
} };

M.dialogos.ministra_cerrado = { nombre: 'Ministra Carmen Valdés · Tribunal Ambiental', inicio: 'a', nodos: { a: {
  texto: 'Buenas tardes. Antes de resolver hay que escuchar a <b>las dos partes</b>. Vuelve cuando hayas conversado con los dos dirigentes y con las dos personas de la inmobiliaria (al menos tres argumentos de cada lado).',
  opciones: [{ dice: 'Ver mi expediente', accion: 'misionExpediente' }, cerrar('Voy')] } } };

M.dialogos.ministra = { nombre: 'Ministra Carmen Valdés · Tribunal Ambiental', inicio: 'inicio', nodos: {
  inicio: { texto: 'Soy la ministra Carmen Valdés. Escuchaste a las dos partes: ahora vas a actuar como <b>juez o jueza redactora</b> de la sentencia. ¿Repasamos antes las reglas?',
    opciones: [{ dice: '¿Qué derechos están en conflicto?', va: 'derechos' }, { dice: '¿Qué leyes se aplican?', va: 'leyes' },
               { dice: '¿Cómo se escribe una sentencia?', va: 'como' }, { dice: '✍️ Redactar la sentencia', accion: 'misionSentencia' }] },
  menu: { texto: '¿Algo más antes de redactar?',
    opciones: [{ dice: '¿Qué derechos están en conflicto?', va: 'derechos' }, { dice: '¿Qué leyes se aplican?', va: 'leyes' },
               { dice: '¿Cómo se escribe una sentencia?', va: 'como' }, { dice: '✍️ Redactar la sentencia', accion: 'misionSentencia' }] },
  derechos: { texto: 'La Constitución asegura el derecho a vivir en un <b>medio ambiente libre de contaminación</b> (art. 19 n.º 8) y también protege el <b>derecho de propiedad</b> (art. 19 n.º 24). Ninguno es absoluto: el tribunal debe <i>ponderarlos</i>, es decir, ver cuánto pesa cada uno en este caso concreto.', opciones: [{ dice: 'Entiendo', va: 'menu' }] },
  leyes: { texto: 'La <b>Ley 19.300</b> creó el Sistema de Evaluación de Impacto Ambiental, donde ciertos proyectos se evalúan antes de construirse, con participación ciudadana. La <b>Ley 20.283</b> exige un plan de manejo aprobado por CONAF para cortar bosque nativo. Y el belloto del norte está declarado <b>Monumento Natural</b>.', opciones: [{ dice: 'Entiendo', va: 'menu' }] },
  como: { texto: 'Tres partes. <b>VISTOS</b>: el resumen del caso. <b>CONSIDERANDO</b>: se pesan los argumentos, cuáles se acogen, cuáles se desestiman y por qué. <b>SE RESUELVE</b>: la decisión. Un buen fallo responde a los <i>mejores</i> argumentos de quien pierde, no a los peores.', opciones: [{ dice: 'Entiendo', va: 'menu' }] },
  final: { texto: 'Tu sentencia quedó en el expediente de la causa. Recuerda: este tribunal no premia un veredicto, premia <b>escuchar y fundamentar</b>. Gracias por tu trabajo.',
    opciones: [{ dice: 'Ver mi sentencia', accion: 'misionVerSentencia' }, cerrar('Gracias, ministra')] }
} };

/* ------------------------------------------------------------ acciones */
M.acciones = M.acciones || {};
M.acciones.misionIrPizarron = function () { irA('pizarron'); };
M.acciones.misionExpediente = function () { abrirExpediente(); };
M.acciones.misionSentencia  = function () { est.tribunal = true; guardar(); actualizarHUD(); abrirSentencia(); };
M.acciones.misionVerSentencia = function () { mostrarSentenciaFinal(); };

/* ------------------------------------------------------------ envoltorio de MUNDO.hablar */
var hablarMotor = MUNDO.hablar;
var cierreHasta = 0;
var MI_DIALOGO = { rosa: 1, aurelio: 1, matias: 1, daniela: 1, ministra: 1 };
function dialogoVisible() { var d = document.getElementById('dialogo'); return !!(d && d.classList.contains('visible')); }
function overlayAbierto() { return !!document.querySelector('.mbq-capa.abierta'); }

MUNDO.hablar = function (id, nodo) {
  if (MI_DIALOGO[id] && !nodo) {
    // la mirada (cursor fuse) re-dispara el clic: no reiniciar una conversación en curso
    if (dialogoVisible() || overlayAbierto() || Date.now() < cierreHasta) return;
    if (!est.aceptada && id !== 'ministra') { hablarMotor('aun_no'); return; }
    if (id === 'ministra') {
      if (!est.aceptada) { hablarMotor('aun_no'); return; }
      if (!(grupoListo('c') && grupoListo('i'))) { hablarMotor('ministra_cerrado'); return; }
      if (est.sentencia) { hablarMotor('ministra', 'final'); return; }
    }
  }
  hablarMotor(id, nodo);
  var D = M.dialogos[id]; if (!D) return;
  var n = D.nodos[nodo || D.inicio]; if (!n) return;
  if (MI_DIALOGO[id] && !est.hablados[id]) { est.hablados[id] = true; sumar(id === 'ministra' ? 0 : 5, null); }
  if (n.arg && !est.args[n.arg]) { est.args[n.arg] = Date.now(); sumar(2, '📁 Nuevo argumento: «' + ARGS[n.arg].t + '»'); }
  if (n.contra && !est.contras[n.contra]) { est.contras[n.contra] = Date.now(); sumar(3, '🔥 Pregunta incisiva: +3'); }
  guardar(); actualizarHUD(); refrescarMarcas();
  // marca ✓ en las preguntas ya hechas
  var bots = document.querySelectorAll('#dialogo .ops button');
  (n.opciones || []).forEach(function (op, i) {
    var dest = op.va && D.nodos[op.va];
    if (dest && bots[i] && ((dest.arg && est.args[dest.arg]) || (dest.contra && est.contras[dest.contra])))
      bots[i].textContent = '✓ ' + op.dice.replace(/^🔥 /, '');
  });
};
var callarMotor = MUNDO.callar;
MUNDO.callar = function () { cierreHasta = Date.now() + 1800; callarMotor(); };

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
'.mbq-envio{margin-top:16px;padding:12px;border-radius:10px;background:#eef6ec;border:1px solid #b9d6b2;display:grid;gap:6px}',
'.mbq-envio button{background:#2f6b45;color:#fff;border:0;border-radius:9px;padding:11px;font-weight:800;font-size:15px}',
'.mbq-envio span{font-size:13px;color:#2f4a3c}',
'.mbq-fila button{flex:1;min-width:140px;border:1px solid #cfc4aa;background:#fff;border-radius:9px;padding:10px;font-weight:700}',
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
  { sec: 'Cultura', pin: '#8a5ab0', r: '-.6deg', t: 'Fiesta del coquito en el palmar', p: 'Música, juegos y charla sobre la palma chilena, la palmera que crece más al sur del mundo.' }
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
    est.aceptada = true; est.inicio = Date.now(); sumar(5, '⚖️ Caso ' + ROL + ' aceptado. Ve a la junta de vecinos.');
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
  h += '</ul><div class="mbq-fila">' +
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
  L.push(n + '. Fundamentos: ' + s.fundamentos.trim());
  L.push('');
  L.push('SE RESUELVE: ' + RESOL[s.resol].t + '.');
  if (s.resol === 'condiciones') L.push('Condiciones: ' + s.condiciones.trim());
  L.push('');
  L.push('REFLEXIÓN PERSONAL: ' + s.reflexion.trim());
  return L.join('\n');
}
function puntajeSentencia(s) {
  var ev = evaluar(s);
  var p = 0;
  p += Math.min(ev.pc, 4) * 2 + Math.min(ev.pi, 4) * 2;        // hasta 16: ponderar ambas partes
  p += Math.min(10, Math.round(palabras(s.fundamentos) / 12)); // hasta 10: fundamentos
  p += Math.min(8, Math.round(palabras(s.reflexion) / 8));     // hasta 8: reflexión
  p += s.resol ? 4 : 0;
  return p;
}
function rango(p) {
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
    ' El puntaje premia escuchar y fundamentar, no el veredicto.</p>' +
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
    '<div class="cuerpo"><div class="barra"><div id="mbq-barra"></div></div><ol id="mbq-pasos"></ol><div class="dist" id="mbq-dist"></div>' +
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
    f.partes.push({ g: c.geometry, c: COLOR(c.userData.fundir), m: c.matrix.clone() });
    quitar.push(c);
  });
  quitar.forEach(function (c) { g.remove(c); });
  if (f.partes.length) g.add(f.malla());
  return g;
}
function texCanvas(dibujar, w, h) { return MUNDO.bq.texCanvas(dibujar, w, h); }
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
  [-1.9, 1.9].forEach(function (x) { g.add(malla(new THREE.BoxGeometry(0.16, 2.9, 0.16), '#6b4a2e', x, 1.45, 0)); });
  g.add(malla(new THREE.BoxGeometry(4.1, 0.18, 0.5), '#5a3c22', 0, 2.95, 0.08)); // techito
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
  g.add(malla(new THREE.BoxGeometry(3.7, 1.8, 0.1), '#5a3c22', 0, 1.85, 0));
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
  [-2.6, 2.6].forEach(function (x) { g.add(malla(new THREE.CylinderGeometry(0.06, 0.07, 3, 6), '#7a5a3a', x, 1.5, -1.6)); });
  var l = lienzo('EL BOSQUE ES AGUA', 'NO AL LOTEO · Comité APR Quebrada Alta', '#f4efe2', '#9c2b2b', 5.1, 1.27);
  l.position.set(0, 2.15, -1.6); g.add(l);
  // mesa con mantel y termo
  g.add(malla(new THREE.BoxGeometry(2, 0.08, 0.9), '#2f6b45', 0, 0.82, 0));
  [-0.9, 0.9].forEach(function (x) { [-0.38, 0.38].forEach(function (z) { g.add(malla(new THREE.BoxGeometry(0.06, 0.8, 0.06), '#5a4632', x, 0.4, z)); }); });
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
  g.add(malla(new THREE.BoxGeometry(4, 0.25, 1.6), '#6b4a2e', 0, 0.12, -1.2));
  g.add(malla(new THREE.BoxGeometry(2.6, 0.9, 0.7), '#4a3423', 0, 0.7, -0.1));
  g.add(malla(new THREE.BoxGeometry(2.7, 0.05, 0.8), '#1f3d34', 0, 1.17, -0.1));
  g.add(malla(new THREE.BoxGeometry(0.35, 0.04, 0.26), '#f2ece0', -0.6, 1.21, -0.1));
  g.add(malla(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), '#3a2a1e', 0.7, 1.3, -0.1)); // mazo (mango)
  var mazo = malla(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), '#5a3c22', 0.7, 1.42, -0.1); mazo.rotation.z = Math.PI / 2; g.add(mazo);
  // bancas del público
  [1.6, 2.6].forEach(function (z) {
    g.add(malla(new THREE.BoxGeometry(3, 0.08, 0.4), '#7a5a3a', 0, 0.45, z));
    [-1.3, 1.3].forEach(function (x) { g.add(malla(new THREE.BoxGeometry(0.08, 0.45, 0.35), '#5a3c22', x, 0.22, z)); });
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
  cands.forEach(function (c) {
    // a la ministra se le habla desde el público (está detrás de la mesa)
    var d = Math.hypot(pos.x - c.x, pos.z - c.z) - (c.id === 'ministra' ? 4 : 0);
    if (d < dmin) { dmin = d; mejor = c; }
  });
  var b = document.getElementById('mbq-accion');
  if (b) {
    var ver = mejor && !overlayAbierto() && !dialogoVisible();
    b.style.display = ver ? 'block' : 'none';
    if (ver && cercano !== mejor.id) { b.textContent = mejor.txt; }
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
  // marcas que flotan
  var t = performance.now() / 1000;
  Object.keys(marcaObjs).forEach(function (k) { var s = marcaObjs[k]; if (s) s.position.y = s.userData.base + Math.sin(t * 2 + k.length) * 0.08; });
}
function accionCercana() {
  if (!cercano) return;
  if (cercano === 'pizarron') abrirPizarron();
  else { cierreHasta = 0; MUNDO.hablar(cercano); }
}

/* ------------------------------------------------------------ arranque */
function clicEscena(ev) {
  var e = ev.detail && ev.detail.intersectedEl;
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
  var mio = obj.dataset.mision || MI_DIALOGO[obj.dataset.dialogo];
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
MUNDO.mision = { estado: function () { return est; }, ir: irA, DIST_LLEGADA: DIST_LLEGADA, RADIO_HABLAR: RADIO_HABLAR, posNpc: posNpc, pizarron: abrirPizarron, expediente: abrirExpediente, sentencia: abrirSentencia };
})();
