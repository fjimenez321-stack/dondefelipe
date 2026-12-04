/* =====================================================================
   RUTA ESTELAR · MUNDO DE BLOQUES (vóxeles de 1 m)
   ---------------------------------------------------------------------
   - Malla por trozos de 16×16 columnas: solo se dibujan las caras que dan
     al aire, con sombreado de esquinas (oclusión ambiental) como Minecraft.
   - Choques del astronauta (caja de 0,6 × 1,8 × 0,6 m) eje por eje.
   - Rayo DDA (Amanatides y Woo): avanza de bloque en bloque y devuelve el
     primero que toca, con su distancia exacta. Es el "rayo de foco".
   - Luz por niveles 0-15, como Minecraft (ver "LUZ" más abajo).
   ===================================================================== */
import * as THREE from '../lib/three.module.min.js';

export const TROZO = 16;

/* ---------- texturas de bloques (PNG de 16 × 16) ----------
   Se cargan en una "textura por capas" de WebGL 2: cada PNG es una capa y no
   hace falta margen (no hay vecinos que contaminen el borde). La capa 0 es
   blanco liso: los bloques sin PNG siguen usando su color de la paleta. */
const LADO = 16;
let TEX = { mapa: null, capa: {} };
export async function cargarTexturas(nombres, carpeta) {
  const capas = [null], capa = {};
  await Promise.all([...new Set(nombres)].map(n => new Promise(ok => {
    const img = new Image();
    img.onload = () => { capa[n] = img; ok(); };
    img.onerror = () => { console.warn('Falta la textura', n); ok(); };   // sin PNG: queda con su color
    img.src = carpeta + n + '.png';
  })));
  const lista = Object.keys(capa);
  const datos = new Uint8Array(LADO * LADO * 4 * (lista.length + 1)).fill(255);
  const cv = document.createElement('canvas'); cv.width = cv.height = LADO;
  const x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false;
  lista.forEach((n, i) => {
    x.clearRect(0, 0, LADO, LADO); x.drawImage(capa[n], 0, 0, LADO, LADO);
    const px = x.getImageData(0, 0, LADO, LADO).data, base = (i + 1) * LADO * LADO * 4;
    for (let f = 0; f < LADO; f++)       // fila de arriba de la imagen = v alto en WebGL
      datos.set(px.subarray(f * LADO * 4, (f + 1) * LADO * 4), base + (LADO - 1 - f) * LADO * 4);
    capa[n] = i + 1;
  });
  const t = new THREE.DataArrayTexture(datos, LADO, LADO, lista.length + 1);
  t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;              // de cerca: píxeles nítidos
  t.minFilter = THREE.LinearMipmapLinearFilter;   // de lejos: sin parpadeo
  t.generateMipmaps = true; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  TEX = { mapa: t, capa };
  return TEX;
}
/* ---------- LUZ ----------
   Cada celda de aire guarda dos niveles enteros de 0 a 15:
   - luz del CIELO: 15 bajo el cielo abierto; baja recta sin perder nada y,
     hacia los lados o por debajo de un techo, pierde 1 por bloque.
   - luz de BLOQUE: la que emite un bloque (baliza 15, ventana 10...) y pierde
     1 por bloque recorrido (distancia de Manhattan: sin diagonales).
   Se propaga con una búsqueda en anchura (BFS), como un derrame de agua.
   El vidrio la deja pasar entera y las hojas le restan 1 extra.
   En pantalla el nivel no es lineal: brillo = f / (4 − 3f), con f = nivel/15
   (la curva de Minecraft Java). Así, 15 → 1,00 · 14 → 0,78 · 10 → 0,33 · 7 → 0,18.
   La luz del cielo se multiplica por "luzDia" (1 de día, ~0,15 de noche) y la
   de bloque no, por eso las lámparas se notan de noche y en cuevas. */
export const LUZ_MAX = 15;
export const brilloLuz = n => { const f = n / LUZ_MAX; return f / (4 - 3 * f); };
const VECINOS6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

function materialBloques(mundo) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  const u = mundo.uniformes;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    if (TEX.mapa) sh.uniforms.mapaBloques = { value: TEX.mapa };
    sh.vertexShader = 'attribute vec2 uvb;\nattribute float capa;\nattribute vec3 luz;\nvarying vec3 vUvB;\nvarying vec3 vLuz;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vUvB = vec3(uvb, capa);\n  vLuz = luz;');
    sh.fragmentShader = (TEX.mapa ? 'precision highp sampler2DArray;\nuniform sampler2DArray mapaBloques;\n' : '') +
      'varying vec3 vUvB;\nvarying vec3 vLuz;\nuniform float luzDia;\nuniform float luzMin;\nuniform vec3 tintaBloque;\nvec3 colorBase;\n' +
      'float curvaLuz(float f) { return f / (4.0 - 3.0 * f); }\n' +
      sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' +
          (TEX.mapa ? '  diffuseColor.rgb *= texture(mapaBloques, vUvB).rgb;\n' : '') +
          '  colorBase = diffuseColor.rgb;\n' +
          '  float lzC = curvaLuz(vLuz.x) * luzDia;\n' +           // cielo, según la hora
          '  diffuseColor.rgb *= max(lzC, luzMin);')                 // el Sol y el cielo no entran donde no llega la luz del cielo
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
          '  float lzB = curvaLuz(vLuz.y);\n' +                    // bloque: se nota solo donde supera al cielo
          '  totalEmissiveRadiance += colorBase * (tintaBloque * max(0.0, lzB - curvaLuz(vLuz.x) * luzDia) + vec3(vLuz.z * (1.0 - 0.6 * luzDia)));');   // de día brilla menos (se ve igual, no deslumbra)
  };
  return m;
}

/* paleta[id] = { c: '#rrggbb', v: variación de tono (0-1), luz: brilla en la oscuridad, pasa: no choca } */
export class Mundo {
  constructor(sx, sy, sz, paleta, semilla = 1) {
    this.sx = sx; this.sy = sy; this.sz = sz;
    this.b = new Uint8Array(sx * sy * sz);
    /* luz: true = 15, o un número 0-15 · trasluz: deja pasar la luz (vidrio) · filtro: luz que resta (hojas 1) */
    this.paleta = paleta.map(p => p && { ...p, rgb: new THREE.Color(p.c),
      emite: p.luz === true ? LUZ_MAX : Math.max(0, Math.min(LUZ_MAX, p.luz | 0)),
      filtro: p.filtro | 0, deja: !!(p.pasa || p.trasluz || p.filtro) });
    this.lc = new Uint8Array(sx * sy * sz);   // luz del cielo por celda
    this.lb = new Uint8Array(sx * sy * sz);   // luz de bloque por celda
    this.uniformes = { luzDia: { value: 1 }, luzMin: { value: 0.1 }, tintaBloque: { value: new THREE.Color(1.0, 0.86, 0.66) } };
    this.semilla = semilla;
    this.trozos = new Map();
    this.grupo = new THREE.Group();
  }
  i(x, y, z) { return (y * this.sz + z) * this.sx + x; }
  dentro(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz; }
  get(x, y, z) { return this.dentro(x, y, z) ? this.b[this.i(x, y, z)] : 0; }
  set(x, y, z, t) { if (this.dentro(x, y, z)) this.b[this.i(x, y, z)] = t; }
  /* ¿choca? Afuera del mapa por los lados hay un muro invisible; abajo, roca. */
  solido(x, y, z) {
    if (y < 0) return true;
    if (x < 0 || z < 0 || x >= this.sx || z >= this.sz) return true;
    if (y >= this.sy) return false;
    const t = this.b[this.i(x, y, z)];
    return t !== 0 && !this.paleta[t].pasa;
  }
  caja(x0, y0, z0, x1, y1, z1, t) {   // rellena [x0,x1]×[y0,y1]×[z0,z1]
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, t);
  }
  /* Altura del primer bloque sólido de la columna (desde arriba). */
  alto(x, z) {
    for (let y = this.sy - 1; y >= 0; y--) if (this.solido(x, y, z) && this.get(x, y, z)) return y + 1;
    return 0;
  }

  /* ---------- luz ---------- */
  /* Hora del día: 1 = mediodía, 0 = noche cerrada. No rehace la malla. */
  set luzDia(v) { this.uniformes.luzDia.value = v; }
  get luzDia() { return this.uniformes.luzDia.value; }
  /* ¿La luz atraviesa esta celda? (aire, vidrio, hojas) */
  dejaLuz(t) { return t === 0 || this.paleta[t].deja; }
  /* Niveles en una celda: { cielo, bloque }. Afuera del mapa por arriba o los lados: cielo abierto. */
  luzEn(x, y, z) {
    if (y >= this.sy || x < 0 || z < 0 || x >= this.sx || z >= this.sz) return { cielo: LUZ_MAX, bloque: 0 };
    if (y < 0) return { cielo: 0, bloque: 0 };
    const i = this.i(x, y, z); return { cielo: this.lc[i], bloque: this.lb[i] };
  }
  /* Calcula la luz en las columnas [x0,x1]×[z0,z1] (todo el alto). Sin argumentos, el mapa entero.
     Para una zona: la borra, siembra desde sus bordes (que no cambiaron) y vuelve a derramar. */
  calcularLuz(x0 = 0, z0 = 0, x1 = this.sx - 1, z1 = this.sz - 1) {
    const { sx, sy, sz, b, lc, lb, paleta } = this, capa = sx * sz;
    x0 = Math.max(0, x0); z0 = Math.max(0, z0); x1 = Math.min(sx - 1, x1); z1 = Math.min(sz - 1, z1);
    const colaC = [], colaB = [];
    // 1) borrar la zona, columnas de cielo y bloques que emiten
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      let abierto = true;
      for (let y = sy - 1; y >= 0; y--) {
        const i = (y * sz + z) * sx + x, t = b[i];
        lb[i] = 0;
        if (t && !(paleta[t].pasa && !paleta[t].filtro)) abierto = false;   // el cielo baja recto solo por aire
        lc[i] = abierto ? LUZ_MAX : 0;
        if (t && paleta[t].emite) { lb[i] = paleta[t].emite; colaB.push(i); }
      }
    }
    // 2) sembrar el cielo: solo celdas a 15 que tengan un vecino más oscuro por donde derramar
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) for (let y = sy - 1; y >= 0; y--) {
      const i = (y * sz + z) * sx + x; if (lc[i] !== LUZ_MAX) break;
      for (const [dx, dy, dz] of VECINOS6) {
        const X = x + dx, Y = y + dy, Z = z + dz;
        if (X < 0 || Y < 0 || Z < 0 || X >= sx || Y >= sy || Z >= sz) continue;
        const j = i + dx + dz * sx + dy * capa;
        if (lc[j] < LUZ_MAX - 1 && this.dejaLuz(b[j])) { colaC.push(i); break; }
      }
    }
    // 3) sembrar desde el anillo de afuera de la zona (si no es el mapa entero)
    if (x0 > 0 || z0 > 0 || x1 < sx - 1 || z1 < sz - 1)
      for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) {
        if (x >= x0 && x <= x1 && z >= z0 && z <= z1) continue;
        if (x < 0 || z < 0 || x >= sx || z >= sz) continue;
        for (let y = 0; y < sy; y++) { const i = (y * sz + z) * sx + x; if (lc[i] > 1) colaC.push(i); if (lb[i] > 1) colaB.push(i); }
      }
    this._derramar(lc, colaC, true);
    this._derramar(lb, colaB, false);
  }
  /* BFS: cada celda pasa a sus 6 vecinas su nivel − 1 (− filtro). El cielo a 15 baja sin perder. */
  _derramar(arr, cola, cielo) {
    const { sx, sy, sz, b, paleta } = this, capa = sx * sz;
    for (let k = 0; k < cola.length; k++) {
      const i = cola[k], n = arr[i]; if (n <= 1) continue;
      const x = i % sx, z = Math.floor(i / sx) % sz, y = Math.floor(i / capa);
      for (const [dx, dy, dz] of VECINOS6) {
        const X = x + dx, Y = y + dy, Z = z + dz;
        if (X < 0 || Y < 0 || Z < 0 || X >= sx || Y >= sy || Z >= sz) continue;
        const j = i + dx + dz * sx + dy * capa, t = b[j];
        let f = 0; if (t) { const p = paleta[t]; if (!p.deja) continue; f = p.filtro; }
        const m = cielo && dy === -1 && n === LUZ_MAX ? LUZ_MAX - f : n - 1 - f;
        if (arr[j] < m) { arr[j] = m; cola.push(j); }
      }
    }
  }

  /* ---------- malla ---------- */
  construir() {
    this.calcularLuz();
    for (const m of this.trozos.values()) { this.grupo.remove(m); m.geometry.dispose(); }
    this.trozos.clear();
    this.mat = this.mat || materialBloques(this);
    for (let cz = 0; cz < this.sz; cz += TROZO) for (let cx = 0; cx < this.sx; cx += TROZO) {
      const g = this.mallaTrozo(cx, cz);
      if (!g) continue;
      const m = new THREE.Mesh(g, this.mat);
      m.matrixAutoUpdate = false; m.receiveShadow = true;
      this.grupo.add(m); this.trozos.set(cx + ',' + cz, m);
    }
    return this.grupo;
  }
  /* Rehace solo lo que toca la zona (después de un cráter): primero la luz, que
     puede cambiar hasta 15 bloques más allá, y después los trozos de esa franja. */
  actualizarZona(x0, z0, x1, z1) {
    const M = LUZ_MAX;
    this.calcularLuz(x0 - M, z0 - M, x1 + M, z1 + M);
    x0 -= M; z0 -= M; x1 += M; z1 += M;
    for (let cz = Math.floor(Math.max(0, z0 - 1) / TROZO) * TROZO; cz <= Math.min(this.sz - 1, z1 + 1); cz += TROZO)
      for (let cx = Math.floor(Math.max(0, x0 - 1) / TROZO) * TROZO; cx <= Math.min(this.sx - 1, x1 + 1); cx += TROZO) {
        const k = cx + ',' + cz, viejo = this.trozos.get(k);
        if (viejo) { this.grupo.remove(viejo); viejo.geometry.dispose(); this.trozos.delete(k); }
        const g = this.mallaTrozo(cx, cz); if (!g) continue;
        const m = new THREE.Mesh(g, this.mat); m.matrixAutoUpdate = false; m.receiveShadow = true;
        this.grupo.add(m); this.trozos.set(k, m);
      }
  }
  mallaTrozo(cx, cz) {
    const pos = [], nor = [], col = [], idx = [], uv = [], cap = [], luz = [];
    const blanco = new THREE.Color(1, 1, 1);
    const opaco = (x, y, z) => { const t = this.get(x, y, z); return t !== 0 && !this.paleta[t].pasa; };
    const tmp = new THREE.Color();
    /* luz suave por vértice: promedio de las celdas que tocan la esquina (las que dejan pasar luz) */
    const { lc, lb, sx, sy, sz } = this;
    let sc = 0, sb = 0, cnt = 0;
    const sumar = (x, y, z) => {
      if (y >= sy || x < 0 || z < 0 || x >= sx || z >= sz) { sc += LUZ_MAX; cnt++; return; }
      if (y < 0) return;
      const i = (y * sz + z) * sx + x;
      if (!this.dejaLuz(this.b[i])) return;
      sc += lc[i]; sb += lb[i]; cnt++;
    };
    for (let y = 0; y < this.sy; y++) for (let z = cz; z < Math.min(cz + TROZO, this.sz); z++) for (let x = cx; x < Math.min(cx + TROZO, this.sx); x++) {
      const t = this.get(x, y, z); if (!t) continue;
      const p = this.paleta[t];
      // variación de tono por bloque (determinista)
      const h = hash3(x, y, z, this.semilla);
      for (const f of CARAS) {
        const nx = x + f.n[0], ny = y + f.n[1], nz = z + f.n[2];
        // textura de la cara: un nombre para todas, o { arriba, lado, abajo }
        const nt = !p.tex ? null : typeof p.tex === 'string' ? p.tex : f.n[1] > 0 ? p.tex.arriba : f.n[1] < 0 ? (p.tex.abajo || p.tex.lado) : p.tex.lado;
        const capa = nt ? (TEX.capa[nt] || 0) : 0, base0 = capa ? blanco : p.rgb;   // con textura, el color lo pone el PNG
        if (opaco(nx, ny, nz)) continue;
        if (ny < 0) continue;
        const base = pos.length / 3;
        for (let v = 0; v < 4; v++) {
          const c = f.v[v];
          pos.push(x + c[0], y + c[1], z + c[2]);
          nor.push(f.n[0], f.n[1], f.n[2]);
          // oclusión ambiental: 2 lados + esquina
          const a = f.ao[v];
          const s1 = opaco(nx + a[0][0], ny + a[0][1], nz + a[0][2]), s2 = opaco(nx + a[1][0], ny + a[1][1], nz + a[1][2]);
          const cc = opaco(nx + a[2][0], ny + a[2][1], nz + a[2][2]);
          const ao = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
          const brilla = p.emite > 0;
          const luzV = brilla ? 1 : (0.55 + 0.15 * ao) * f.l;
          sc = sb = cnt = 0;
          sumar(nx, ny, nz);
          sumar(nx + a[0][0], ny + a[0][1], nz + a[0][2]); sumar(nx + a[1][0], ny + a[1][1], nz + a[1][2]);
          if (!(s1 && s2)) sumar(nx + a[2][0], ny + a[2][1], nz + a[2][2]);
          if (brilla) luz.push(1, 1, p.emite / LUZ_MAX);       // el bloque que emite brilla con su propio color
          else luz.push(cnt ? sc / cnt / LUZ_MAX : 0, cnt ? sb / cnt / LUZ_MAX : 0, 0);
          const k = 1 + (h - 0.5) * (capa ? 0.05 : (p.v ?? 0.12));
          tmp.copy(base0).multiplyScalar(k * luzV);
          col.push(tmp.r, tmp.g, tmp.b);
          // coordenadas de textura: los costados con v hacia arriba
          if (f.n[1] !== 0) uv.push(c[0], c[2]); else if (f.n[0] !== 0) uv.push(f.n[0] > 0 ? 1 - c[2] : c[2], c[1]); else uv.push(f.n[2] > 0 ? c[0] : 1 - c[0], c[1]);
          cap.push(capa);
        }
        idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
    }
    if (!idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uvb', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('capa', new THREE.Float32BufferAttribute(cap, 1));
    g.setAttribute('luz', new THREE.Float32BufferAttribute(luz, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  /* ---------- rayo de foco (DDA) ----------
     o: origen, d: dirección normalizada (THREE.Vector3), max: alcance.
     Devuelve { t, x, y, z, n:[nx,ny,nz], tipo } o null. */
  rayo(o, d, max) {
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z);
    const px = d.x > 0 ? 1 : -1, py = d.y > 0 ? 1 : -1, pz = d.z > 0 ? 1 : -1;
    const tdx = Math.abs(1 / d.x), tdy = Math.abs(1 / d.y), tdz = Math.abs(1 / d.z);
    let tx = (d.x > 0 ? x + 1 - o.x : o.x - x) * tdx;
    let ty = (d.y > 0 ? y + 1 - o.y : o.y - y) * tdy;
    let tz = (d.z > 0 ? z + 1 - o.z : o.z - z) * tdz;
    let t = 0, n = [0, 0, 0];
    while (t <= max) {
      const b = this.get(x, y, z);
      if (b && !this.paleta[b].pasa) return { t, x, y, z, n, tipo: b };
      if (tx < ty && tx < tz) { x += px; t = tx; tx += tdx; n = [-px, 0, 0]; }
      else if (ty < tz) { y += py; t = ty; ty += tdy; n = [0, -py, 0]; }
      else { z += pz; t = tz; tz += tdz; n = [0, 0, -pz]; }
      if (y < 0 && d.y < 0) return { t, x, y: 0, z, n: [0, 1, 0], tipo: 0 };
      if (y >= this.sy && d.y > 0) return null;
      if ((x < 0 && d.x < 0) || (z < 0 && d.z < 0) || (x >= this.sx && d.x > 0) || (z >= this.sz && d.z > 0)) return null;
    }
    return null;
  }

  /* ---------- choques del cuerpo ----------
     c: { x,y,z (pies, centro), vx,vy,vz }, medio ancho a, alto h.
     Mueve dt segundos; devuelve { suelo, vImpacto, techo, pared }. */
  mover(c, dt, a = 0.3, h = 1.8) {
    const res = { suelo: false, vImpacto: 0, techo: false, pared: false };
    const pasos = Math.max(1, Math.ceil(Math.max(Math.abs(c.vx), Math.abs(c.vy), Math.abs(c.vz)) * dt / 0.35));
    const sdt = dt / pasos;
    for (let s = 0; s < pasos; s++) {
      // X
      c.x += c.vx * sdt;
      if (this.chocaCaja(c.x - a, c.y, c.z - a, c.x + a, c.y + h, c.z + a)) {
        if (!this.subir(c, a, h)) { c.x = c.vx > 0 ? Math.floor(c.x + a) - a - 1e-4 : Math.floor(c.x - a) + 1 + a + 1e-4; c.vx = 0; res.pared = true; }
      }
      // Z
      c.z += c.vz * sdt;
      if (this.chocaCaja(c.x - a, c.y, c.z - a, c.x + a, c.y + h, c.z + a)) {
        if (!this.subir(c, a, h)) { c.z = c.vz > 0 ? Math.floor(c.z + a) - a - 1e-4 : Math.floor(c.z - a) + 1 + a + 1e-4; c.vz = 0; res.pared = true; }
      }
      // Y
      c.y += c.vy * sdt;
      if (this.chocaCaja(c.x - a, c.y, c.z - a, c.x + a, c.y + h, c.z + a)) {
        if (c.vy < 0) { c.y = Math.floor(c.y) + 1; res.suelo = true; res.vImpacto = Math.max(res.vImpacto, -c.vy); }
        else { c.y = Math.floor(c.y + h) - h - 1e-4; res.techo = true; }
        c.vy = 0;
      }
    }
    if (!res.suelo) res.suelo = this.chocaCaja(c.x - a, c.y - 0.05, c.z - a, c.x + a, c.y - 0.01, c.z + a);
    return res;
  }
  /* Escalón de medio bloque (losas, veredas): se sube solo, sin saltar. */
  subir(c, a, h) {
    const y2 = Math.floor(c.y) + 1;
    if (y2 - c.y > 0.55) return false;
    if (this.chocaCaja(c.x - a, y2, c.z - a, c.x + a, y2 + h, c.z + a)) return false;
    c.y = y2; return true;
  }
  chocaCaja(x0, y0, z0, x1, y1, z1) {
    for (let y = Math.floor(y0); y <= Math.floor(y1 - 1e-6); y++)
      for (let z = Math.floor(z0); z <= Math.floor(z1 - 1e-6); z++)
        for (let x = Math.floor(x0); x <= Math.floor(x1 - 1e-6); x++)
          if (this.solido(x, y, z)) return true;
    return false;
  }
}

export function hash3(x, y, z, s = 0) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* Caras de un cubo: normal, 4 vértices (antihorario visto desde afuera), luz por orientación
   y, para cada vértice, los 3 vecinos (lado, lado, esquina) que lo oscurecen. */
const CARAS = (() => {
  const def = [
    { n: [1, 0, 0], v: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], l: 0.86 },
    { n: [-1, 0, 0], v: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], l: 0.86 },
    { n: [0, 1, 0], v: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], l: 1.0 },
    { n: [0, -1, 0], v: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], l: 0.55 },
    { n: [0, 0, 1], v: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], l: 0.94 },
    { n: [0, 0, -1], v: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], l: 0.94 }
  ];
  for (const f of def) {
    f.ao = f.v.map(c => {
      // ejes de la cara (los dos que no son la normal)
      const ej = [0, 1, 2].filter(k => f.n[k] === 0);
      const s = ej.map(k => c[k] === 1 ? 1 : -1);
      const a = [0, 0, 0], b = [0, 0, 0], e = [0, 0, 0];
      a[ej[0]] = s[0]; b[ej[1]] = s[1]; e[ej[0]] = s[0]; e[ej[1]] = s[1];
      return [a, b, e];
    });
  }
  return def;
})();
