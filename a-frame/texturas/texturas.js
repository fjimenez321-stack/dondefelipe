/* =============================================================================
   MUNDO.texturas · materiales PBR compartidos (dic 2026)
   -----------------------------------------------------------------------------
   Seis materiales que aportó Felipe (paquetes «cabañas» y «bosque etapa 2"),
   convertidos para la web: JPG de 1024 px (computador) y 512 px (celular).
   Por material hay tres mapas:
     color_N.jpg   color base (sRGB)
     normal_N.jpg  normal map tangente (OpenGL, +Y)
     orm_N.jpg     R = oclusión ambiental · G = rugosidad · B = 0 (como lo lee three.js)

   USO
     var mat = MUNDO.texturas.material('pino');            // MeshStandardMaterial
     var mat = MUNDO.texturas.material('piedra', { vertexColors: true });
     MUNDO.texturas.uvMundo(geometria, 1.2);                // UV por proyección de caja (1 repetición cada 1,2 m)

   Para modelos .glb: recorrer las mallas y asignar MUNDO.texturas.material(id);
   si el modelo no trae UV, llamar antes a uvMundo(malla.geometry, escala).

   Las texturas se cargan una sola vez y solo cuando un material las pide.
   ============================================================================= */
(function () {
'use strict';
if (!window.MUNDO || !window.THREE) return;
if (MUNDO.texturas) return;

var MOVIL = !!(window.AFRAME && AFRAME.utils.device.isMobile && AFRAME.utils.device.isMobile());
var TAM = MOVIL ? 512 : 1024;
var BASE = (function () {
  var s = document.currentScript && document.currentScript.src;
  return s ? s.replace(/[^\/]*$/, '') : 'texturas/';
})();

// escala = metros que cubre una repetición; rotar = girar 90° (veta vertical)
var CATALOGO = {
  pino:    { nombre: 'Madera clara (pino)',        escala: 1.4 },
  nogal:   { nombre: 'Madera oscura (nogal)',      escala: 1.4 },
  rustica: { nombre: 'Madera envejecida rústica',  escala: 1.4 },
  piedra:  { nombre: 'Piedra gris de montaña',     escala: 1.6 },
  musgo:   { nombre: 'Musgo verde húmedo',         escala: 2.0 },
  corteza: { nombre: 'Corteza de tronco',          escala: 1.0, rotar: true }
};

var cargador = new THREE.TextureLoader();
var mapas = {};
function mapa(id, tipo) {
  var k = id + '/' + tipo;
  if (mapas[k]) return mapas[k];
  var t = cargador.load(BASE + id + '/' + tipo + '_' + TAM + '.jpg');
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = MOVIL ? 2 : 8;
  if (tipo === 'color' && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
  mapas[k] = t;
  return t;
}

var materiales = {};
function material(id, opts) {
  if (!CATALOGO[id]) { console.warn('Textura desconocida: ' + id); return new THREE.MeshStandardMaterial({ color: 0x888888 }); }
  opts = opts || {};
  var clave = id + JSON.stringify(opts);
  if (materiales[clave]) return materiales[clave];
  var orm = mapa(id, 'orm');
  var m = new THREE.MeshStandardMaterial(Object.assign({
    map: mapa(id, 'color'),
    normalMap: mapa(id, 'normal'),
    aoMap: orm, aoMapIntensity: 0.9,
    roughnessMap: orm, roughness: 1,
    metalness: 0
  }, opts));
  m.normalScale = new THREE.Vector2(0.9, 0.9);
  materiales[clave] = m;
  return m;
}

// UV por proyección de caja: cada cara toma las dos coordenadas del plano al que más
// se parece (pared X, pared Z o piso). Sirve para piezas fundidas y modelos sin UV.
function uvMundo(geo, escala, rotar) {
  var pos = geo.attributes.position, nor = geo.attributes.normal;
  if (!nor) { geo.computeVertexNormals(); nor = geo.attributes.normal; }
  var n = pos.count, uv = new Float32Array(n * 2), e = escala || 1;
  for (var i = 0; i < n; i++) {
    var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    var ax = Math.abs(nor.getX(i)), ay = Math.abs(nor.getY(i)), az = Math.abs(nor.getZ(i));
    var u, v;
    if (ay >= ax && ay >= az) { u = x; v = z; }
    else if (ax >= az) { u = z; v = y; }
    else { u = x; v = y; }
    if (rotar) { var t = u; u = v; v = t; }
    uv[i * 2] = u / e; uv[i * 2 + 1] = v / e;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

MUNDO.texturas = { CATALOGO: CATALOGO, material: material, mapa: mapa, uvMundo: uvMundo, TAM: TAM };
})();
