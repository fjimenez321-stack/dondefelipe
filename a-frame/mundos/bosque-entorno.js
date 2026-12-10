/* =============================================================================
   ENTORNO del Bosque esclerófilo (dic 2026)
   -----------------------------------------------------------------------------
   Lo que el modo sin legado no dibujaba y el mapa ampliado necesitaba:
     · Laguna de la quebrada (agua, orilla de barro, juncos y piedras)
     · Palmar de palma chilena
     · Villa Quebrada Alta (casas, estanque del APR, cercos y huerta)
     · Mirador de la brigada
     · Faena de la inmobiliaria (loteo estacado, tocones, troncos, retroexcavadora)

   RENDIMIENTO: cada conjunto se FUNDE en una sola malla con colores por vértice
   (MUNDO.bq.Fundidor). Cientos de piezas = una llamada de dibujo. Así anda en
   celular. También deja MUNDO.bq con utilidades para la misión.

   Se carga desde bosque.js (extras) ANTES de MUNDO.iniciar: alcanza a declarar
   los «claros» (M.claros) donde el motor no siembra árboles.
   ============================================================================= */
(function () {
'use strict';
var M = window.MUNDOS && window.MUNDOS.bosque;
if (!M || !window.MUNDO) return;

var MOVIL = !!(AFRAME.utils.device.isMobile && AFRAME.utils.device.isMobile());

/* ------------------------------------------------------------ lugares
   Compartidos con la misión (mision-bosque.js). giro = hacia dónde mira el
   frente del lugar (desde dónde llega el jugador).                            */
var LUG = {
  pizarron:     { x: 3,   z: 55,  giro: 0,   nombre: 'Pizarrón de noticias' },
  tribunal:     { x: -46, z: 44,  giro: 40,  nombre: 'Audiencia del Tribunal Ambiental' },
  comunidad:    { x: -62, z: -72, giro: 30,  nombre: 'Junta de vecinos' },
  inmobiliaria: { x: 86,  z: -2,  giro: -55, nombre: 'Sala de ventas' },
  laguna:       { x: -30, z: 20,  nombre: 'Laguna de la quebrada', a: 34, l: 20 },
  villa:        { x: -64, z: -76, nombre: 'Villa Quebrada Alta' },
  mirador:      { x: 30,  z: -26, nombre: 'Mirador de la brigada' },
  faena:        { x: 95,  z: -24, nombre: 'Loteo «Altos del Quillay»' }
};

// Claros: el motor no siembra árboles aquí (mundo.js · enClaro)
M.claros = (M.claros || []).concat([
  { x: LUG.pizarron.x, z: LUG.pizarron.z, r: 7 },
  { x: LUG.tribunal.x, z: LUG.tribunal.z, r: 10 },
  { x: LUG.comunidad.x, z: LUG.comunidad.z, r: 9 },
  { x: LUG.inmobiliaria.x, z: LUG.inmobiliaria.z, r: 10 },
  { x: LUG.laguna.x, z: LUG.laguna.z, r: 21 },
  { x: LUG.villa.x, z: LUG.villa.z, r: 22 },
  { x: LUG.mirador.x, z: LUG.mirador.z, r: 6 },
  { x: LUG.faena.x, z: LUG.faena.z, r: 22 }
]);
M.vistas = M.vistas || {};
M.vistas.laguna  = { etiqueta: 'Laguna de la quebrada', pos: '-30 1.9 38', pitch: -6, yaw: 0 };
M.vistas.villa   = { etiqueta: 'Villa Quebrada Alta',   pos: '-48 1.9 -56', pitch: -2, yaw: 140 };
M.vistas.mirador = { etiqueta: 'Mirador de la brigada', pos: '30 1.9 -18', pitch: 10, yaw: 180 };
M.vistas.faena   = { etiqueta: 'Loteo de la inmobiliaria', pos: '76 1.9 -8', pitch: -4, yaw: -110 };

/* ------------------------------------------------------------ utilidades */
var rayo = null;
function sueloEn(x, z) {
  if (!rayo) rayo = new THREE.Raycaster();
  rayo.set(new THREE.Vector3(x, 80, z), new THREE.Vector3(0, -1, 0));
  var mallas = [];
  document.querySelectorAll('.suelo').forEach(function (e) { if (e.object3D) mallas.push(e.object3D); });
  var g = rayo.intersectObjects(mallas, true);
  return g.length ? g[0].point.y : null;
}
function y0(x, z) { var y = sueloEn(x, z); return y == null ? 0 : y; }

// Azar con semilla: el entorno es igual en todos los equipos (y en «Con mi curso»)
var semilla = 20261210;
function azar(a, b) { semilla = (semilla * 16807) % 2147483647; return a + (b - a) * ((semilla - 1) / 2147483646); }

var GEO = {
  caja: new THREE.BoxGeometry(1, 1, 1),
  cil: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cil6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6),
  cono: new THREE.ConeGeometry(0.5, 1, 8),
  cerro: new THREE.ConeGeometry(0.5, 1, 11, 2),
  cono4: new THREE.ConeGeometry(0.5, 1, 4),
  esfera: new THREE.SphereGeometry(0.5, 8, 6),
  roca: new THREE.DodecahedronGeometry(0.5, 0),
  hoja: (function () { var g = new THREE.ConeGeometry(0.5, 1, 3); g.translate(0, 0.5, 0); return g; })()
};

/* Fundidor: junta muchas piezas en UNA malla con color por vértice.
   f.base(x, y, z, giroGrados) fija el origen local; f.p(geo, color, x,y,z, sx,sy,sz, rx,ry,rz). */
function Fundidor() { this.partes = []; this.B = new THREE.Matrix4(); }
Fundidor.prototype.base = function (x, y, z, giro) {
  this.B.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (giro || 0) * Math.PI / 180, 0)), new THREE.Vector3(1, 1, 1));
  return this;
};
var _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
// orden YXZ: primero se inclina la pieza y después se gira
Fundidor.prototype.p = function (geo, color, x, y, z, sx, sy, sz, rx, ry, rz) {
  var m = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx || 0, ry || 0, rz || 0, 'YXZ')), _s.set(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz));
  this.partes.push({ g: geo, c: color, m: new THREE.Matrix4().multiplyMatrices(this.B, m) });
  return this;
};
// color: '#hex' (color plano) o T('pino', '#tinte') (textura PBR de MUNDO.texturas, teñida)
function T(id, tinte) { return { t: id, c: tinte || '#ffffff' }; }
function normalizar(c) {
  if (c && c.isColor) return { t: '', c: c };
  if (c && typeof c === 'object') return { t: (window.MUNDO.texturas && c.t) || '', c: new THREE.Color(c.c || '#ffffff') };
  return { t: '', c: new THREE.Color(c) };
}
// Devuelve UN grupo con una malla por material: los colores planos van juntos (1 malla)
// y cada textura usada suma una malla más. Sigue siendo una llamada de dibujo por material.
Fundidor.prototype.malla = function (opts) {
  var grupos = {};
  this.partes.forEach(function (p) {
    var n = normalizar(p.c);
    (grupos[n.t] = grupos[n.t] || []).push({ g: p.g, c: n.c, m: p.m });
  });
  var raizM = new THREE.Group();
  Object.keys(grupos).forEach(function (t) {
    var lista = [], total = 0;
    grupos[t].forEach(function (p) { var g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); g.applyMatrix4(p.m); lista.push({ g: g, c: p.c }); total += g.attributes.position.count; });
    var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), o = 0;
    lista.forEach(function (it) {
      var P = it.g.attributes.position.array, N = it.g.attributes.normal.array, n = it.g.attributes.position.count;
      pos.set(P, o * 3); nor.set(N, o * 3);
      for (var i = 0; i < n; i++) { col[(o + i) * 3] = it.c.r; col[(o + i) * 3 + 1] = it.c.g; col[(o + i) * 3 + 2] = it.c.b; }
      o += n; it.g.dispose();
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeBoundingSphere();
    var mat;
    if (t) {
      var C = MUNDO.texturas.CATALOGO[t] || {};
      MUNDO.texturas.uvMundo(geo, C.escala, C.rotar);
      mat = MUNDO.texturas.material(t, { vertexColors: true, flatShading: true });
    } else {
      mat = new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0 }, opts || {}));
    }
    var malla = new THREE.Mesh(geo, mat);
    malla.raycast = function () {};          // decorado: no participa del cursor
    malla.matrixAutoUpdate = false; malla.updateMatrix();
    raizM.add(malla);
  });
  return raizM;
};

function texCanvas(dibujar, w, h) {
  if (MOVIL) { w = Math.round(w * 0.6); h = Math.round(h * 0.6); }
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  var g = cv.getContext('2d');
  if (MOVIL) g.scale(0.6, 0.6);
  dibujar(g, MOVIL ? w / 0.6 : w, MOVIL ? h / 0.6 : h);
  var t = new THREE.CanvasTexture(cv);
  if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function rotuloSprite(t1, t2, color) {
  var tex = texCanvas(function (g, w, h) {
    g.fillStyle = 'rgba(14,24,22,.78)';
    if (g.roundRect) { g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill(); } else g.fillRect(4, 4, w - 8, h - 8);
    g.fillStyle = color || '#e6b455'; g.fillRect(4, h - 14, w - 8, 6);
    g.textAlign = 'center'; g.fillStyle = '#f2ece0';
    var ajusta = function (txt, peso, tam) { do { g.font = peso + ' ' + tam + 'px system-ui,sans-serif'; tam -= 2; } while (g.measureText(txt).width > w - 40 && tam > 14); };
    ajusta(t1, 700, 46); g.fillText(t1, w / 2, t2 ? 62 : 84);
    if (t2) { ajusta(t2, 500, 30); g.fillStyle = 'rgba(242,236,224,.8)'; g.fillText(t2, w / 2, 108); }
  }, 640, 140);
  var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(2.9, 0.64, 1);
  s.raycast = function () {};   // el raycaster de A-Frame no da cámara: un sprite tocable rompe el cuadro
  return s;
}

MUNDO.bq = { LUG: LUG, MOVIL: MOVIL, sueloEn: sueloEn, y0: y0, Fundidor: Fundidor, T: T, GEO: GEO, texCanvas: texCanvas, rotuloSprite: rotuloSprite, azar: azar };

/* ------------------------------------------------------------ piezas */
function casita(f, x, z, giro, muro, techo) {
  var y = y0(x, z);
  f.base(x, y, z, giro);
  f.p(GEO.caja, T('piedra', '#d8d2c6'), 0, 0.15, 0, 6.4, 0.3, 4.6);                        // radier
  f.p(GEO.caja, muro, 0, 1.45, 0, 6, 2.6, 4.2);                               // muros de adobe
  f.p(GEO.cono4, techo, 0, 3.35, 0, 8.6, 1.4, 6.2, 0, Math.PI / 4, 0);        // techo de 4 aguas
  f.p(GEO.caja, T('nogal'), 0, 1.1, 2.12, 1, 2, 0.08);                         // puerta
  f.p(GEO.caja, '#9fc3d6', -1.9, 1.6, 2.12, 1, 0.8, 0.06);                    // ventanas
  f.p(GEO.caja, '#9fc3d6', 1.9, 1.6, 2.12, 1, 0.8, 0.06);
  f.p(GEO.caja, T('rustica'), 0, 2.5, 2.9, 6.4, 0.12, 1.6);                      // alero del corredor
  [-2.9, 2.9].forEach(function (px) { f.p(GEO.cil6, T('rustica'), px, 1.25, 3.5, 0.14, 2.5, 0.14); });
  MUNDO.chocaCaja(x, z, 6.6, 4.6, y, y + 4, giro);
}

function construirLaguna() {
  var L = LUG.laguna, y = y0(L.x, L.z) - 0.05;
  var A = L.a / 2, B = L.l / 2;
  var orilla = new Fundidor().base(L.x, y, L.z, 0);
  orilla.p(GEO.cil, T('musgo', '#a39a78'), 0, -0.05, 0, L.a + 3, 0.2, L.l + 3);           // barro de la orilla
  orilla.p(GEO.cil, '#7a6a4c', 0, -0.02, 0, L.a + 5.5, 0.12, L.l + 5.5);       // marca de la orilla antigua (sequía)
  var nR = MOVIL ? 22 : 34;
  for (var i = 0; i < nR; i++) {
    var a = i / nR * 6.2832 + azar(-0.08, 0.08), rr = azar(0.96, 1.08);
    orilla.p(GEO.roca, azar(0, 1) < 0.5 ? T('piedra') : T('piedra', '#d6cfc0'), Math.cos(a) * A * rr, 0.1, Math.sin(a) * B * rr,
             azar(0.5, 1.2), azar(0.3, 0.7), azar(0.5, 1.1), 0, azar(0, 6), 0);
  }
  var nJ = MOVIL ? 26 : 50;                                                    // juncos y totoras
  for (var j = 0; j < nJ; j++) {
    var aj = azar(0, 6.2832), rj = azar(0.82, 1.02), alt = azar(0.9, 2.1);
    var jx = Math.cos(aj) * A * rj, jz = Math.sin(aj) * B * rj;
    for (var k = 0; k < 4; k++)
      orilla.p(GEO.cil6, k % 2 ? '#5f7a44' : '#6f8a4e', jx + azar(-0.3, 0.3), alt / 2, jz + azar(-0.3, 0.3), 0.05, alt, 0.05, azar(-0.15, 0.15), 0, azar(-0.15, 0.15));
    if (azar(0, 1) < 0.4) orilla.p(GEO.cil6, '#6b4a2e', jx, alt + 0.15, jz, 0.09, 0.3, 0.09);   // espiga de totora
  }
  // muelle de madera
  orilla.p(GEO.caja, T('rustica'), 0, 0.35, B - 1.5, 2, 0.12, 7);
  [-0.9, 0.9].forEach(function (px) { [B - 4.5, B - 1, B + 1.8].forEach(function (pz) { orilla.p(GEO.cil6, T('corteza'), px, 0.1, pz, 0.14, 0.9, 0.14); }); });
  raiz.add(orilla.malla());

  // agua: elipse lisa y brillante (una sola malla, sin texturas)
  var agua = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#3f6b74'), roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.88 }));
  agua.rotation.x = -Math.PI / 2; agua.scale.set(L.a, L.l, 1);
  agua.position.set(L.x, y + 0.12, L.z); agua.raycast = function () {};
  raiz.add(agua);
  var claro = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#5d9399'), roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.55, depthWrite: false }));
  claro.rotation.x = -Math.PI / 2; claro.scale.set(L.a * 0.6, L.l * 0.6, 1);
  claro.position.set(L.x, y + 0.14, L.z); claro.raycast = function () {};
  raiz.add(claro);
  agua.userData.anim = true;
  aguaAnim = claro;
  // no se camina sobre el agua: tres cilindros cubren la elipse
  [-0.55, 0, 0.55].forEach(function (k) { MUNDO.chocaCilindro(L.x + k * A, L.z, B * (k ? 0.72 : 0.95), y - 1, y + 3); });
  var r = rotuloSprite('Laguna de la quebrada', 'La marca clara es la orilla antigua', '#5aa9c9');
  r.position.set(L.x, y + 4.2, L.z + B + 3); raiz.add(r);
}

function construirPalmar() {
  // palma chilena: tronco grueso y gris (más ancho al medio) + corona de hojas largas
  var f = new Fundidor(), n = MOVIL ? 18 : 36, hechos = 0, intentos = 0;
  while (hechos < n && intentos < n * 6) {
    intentos++;
    var x = azar(-100, 100), z = azar(35, 51);
    if (MUNDO.enClaro && MUNDO.enClaro(x, z)) continue;
    if (Math.abs(x) < 6 && z > 50) continue;
    var y = y0(x, z), joven = azar(0, 1) < 0.18, alto = joven ? azar(1.2, 2.4) : azar(8, 12.5), g = azar(0, 6.28);
    f.base(x, y, z, g * 57.3);
    if (!joven) {
      f.p(GEO.cil, T('corteza', '#cfcac0'), 0, alto * 0.3, 0, 1.05, alto * 0.6, 1.05);
      f.p(GEO.cil, T('corteza', '#bdb8ae'), 0, alto * 0.75, 0, 0.92, alto * 0.32, 0.92);
      f.p(GEO.esfera, T('corteza', '#b09a78'), 0, alto * 0.93, 0, 1.1, 0.7, 1.1);           // base de las hojas (y coquitos)
      MUNDO.chocaCilindro(x, z, 0.55, y, y + alto);
    }
    // corona: hojas largas en dos tramos (suben y luego cuelgan), como la palma chilena
    var nh = joven ? 8 : (MOVIL ? 14 : 20), base = joven ? 0.1 : alto * 0.97;
    for (var h = 0; h < nh; h++) {
      var a = h / nh * 6.2832 + azar(-0.12, 0.12), col = h % 3 ? '#5f7a44' : '#7b8f52';
      if (joven) { f.p(GEO.hoja, col, 0, base, 0, 0.5, azar(1.4, 2), 0.05, azar(0.3, 0.7), a, 0); continue; }
      var c1 = azar(0.75, 1.15), l1 = azar(2, 2.6), l2 = azar(2.2, 3);
      f.p(GEO.hoja, col, 0, base, 0, 0.75, l1, 0.06, c1, a, 0);
      // segundo tramo: parte donde termina el primero y cae hacia afuera
      var ex = Math.sin(a) * Math.sin(c1) * l1, ez = Math.cos(a) * Math.sin(c1) * l1, ey = Math.cos(c1) * l1;
      f.p(GEO.hoja, col, ex, base + ey, ez, 0.65, l2, 0.05, c1 + azar(0.7, 1.1), a, 0);
    }
    hechos++;
  }
  raiz.add(f.malla());
}

function construirVilla() {
  var f = new Fundidor(), V = LUG.villa;
  casita(f, V.x - 14, V.z + 8, 160, '#d8c8a8', '#8a4a32');
  casita(f, V.x + 12, V.z - 9, 200, '#cfc0a0', '#7a5a3a');
  casita(f, V.x - 12, V.z - 12, 130, '#e2d6bc', '#8a4a32');
  casita(f, V.x + 10, V.z + 14, 215, '#d4c09a', '#6b4a3a');
  // estanque del APR sobre torre (el agua de toda la comunidad)
  var ex = V.x - 2, ez = V.z + 18, ey = y0(ex, ez);
  f.base(ex, ey, ez, 0);
  [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(function (p) { f.p(GEO.caja, '#7a7f86', p[0], 3.5, p[1], 0.22, 7, 0.22); });
  f.p(GEO.caja, '#8a8f96', 0, 3.5, 0, 3, 0.15, 0.15, 0, 0, 0.6); f.p(GEO.caja, '#8a8f96', 0, 3.5, 0, 0.15, 0.15, 3, 0.6, 0, 0);
  f.p(GEO.caja, '#5d636b', 0, 7.1, 0, 3.6, 0.2, 3.6);
  f.p(GEO.cil, '#3c7aa0', 0, 8.6, 0, 4, 2.8, 4);
  f.p(GEO.cono, '#2f6585', 0, 10.3, 0, 4.2, 0.7, 4.2);
  f.p(GEO.caja, '#f2ece0', 0, 8.6, 2.02, 2.6, 0.7, 0.05);                      // franja blanca (APR)
  MUNDO.chocaCaja(ex, ez, 3.4, 3.4, ey, ey + 7);
  // cercos de palos y alambre alrededor de la villa
  for (var i = 0; i < 36; i++) {
    var a = i / 36 * 6.2832, cx = V.x + Math.cos(a) * 21, cz = V.z + Math.sin(a) * 21;
    if (a > 0.1 && a < 1.0) continue;                                           // portón hacia el bosque
    var cy = y0(cx, cz);
    f.base(cx, cy, cz, -a * 57.3);
    f.p(GEO.cil6, T('corteza'), 0, 0.6, 0, 0.12, 1.2, 0.12);
    f.p(GEO.caja, '#8a7a62', 0, 0.9, 1.8, 0.04, 0.04, 3.7);
    f.p(GEO.caja, '#8a7a62', 0, 0.5, 1.8, 0.04, 0.04, 3.7);
  }
  // huerta con camellones y bidones de agua (agua por turnos)
  var hx = V.x + 14, hz = V.z + 2, hy = y0(hx, hz);
  f.base(hx, hy, hz, 20);
  for (var c = 0; c < 5; c++) {
    f.p(GEO.caja, '#5a4630', -3 + c * 1.5, 0.15, 0, 0.9, 0.3, 6);
    for (var m = 0; m < 5; m++) f.p(GEO.esfera, m % 2 ? '#4f7a3c' : '#6f9a4a', -3 + c * 1.5, 0.45, -2.4 + m * 1.2, 0.6, 0.45, 0.6);
  }
  [[4, -2], [4.5, -1.2], [4.2, 0]].forEach(function (p) { f.p(GEO.cil, '#4f8fb0', p[0], 0.35, p[1], 0.5, 0.7, 0.5); });
  raiz.add(f.malla());
  var r = rotuloSprite('Villa Quebrada Alta', 'La comunidad que vive del bosque', '#8fb96a');
  r.position.set(V.x - 2, y0(V.x, V.z) + 13, V.z + 18); raiz.add(r);
}

function construirMirador() {
  var f = new Fundidor(), P = LUG.mirador, y = y0(P.x, P.z);
  f.base(P.x, y, P.z, 15);
  [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(function (p) { f.p(GEO.cil6, T('corteza'), p[0], 3.6, p[1], 0.24, 7.2, 0.24); });
  [1.5, 4].forEach(function (h) {
    f.p(GEO.caja, T('rustica'), 0, h, -1.3, 2.8, 0.1, 0.1, 0, 0, 0.7); f.p(GEO.caja, T('rustica'), 0, h, 1.3, 2.8, 0.1, 0.1, 0, 0, -0.7);
    f.p(GEO.caja, T('rustica'), -1.3, h, 0, 0.1, 0.1, 2.8, 0.7, 0, 0); f.p(GEO.caja, T('rustica'), 1.3, h, 0, 0.1, 0.1, 2.8, -0.7, 0, 0);
  });
  f.p(GEO.caja, T('rustica'), 0, 7.2, 0, 3.6, 0.15, 3.6);
  f.p(GEO.caja, T('pino'), 0, 7.7, 1.75, 3.6, 0.9, 0.08); f.p(GEO.caja, T('pino'), 0, 7.7, -1.75, 3.6, 0.9, 0.08);
  f.p(GEO.caja, T('pino'), 1.75, 7.7, 0, 0.08, 0.9, 3.6); f.p(GEO.caja, T('pino'), -1.75, 7.7, 0, 0.08, 0.9, 3.6);
  [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]].forEach(function (p) { f.p(GEO.cil6, T('corteza'), p[0], 8.6, p[1], 0.12, 2.6, 0.12); });
  f.p(GEO.cono4, '#a23b2a', 0, 10.3, 0, 5.4, 1.4, 5.4, 0, Math.PI / 4, 0);
  f.p(GEO.caja, '#c94b3a', 1.9, 9.4, 0, 0.05, 0.6, 1, 0, 0, 0);                // bandera de alerta
  for (var e = 0; e < 12; e++) f.p(GEO.caja, T('rustica'), 1.9, 0.3 + e * 0.6, 0, 0.6, 0.06, 0.25); // escalera
  f.p(GEO.caja, T('rustica'), 2.1, 3.6, 0.3, 0.06, 7.2, 0.06); f.p(GEO.caja, T('rustica'), 2.1, 3.6, -0.3, 0.06, 7.2, 0.06);
  MUNDO.chocaCaja(P.x, P.z, 3, 3, y, y + 7, 15);
  raiz.add(f.malla());
  var r = rotuloSprite('Mirador de la brigada', 'Vigilancia de incendios en verano', '#e6b455');
  r.position.set(P.x, y + 12.2, P.z); raiz.add(r);
}

function construirFaena() {
  var f = new Fundidor(), P = LUG.faena;
  // estacas con cinta naranja marcando el loteo (rectángulo de 34 × 26 m)
  var w = 34, l = 26;
  for (var i = 0; i <= 40; i++) {
    var t = i / 40 * 2 * (w + l), sx, sz;
    if (t < w) { sx = -w / 2 + t; sz = -l / 2; } else if (t < w + l) { sx = w / 2; sz = -l / 2 + (t - w); }
    else if (t < 2 * w + l) { sx = w / 2 - (t - w - l); sz = l / 2; } else { sx = -w / 2; sz = l / 2 - (t - 2 * w - l); }
    var x = P.x + sx, z = P.z + sz, y = y0(x, z);
    f.base(x, y, z, 0);
    f.p(GEO.caja, '#d9c49a', 0, 0.5, 0, 0.06, 1, 0.06);
    f.p(GEO.caja, '#ff6a1a', 0, 0.9, 0, 0.24, 0.07, 0.03);
  }
  // tocones de árboles ya cortados, troncos apilados y aserrín
  var nT = MOVIL ? 12 : 20;
  for (var k = 0; k < nT; k++) {
    var tx = P.x + azar(-w / 2 + 2, w / 2 - 2), tz = P.z + azar(-l / 2 + 2, l / 2 - 2), ty = y0(tx, tz), r = azar(0.25, 0.5);
    f.base(tx, ty, tz, azar(0, 360));
    f.p(GEO.cil, T('corteza'), 0, 0.2, 0, r * 2, 0.45, r * 2);
    f.p(GEO.cil, T('pino'), 0, 0.43, 0, r * 1.7, 0.02, r * 1.7);
    f.p(GEO.cil, '#cdb27a', 0, 0.02, 0, r * 4, 0.04, r * 4);
  }
  var px = P.x - 9, pz = P.z + 6, py = y0(px, pz);
  f.base(px, py, pz, 70);
  for (var c = 0; c < 3; c++) for (var j = 0; j < 4 - c; j++)
    f.p(GEO.cil, T('corteza'), -1.2 + j * 0.8 + c * 0.4, 0.35 + c * 0.62, 0, 0.7, 4.2, 0.7, Math.PI / 2, 0, 0);
  MUNDO.chocaCaja(px, pz, 4.4, 3, py, py + 2, 70);
  // retroexcavadora
  var rx = P.x + 6, rz = P.z + 2, ry = y0(rx, rz);
  f.base(rx, ry, rz, -30);
  f.p(GEO.caja, '#2a2a2a', 0, 0.5, 0, 2.4, 0.6, 3.8);                          // orugas / chasis
  f.p(GEO.caja, '#f2b01e', 0, 1.35, 0.2, 2.2, 1.1, 2.6);
  f.p(GEO.caja, '#f2b01e', 0.3, 2.35, -0.4, 1.5, 1.2, 1.5);
  f.p(GEO.caja, '#9fc3d6', 0.3, 2.45, 0.37, 1.3, 0.8, 0.05);
  f.p(GEO.caja, '#f2b01e', 0, 2.2, 2.4, 0.35, 0.35, 2.6, -0.5, 0, 0);          // brazo
  f.p(GEO.caja, '#f2b01e', 0, 1.6, 3.9, 0.3, 0.3, 1.6, 0.9, 0, 0);
  f.p(GEO.caja, '#6a6a6a', 0, 0.6, 4.4, 1.2, 0.7, 0.6);                         // pala
  f.p(GEO.caja, '#f2b01e', 0, 0.9, -2.4, 2.4, 0.5, 0.5);
  MUNDO.chocaCaja(rx, rz, 2.6, 5, ry, ry + 3, -30);
  raiz.add(f.malla());
  var rr = rotuloSprite('Loteo «Altos del Quillay»', '38 hectáreas por talar · 420 casas', '#ff8a3a');
  rr.position.set(P.x, y0(P.x, P.z) + 5.5, P.z); raiz.add(rr);
}

/* Horizonte: con el mapa ampliado el borde del terreno quedaba a la vista (franja
   negra y cielo). Un suelo exterior y un anillo de cerros (una sola malla) lo cierran:
   la niebla los funde con el cielo como una cordillera lejana.                     */
function construirHorizonte() {
  var A = (M.ancho || 240) / 2, zN = 72, zS = -98;
  M.franjas.forEach(function (fr) { zN = Math.max(zN, fr.z[0] + 2); zS = Math.min(zS, fr.z[1] - 2); });
  var suelo = new THREE.Mesh(new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({ color: new THREE.Color('#5c4d36'), roughness: 1 }));   // tono del terreno
  suelo.rotation.x = -Math.PI / 2; suelo.position.set(0, -0.45, (zN + zS) / 2);
  suelo.raycast = function () {}; raiz.add(suelo);
  var f = new Fundidor(), tonos = ['#5d6a3e', '#4f5c36', '#6b6a44', '#55613b', '#706a4a'];
  function cerro(x, z, r, h) {
    f.base(x, -0.8, z, azar(0, 360));
    f.p(GEO.cerro, tonos[Math.floor(azar(0, tonos.length))], 0, h / 2, 0, r * 2, h, r * 2 * azar(0.8, 1.2));
  }
  var paso = MOVIL ? 26 : 18;
  for (var x = -A - 30; x <= A + 30; x += paso) {
    cerro(x + azar(-5, 5), zS - azar(30, 44), azar(20, 32), azar(7, 16));
    cerro(x + azar(-5, 5), zN + azar(30, 44), azar(20, 32), azar(6, 14));
    if (!MOVIL) { cerro(x + azar(-8, 8), zS - azar(70, 95), azar(32, 48), azar(18, 34)); cerro(x + azar(-8, 8), zN + azar(65, 90), azar(30, 44), azar(14, 26)); }
  }
  for (var z = zS - 30; z <= zN + 30; z += paso) {
    [-1, 1].forEach(function (lado) {
      cerro(lado * (A + azar(30, 44)), z + azar(-5, 5), azar(20, 32), azar(7, 16));
      if (!MOVIL) cerro(lado * (A + azar(70, 95)), z + azar(-8, 8), azar(32, 48), azar(18, 34));
    });
  }
  var m = f.malla({ flatShading: true, roughness: 1 });
  raiz.add(m);
}

/* ------------------------------------------------------------ arranque */
var raiz = null, aguaAnim = null;
function construir() {
  var escena = document.getElementById('escena');
  var e = document.createElement('a-entity'); e.id = 'bosque-entorno';
  escena.appendChild(e);
  var listo = function () {
    raiz = e.object3D;
    construirHorizonte();
    construirLaguna();
    construirPalmar();
    construirVilla();
    construirMirador();
    construirFaena();
    // el agua «respira» un poco: una sola animación barata
    if (aguaAnim) (function anim() {
      var t = performance.now() / 1000;
      aguaAnim.material.opacity = 0.45 + Math.sin(t * 0.8) * 0.12;
      setTimeout(anim, 120);
    })();
    MUNDO.bq.listo = true;
    e.emit('entorno-listo');
  };
  if (e.hasLoaded) listo(); else e.addEventListener('loaded', listo);
}
function esperar(n) {
  var ok = MUNDO.jugador && document.querySelectorAll('.suelo').length > 0 && sueloEn(0, 0) != null;
  if (!ok && n < 60) { setTimeout(function () { esperar(n + 1); }, 300); return; }
  construir();
}
esperar(0);
})();
