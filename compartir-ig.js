/* ═══════════════════════════════════════════════════════════════
   El Mundo de Felipe · compartir-ig.js
   Arma imágenes listas para Instagram (post 4:5 o historia 9:16)
   con la estética Ciudad-Estado, y las comparte o descarga.

   Uso en una página:
     <script src="compartir-ig.js"></script>
     EMFIG.abrir({
       nombre: 'clima-vina',                 // nombre del archivo
       titulo: 'El clima ahora',             // título grande
       etiqueta: 'Ciencia en vivo',          // texto chico sobre el título
       color: '#1fdd6c',                     // color de acento
       fuente: 'Datos: Open-Meteo',          // crédito al pie
       imagenes: ['https://…'],              // (opcional) se precargan con CORS
       dibujar: function (g) { … }           // g = herramientas (ver abajo)
     });

   g.ctx, g.W, g.H, g.x0, g.x1, g.y (posición actual), g.historia (bool),
   g.texto(txt, {size, peso, color, fuente:'d'|'b', ancho, alto, alinear, max}) → avanza g.y
   g.caja(x, y, w, h, {color, radio, borde}) · g.img(url) → Image o null
   g.circulo(cx, cy, r, color) · g.espacio(px)
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.EMFIG) return;

  var C = { void: '#08080c', slab: '#14161f', slab2: '#1b1e2b', acid: '#ffd60a', tyrian: '#ff2b3d', cyan: '#1fdd6c', bone: '#f2f0e9', mute: '#9498ab' };
  var FD = "'Big Shoulders Display', Impact, sans-serif", FB = "'Space Grotesk', -apple-system, 'Segoe UI', sans-serif";
  var SITIO = 'dondefelipe.vercel.app';

  function cargarFuentes() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('900 80px "Big Shoulders Display"'), document.fonts.load('800 40px "Big Shoulders Display"'),
      document.fonts.load('400 30px "Space Grotesk"'), document.fonts.load('700 30px "Space Grotesk"')
    ]).catch(function () {});
  }
  var cacheImg = {};
  function cargarImg(url) {
    if (!url) return Promise.resolve(null);
    if (cacheImg[url]) return cacheImg[url];
    cacheImg[url] = new Promise(function (ok) {
      var im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      var t = setTimeout(function () { ok(null); }, 8000);
      im.onload = function () { clearTimeout(t); ok(im); };
      im.onerror = function () { clearTimeout(t); ok(null); };   // sin CORS: no se dibuja (así el lienzo no queda bloqueado)
      im.src = url;
    });
    return cacheImg[url];
  }

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  }
  function lineas(ctx, txt, ancho) {
    var out = [];
    String(txt).split('\n').forEach(function (par) {
      var pal = par.split(/\s+/), l = '';
      pal.forEach(function (p) {
        var prueba = l ? l + ' ' + p : p;
        if (ctx.measureText(prueba).width > ancho && l) { out.push(l); l = p; } else l = prueba;
      });
      out.push(l);
    });
    return out;
  }

  function lienzo(op, formato, imgs) {
    var W = 1080, H = formato === 'historia' ? 1920 : 1350;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), col = op.color || C.acid, M = 72;
    // Fondo
    ctx.fillStyle = C.void; ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(W * 0.12, 0, 0, W * 0.12, 0, W * 0.9);
    g1.addColorStop(0, 'rgba(122,15,61,.55)'); g1.addColorStop(1, 'rgba(122,15,61,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(W * 0.9, H * 0.08, 0, W * 0.9, H * 0.08, W * 0.8);
    g2.addColorStop(0, 'rgba(94,122,0,.35)'); g2.addColorStop(1, 'rgba(94,122,0,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    // Franja superior
    var fr = ctx.createLinearGradient(0, 0, W, 0);
    fr.addColorStop(0, C.void); fr.addColorStop(.26, C.tyrian); fr.addColorStop(.5, C.acid); fr.addColorStop(.74, C.cyan); fr.addColorStop(1, C.void);
    ctx.fillStyle = fr; ctx.fillRect(0, 0, W, 12);

    var top = formato === 'historia' ? 190 : 70;   // en historias, Instagram tapa arriba y abajo
    var pie = formato === 'historia' ? 230 : 70;
    // Marca
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.acid; ctx.font = '900 54px ' + FD; ctx.fillText('EMF', M, top + 48);
    ctx.fillStyle = C.mute; ctx.font = '600 24px ' + FB; ctx.fillText('El Mundo de Felipe', M + 118, top + 44);

    var g = {
      ctx: ctx, W: W, H: H, x0: M, x1: W - M, y: top + 120, historia: formato === 'historia', C: C, FD: FD, FB: FB, col: col,
      limite: H - pie - 50,
      espacio: function (px) { g.y += px; },
      texto: function (txt, o) {
        o = o || {};
        var size = o.size || 34, alto = o.alto || Math.round(size * 1.22);
        ctx.font = (o.peso || 400) + ' ' + size + 'px ' + (o.fuente === 'd' ? FD : FB);
        ctx.fillStyle = o.color || C.bone;
        ctx.textAlign = o.alinear || 'left';
        var x = o.x != null ? o.x : (o.alinear === 'center' ? W / 2 : o.alinear === 'right' ? g.x1 : g.x0);
        var ls = lineas(ctx, o.mayus ? String(txt).toUpperCase() : txt, o.ancho || (g.x1 - g.x0));
        if (o.max && ls.length > o.max) { ls = ls.slice(0, o.max); ls[o.max - 1] = ls[o.max - 1].replace(/\s*\S*$/, '') + '…'; }
        var y = o.y != null ? o.y : g.y;
        ls.forEach(function (l, i) { ctx.fillText(l, x, y + size + i * alto); });
        ctx.textAlign = 'left';
        var fin = y + size + (ls.length - 1) * alto + Math.round(size * 0.3);
        if (o.y == null) g.y = fin;
        return fin;
      },
      caja: function (x, y, w, h, o) {
        o = o || {}; rr(ctx, x, y, w, h, o.radio == null ? 18 : o.radio);
        ctx.fillStyle = o.color || C.slab; ctx.fill();
        if (o.borde) { ctx.strokeStyle = o.borde; ctx.lineWidth = o.grosor || 2; ctx.stroke(); }
      },
      circulo: function (cx, cy, r, color) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill(); },
      img: function (url) { return imgs[url] || null; },
      imagen: function (url, x, y, w, h, radio, colorRespaldo) {
        var im = imgs[url];
        ctx.save(); rr(ctx, x, y, w, h, radio || 14); ctx.clip();
        ctx.fillStyle = colorRespaldo || C.slab2; ctx.fillRect(x, y, w, h);
        if (im) {
          var s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
          ctx.drawImage(im, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
        }
        ctx.restore();
        return !!im;
      }
    };
    // Etiqueta y título
    if (op.etiqueta) { g.texto(op.etiqueta, { size: 26, peso: 700, color: col, mayus: true }); g.espacio(6); }
    if (op.titulo) { g.texto(op.titulo, { size: g.historia ? 96 : 84, peso: 900, fuente: 'd', mayus: true, alto: g.historia ? 92 : 82, max: 3 }); }
    if (op.subtitulo) { g.espacio(4); g.texto(op.subtitulo, { size: 28, color: C.mute, max: 2 }); }
    g.espacio(28);
    // Barra de color
    ctx.fillStyle = col; ctx.fillRect(M, g.y, 120, 8); g.espacio(44);

    try { op.dibujar(g); } catch (e) { console.warn('[EMFIG]', e); }

    // Pie
    var yp = H - pie;
    ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(M, yp - 30, W - 2 * M, 2);
    ctx.font = '700 28px ' + FB; ctx.fillStyle = C.acid; ctx.fillText(SITIO, M, yp + 10);
    ctx.font = '400 22px ' + FB; ctx.fillStyle = C.mute; ctx.textAlign = 'right';
    var fecha = new Date().toLocaleDateString('es-CL', { timeZone: 'America/Santiago', day: 'numeric', month: 'long', year: 'numeric' });
    ctx.fillText(fecha, W - M, yp + 10);
    ctx.textAlign = 'left';
    if (op.fuente) { ctx.fillText(op.fuente, M, yp + 46); }
    return cv;
  }

  /* ---------- Ventana de vista previa ---------- */
  var estilo = false;
  function ponerEstilo() {
    if (estilo) return; estilo = true;
    var s = document.createElement('style');
    s.textContent =
      '.emfig-fondo{position:fixed;inset:0;z-index:9999;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box}' +
      '.emfig-fondo::backdrop{background:transparent}' +
      '.emfig{background:#0e0f16;border:1px solid rgba(255,255,255,.1);border-top:3px solid #ffd60a;border-radius:14px;max-width:460px;width:100%;max-height:94vh;display:flex;flex-direction:column;gap:10px;padding:14px;color:#f2f0e9;font-family:' + FB + '}' +
      '.emfig h4{font:800 1.2rem ' + FD + ';text-transform:uppercase;letter-spacing:.5px;margin:0;display:flex;justify-content:space-between;align-items:center}' +
      '.emfig .x{background:#232739;border:0;border-radius:50%;width:32px;height:32px;color:#f2f0e9;font-size:1rem;cursor:pointer}' +
      '.emfig .vista{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:#08080c;border-radius:10px;overflow:hidden}' +
      '.emfig .vista img{max-width:100%;max-height:58vh;display:block}' +
      '.emfig .fmt{display:flex;gap:8px}.emfig .fmt button{flex:1;background:#1b1e2b;border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:8px;color:#f2f0e9;font:600 .8rem ' + FB + ';cursor:pointer}' +
      '.emfig .fmt button.on{background:#ffd60a;color:#08080c;border-color:#ffd60a}' +
      '.emfig .acc{display:flex;gap:8px}.emfig .acc button{flex:1;border:0;border-radius:8px;padding:12px;font:700 .85rem ' + FB + ';cursor:pointer}' +
      '.emfig .acc .p{background:#ffd60a;color:#08080c}.emfig .acc .s{background:transparent;color:#ffd60a;border:1.5px solid rgba(255,214,10,.45)}' +
      '.emfig .msg{font-size:.72rem;color:#9498ab;text-align:center;min-height:1em}';
    document.head.appendChild(s);
  }

  function abrir(op) {
    ponerEstilo();
    var formato = 'post', blob = null, urlObj = null;
    // Es un <dialog> modal: así queda encima incluso de otra ventana modal abierta (fichas de anime o K-pop).
    var fondo = document.createElement('dialog'); fondo.className = 'emfig-fondo';
    fondo.innerHTML = '<div class="emfig" role="dialog" aria-label="Imagen para Instagram"><h4>📸 Imagen para Instagram <button class="x" aria-label="Cerrar">✕</button></h4>' +
      '<div class="fmt"><button data-f="post" class="on">Post (4:5)</button><button data-f="historia">Historia (9:16)</button></div>' +
      '<div class="vista"><span class="msg">Preparando…</span></div>' +
      '<div class="acc"><button class="p" data-a="compartir">Compartir</button><button class="s" data-a="bajar">Descargar</button></div>' +
      '<p class="msg" id="emfig-msg">En el celular, «Compartir» abre Instagram directo. En el computador, usa «Descargar».</p></div>';
    document.body.appendChild(fondo);
    try { fondo.showModal(); } catch (e) { fondo.setAttribute('open', ''); }
    fondo.addEventListener('cancel', function (e) { e.preventDefault(); cerrar(); });
    var vista = fondo.querySelector('.vista'), msg = fondo.querySelector('#emfig-msg');
    function cerrar() { if (urlObj) URL.revokeObjectURL(urlObj); fondo.remove(); }
    fondo.addEventListener('click', function (e) { if (e.target === fondo || e.target.closest('.x')) cerrar(); });

    var listo = Promise.all([cargarFuentes()].concat((op.imagenes || []).map(function (u) { return cargarImg(u).then(function (im) { return [u, im]; }); })))
      .then(function (res) { var m = {}; res.slice(1).forEach(function (p) { if (p[1]) m[p[0]] = p[1]; }); return m; });

    function generar() {
      vista.innerHTML = '<span class="msg">Preparando…</span>'; blob = null;
      listo.then(function (imgs) {
        var cv = lienzo(op, formato, imgs);
        cv.toBlob(function (b) {
          blob = b; if (urlObj) URL.revokeObjectURL(urlObj);
          urlObj = URL.createObjectURL(b);
          vista.innerHTML = '<img alt="Vista previa" src="' + urlObj + '">';
        }, 'image/png');
      });
    }
    fondo.querySelector('.fmt').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      formato = b.dataset.f;
      fondo.querySelectorAll('.fmt button').forEach(function (x) { x.classList.toggle('on', x === b); });
      generar();
    });
    function nombreArchivo() { return 'emf-' + (op.nombre || 'imagen') + '-' + formato + '.png'; }
    function bajar() {
      var a = document.createElement('a'); a.href = urlObj; a.download = nombreArchivo();
      document.body.appendChild(a); a.click(); a.remove();
      msg.textContent = 'Imagen descargada. Súbela desde tu galería.';
    }
    fondo.querySelector('.acc').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || !blob) return;
      if (b.dataset.a === 'bajar') return bajar();
      var file = new File([blob], nombreArchivo(), { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: op.titulo || 'El Mundo de Felipe' }).catch(function (err) {
          if (err && err.name !== 'AbortError') bajar();
        });
      } else bajar();
    });
    generar();
  }

  window.EMFIG = { abrir: abrir, colores: C };
})();
