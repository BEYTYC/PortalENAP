/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/* Lectura de documentos en el navegador: PDF digital (texto) o escaneado/imagen (OCR). Nada sale del equipo hasta que se guarda el resultado.
   Lector.leer(file, tipo) → { texto, escaneado, imagenes:[dataURL jpeg reducido], avisos:[] } */
(function (root) {
  'use strict';
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/js\/lector\.js.*$/, '') : 'vendor/'.replace('vendor/', ''); })();
  var cargados = {};
  function script(src) {
    if (cargados[src]) return cargados[src];
    return (cargados[src] = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = BASE + src; s.onload = ok; s.onerror = function () { no(new Error('No se pudo cargar ' + src)); }; document.head.appendChild(s); }));
  }
  var worker = null, workerP = null;
  function ocrWorker() {
    if (workerP) return workerP;
    workerP = script('vendor/tesseract.min.js').then(function () {
      return root.Tesseract.createWorker('spa', 1, { workerPath: BASE + 'vendor/worker.min.js', corePath: BASE + 'vendor/tesseract-core-simd-lstm.wasm.js', langPath: BASE + 'vendor/', gzip: true });
    }).then(function (w) { worker = w; return w; });
    return workerP;
  }

  function lienzo(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function cargarImagen(file) {
    return new Promise(function (ok, no) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { URL.revokeObjectURL(u); ok(i); }; i.onerror = function () { no(new Error('No se pudo abrir la imagen ' + file.name)); }; i.src = u; });
  }
  function rotar(src, grados) {
    if (!grados) return src;
    var w = src.width, h = src.height, q = grados % 180 !== 0, c = lienzo(q ? h : w, q ? w : h), x = c.getContext('2d');
    x.translate(c.width / 2, c.height / 2); x.rotate(grados * Math.PI / 180); x.drawImage(src, -w / 2, -h / 2); return c;
  }
  function escalar(src, ancho) {
    var f = Math.min(1, ancho / src.width), c = lienzo(src.width * f, src.height * f); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return c;
  }
  /* Recorta los márgenes en blanco y amplía hasta `ancho`: la letra pequeña de la cédula (p. ej. el lugar de expedición) se lee mucho mejor así. */
  function recortarContenido(src, ancho) {
    var w = src.width, h = src.height, im = src.getContext('2d').getImageData(0, 0, w, h).data, x0 = w, x1 = -1, y0 = h, y1 = -1, paso = 2, x, y;
    for (y = 0; y < h; y += paso) for (x = 0; x < w; x += paso) { var i = (y * w + x) * 4; if (im[i + 3] > 20 && (im[i] + im[i + 1] + im[i + 2]) / 3 < 235) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0 || x1 - x0 < w * 0.15 || y1 - y0 < h * 0.1) return src;
    var m = 12; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w, x1 + m); y1 = Math.min(h, y1 + m);
    var cw = x1 - x0, ch = y1 - y0, f = Math.min(ancho / cw, Math.sqrt(12000000 / (cw * ch)));
    var c = lienzo(cw * f, ch * f), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(src, x0, y0, cw, ch, 0, 0, c.width, c.height); return c;
  }
  function jpeg(src, ancho, q) { return escalar(src, ancho).toDataURL('image/jpeg', q || 0.72); }

  /* Texto con OCR de un lienzo; "palabras" para ubicar etiquetas */
  function reconocer(c, opciones) {
    return ocrWorker().then(function (w) {
      return w.setParameters(Object.assign({ tessedit_pageseg_mode: '3', tessedit_char_whitelist: '' }, opciones || {})).then(function () { return w.recognize(c, {}, { text: true, blocks: true }); });
    });
  }
  function palabrasDe(d) {
    var out = []; (d.blocks || []).forEach(function (b) { (b.paragraphs || []).forEach(function (p) { (p.lines || []).forEach(function (l) { (l.words || []).forEach(function (w) { out.push(w); }); }); }); });
    return out.length ? out : (d.words || []);
  }
  function puntaje(t, claves) { t = String(t || '').toUpperCase(); return claves.reduce(function (s, k) { return s + (t.indexOf(k) >= 0 ? 1 : 0); }, 0); }

  /* La orientación se decide por palabras clave (las fotos de cédula suelen venir giradas). */
  var CLAVES = { cedula: ['NUMERO', 'NÚMERO', 'APELLIDOS', 'NOMBRES', 'FECHA DE NACIMIENTO', 'LUGAR DE EXPEDICION', 'REPUBLICA', 'CEDULA'], balance: ['BALANCE', 'PROMEDIO', 'CRÉDITOS', 'CREDITOS', 'PROGRAMA', 'OBSERVACIONES'] };
  function mejorGiro(c, tipo) {
    var claves = CLAVES[tipo] || CLAVES.balance, mejor = null;
    var pequeno = escalar(c, 900), giros = [0, 90, 270, 180];
    return giros.reduce(function (p, g) {
      return p.then(function () {
        if (mejor && mejor.p >= 3) return;
        return reconocer(rotar(pequeno, g)).then(function (r) { var s = puntaje(r.data.text, claves); if (!mejor || s > mejor.p) mejor = { g: g, p: s }; });
      });
    }, Promise.resolve()).then(function () { return mejor ? mejor.g : 0; });
  }


  /* Gris + desenfoque de caja hechos a mano (ctx.filter no existe en Safari/iPhone). */
  function grisBorroso(c, radio) {
    var w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), px = im.data, g = new Float32Array(w * h), i;
    for (i = 0; i < w * h; i++) g[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114;
    var t = new Float32Array(w * h), y, xx, k, suma, n;
    for (y = 0; y < h; y++) { suma = 0; n = 0; for (xx = -radio; xx <= radio; xx++) { if (xx >= 0 && xx < w) { suma += g[y * w + xx]; n++; } } for (xx = 0; xx < w; xx++) { t[y * w + xx] = suma / n; var a = xx - radio, b = xx + radio + 1; if (a >= 0) { suma -= g[y * w + a]; n--; } if (b < w) { suma += g[y * w + b]; n++; } } }
    for (xx = 0; xx < w; xx++) { suma = 0; n = 0; for (y = -radio; y <= radio; y++) { if (y >= 0 && y < h) { suma += t[y * w + xx]; n++; } } for (y = 0; y < h; y++) { g[y * w + xx] = suma / n; var a2 = y - radio, b2 = y + radio + 1; if (a2 >= 0) { suma -= t[a2 * w + xx]; n--; } if (b2 < h) { suma += t[b2 * w + xx]; n++; } } }
    return { g: g, w: w, h: h };
  }
  function aLienzo(g, w, h, f) { var c = lienzo(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); for (var i = 0; i < w * h; i++) { var v = f(g[i]); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return c; }
  /* Versión con el contraste estirado (respaldo cuando la primera lectura no encuentra los campos). */
  function realzar(c) {
    var r = grisBorroso(c, 0), g = r.g, n = g.length, lo = 255, hi = 0, i, sorted = new Uint32Array(256);
    for (i = 0; i < n; i += 7) sorted[g[i] | 0]++;
    var tot = 0, c1 = 0, c2 = 0; for (i = 0; i < 256; i++) tot += sorted[i];
    for (i = 0, tot = tot; i < 256; i++) { c1 += sorted[i]; if (!lo && 0) break; if (c1 >= tot * 0.02 && lo === 255) lo = i; if (c1 >= tot * 0.6 && !c2) c2 = i; }
    hi = Math.max(c2, lo + 40);
    return aLienzo(g, r.w, r.h, function (v) { var t = (v - lo) / (hi - lo); return t <= 0 ? 0 : t >= 1 ? 255 : Math.round(t * 255); });
  }

  /* Contraste local: se resta el fondo desenfocado (sirve para cédulas fotografiadas con el número sobre un fondo oscuro o con reflejos).
     binario = true devuelve blanco y negro; si no, grises estirados. */
  function contrasteLocal(c, binario) {
    var r = grisBorroso(c, Math.max(20, Math.round(c.width / 45))), orig = grisBorroso(c, 0), g = orig.g, f = r.g, n = g.length, i, out = new Float32Array(n), lo = 1e9, hi = -1e9;
    for (i = 0; i < n; i++) { out[i] = g[i] - f[i]; if (out[i] < lo) lo = out[i]; if (out[i] > hi) hi = out[i]; }
    return aLienzo(out, r.w, r.h, function (v) { return binario ? (v < -18 ? 0 : 255) : Math.round(255 * (v - lo) / ((hi - lo) || 1)); });
  }
  /* Umbral adaptativo (media local con imagen integral): quita el sombreado gris de las celdas del balance del SMA y deja el texto en negro (autora, 08/12/2026). */
  function umbralAdaptativo(c, radio, resta) {
    var w = c.width, h = c.height, px = c.getContext('2d').getImageData(0, 0, w, h).data, W = w + 1, ii = new Float64Array(W * (h + 1)), g = new Float32Array(w * h), x, y, fila;
    for (y = 0; y < h; y++) { fila = 0; for (x = 0; x < w; x++) { var i = y * w + x; g[i] = px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114; fila += g[i]; ii[(y + 1) * W + x + 1] = ii[y * W + x + 1] + fila; } }
    var out = new Float32Array(w * h);
    for (y = 0; y < h; y++) { var y0 = Math.max(0, y - radio), y1 = Math.min(h, y + radio + 1);
      for (x = 0; x < w; x++) { var x0 = Math.max(0, x - radio), x1 = Math.min(w, x + radio + 1), n = (x1 - x0) * (y1 - y0), m = (ii[y1 * W + x1] - ii[y0 * W + x1] - ii[y1 * W + x0] + ii[y0 * W + x0]) / n; out[y * w + x] = g[y * w + x] < m - resta ? 0 : 255; } }
    return aLienzo(out, w, h, function (v) { return v; });
  }
  /* Lee una celda del balance (las sombreadas del SMA): recorte ampliado, versión suavizada y en blanco y negro para quitar la trama, y la que más caracteres trae. Las lecturas van una detrás de otra: comparten el mismo trabajador de OCR (autora, 08/12/2026). */
  function leerCelda(r, bb, x0, x1, ancho, psm, lista) {
    var y0 = Math.max(0, bb.y0 - 10), y1 = Math.min(r.height, bb.y1 + 10), a = Math.max(0, Math.round(x0)), b = Math.min(r.width, Math.round(x1)); if (b - a < 40) return Promise.resolve('');
    var f = Math.max(1, Math.min(3, ancho / (b - a))), mg = 140, base = lienzo((b - a) * f + 2 * mg, (y1 - y0) * f + 2 * mg), g = base.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, base.width, base.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(r, a, y0, b - a, y1 - y0, mg, mg, base.width - 2 * mg, base.height - 2 * mg);
    var gb = grisBorroso(base, 1), suave = aLienzo(gb.g, gb.w, gb.h, function (v) { return v < 120 ? 0 : 255; });
    var mitad = lienzo(Math.round(base.width / 2), Math.round(base.height / 2)); mitad.getContext('2d').drawImage(base, 0, 0, mitad.width, mitad.height);
    var mejor = ''; 
    return [[suave, '7'], [base, '7']].reduce(function (p, vp) { var v = vp[0];
      return p.then(function () { return reconocer(v, { tessedit_pageseg_mode: vp[1], tessedit_char_whitelist: lista }).then(function (o) { var tx = String(o.data.text || '').replace(/\s+/g, ' ').trim(); if (tx.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/g, '').length > mejor.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/g, '').length) mejor = tx; }); });
    }, Promise.resolve()).then(function () { return mejor; });
  }

  /* Esp. Política (balance del SMA), página 1: lectura con el sombreado quitado y relectura de la celda del nombre (la línea del código del estudiante) y de la fecha de elaboración. */
  function leerPrimeraPagina(r, t) {
    var ub = umbralAdaptativo(r, 20, 15), extra = [t];
    return reconocer(ub, { tessedit_pageseg_mode: '6' }).then(function (o) {
      extra.push(o.data.text);
      var ws = palabrasDe(o.data).filter(function (w) { return w.bbox; }); var cod = ws.filter(function (w) { return /^\d{9,10}$/.test(String(w.text).trim()); })[0];
      var etiqFecha = ws.filter(function (w) { return /^Elaboraci/i.test(String(w.text).trim()) && w.bbox.y0 < r.height * 0.3; })[0];
      var pn = !cod ? Promise.resolve('') : leerCelda(r, cod.bbox, cod.bbox.x1 + r.width * 0.0145, Math.min(r.width * 0.62, cod.bbox.x1 + 1150), 1200, '7', '').then(function (n) { if (n.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').length >= 6) extra.unshift('Nombre del Alumno ' + cod.text + ' ' + n.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ ]/g, ' ').replace(/\s+/g, ' ').trim()); });
      var pf = function () { return !etiqFecha ? Promise.resolve('') : leerCelda(r, etiqFecha.bbox, etiqFecha.bbox.x1 - 12, r.width, 900, '7', '0123456789/-. ').then(function (f) { var mf = /(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(20\d\d)/.exec(f); if (mf && +mf[1] >= 1 && +mf[1] <= 31 && +mf[2] >= 1 && +mf[2] <= 12) extra.unshift('Fecha de Elaboración: ' + mf[1] + '/' + mf[2] + '/' + mf[3]); }); };
      return pn.then(function () { return pf(); });
    }).then(function () {
      /* A menor tamaño la trama del sombreado se funde y la letra se lee mejor: se prueban varios anchos y se juntan los textos. */
      return [2200, 1600, 1200].reduce(function (p, ancho) { return p.then(function () { return reconocer(escalar(realzar(r), ancho), { tessedit_pageseg_mode: '6' }).then(function (o3) { extra.push(o3.data.text); }); }); }, Promise.resolve()).then(function () { return extra.join('\n'); });
    });
  }
  /* Separa el frente y el reverso de la cédula cuando vienen en la misma hoja (franja en blanco entre ambos). */
  function tarjetas(c) {
    var w = c.width, h = c.height, im = c.getContext('2d').getImageData(0, 0, w, h).data, fil = [], y, x, n, segs = [], ini = -1, vacio = 0;
    for (y = 0; y < h; y += 2) { n = 0; for (x = 0; x < w; x += 4) { var i = (y * w + x) * 4; if ((im[i] + im[i + 1] + im[i + 2]) / 3 < 235) n++; } fil.push(n > (w / 4) * 0.04); }
    for (y = 0; y < fil.length; y++) {
      if (fil[y]) { if (ini < 0) ini = y; vacio = 0; }
      else if (ini >= 0) { vacio++; if (vacio * 2 >= h * 0.025) { segs.push([ini * 2, (y - vacio + 1) * 2]); ini = -1; vacio = 0; } }
    }
    if (ini >= 0) segs.push([ini * 2, h]);
    segs = segs.filter(function (q) { return q[1] - q[0] >= h * 0.15; });
    if (segs.length < 2) return [c];
    return segs.slice(0, 2).map(function (q) { var y0 = Math.max(0, q[0] - 10), y1 = Math.min(h, q[1] + 10), t = lienzo(w, y1 - y0); t.getContext('2d').drawImage(c, 0, y0, w, y1 - y0, 0, 0, w, y1 - y0); return t; });
  }
  /* Segunda lectura SOLO de dígitos: se ubica el número impreso (palabras con cifras y puntos) y se recorta, amplía y relee con una lista cerrada de caracteres.
     Evita que un 1 salga como 4 o que falte una cifra por leer la tarjeta completa. Devuelve líneas "NÚMERO 1.026.555.377" para que parseCedula las vote. */
  function releerNumero(t) {
    return reconocer(contrasteLocal(t, false)).then(function (o) {
      var ws = palabrasDe(o.data).filter(function (w) { return w.bbox && /^[\d.,'·:;\-]{2,}$/.test(String(w.text).trim()) && /\d/.test(w.text); });
      if (!ws.length) return [];
      /* se agrupan por renglón y se elige el que reúna entre 7 y 11 cifras */
      var grupos = []; ws.forEach(function (w) {
        var cy = (w.bbox.y0 + w.bbox.y1) / 2, g = grupos.filter(function (q) { return Math.abs(q.cy - cy) < (q.h * 0.7); })[0];
        if (!g) { g = { cy: cy, h: w.bbox.y1 - w.bbox.y0, ws: [] }; grupos.push(g); } g.ws.push(w);
      });
      var mejor = null; grupos.forEach(function (g) {
        var d = g.ws.map(function (w) { return w.text; }).join('').replace(/\D/g, '').length;
        var sep = (g.ws.map(function (w) { return w.text; }).join('').match(/[.,]/g) || []).length;   /* el número impreso lleva puntos de miles; la línea del reverso y otros códigos no */
        if (d >= 6 && d <= 12 && sep >= 2 && g.h >= 12 && (!mejor || g.h > mejor.h)) mejor = g;
      });
      if (!mejor) return [];
      var x0 = Math.min.apply(null, mejor.ws.map(function (w) { return w.bbox.x0; })), x1 = Math.max.apply(null, mejor.ws.map(function (w) { return w.bbox.x1; })),
          y0 = Math.min.apply(null, mejor.ws.map(function (w) { return w.bbox.y0; })), y1 = Math.max.apply(null, mejor.ws.map(function (w) { return w.bbox.y1; })), alto = y1 - y0,
          px = Math.round(alto * 0.35), cx0 = Math.max(0, x0 - px * 2), cy0 = Math.max(0, y0 - px), cw = Math.min(t.width, x1 + px * 2) - cx0, ch = Math.min(t.height, y1 + px) - cy0;
      var f = Math.max(1, Math.min(4, 110 / alto)), rec = lienzo(cw * f, ch * f), g2 = rec.getContext('2d'); g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high'; g2.drawImage(t, cx0, cy0, cw, ch, 0, 0, rec.width, rec.height);
      var vars = [realzar(rec), contrasteLocal(rec, false), contrasteLocal(rec, true)], out = [];
      return vars.reduce(function (p, v) {
        return p.then(function () {
          return reconocer(v, { tessedit_pageseg_mode: '7', tessedit_char_whitelist: '0123456789.,' }).then(function (r) { var x = String(r.data.text || '').replace(/[\r\n]+/g, ' ').trim(); var dg = x.replace(/\D/g, ''), NU = root.PromediosNucleo;
            if (NU && dg.length === 10 && !NU.cedulaValida(dg) && NU.cedulaValida('1' + dg.slice(1))) { x = x.replace(/\d/, '1'); dg = '1' + dg.slice(1); }   /* un 1 leído como 4 (u otro símbolo) al inicio de una cédula de 10 cifras */
            if (dg.length >= 6 && (!NU || NU.cedulaValida(dg))) out.push('NÚMERO ' + x); });
        });
      }, Promise.resolve()).then(function () { return out; });
    }).catch(function () { return []; });
  }
  /* Línea de lectura del reverso ("A-0112100-18115712-M-0003482039-20040722"): franja inferior, ampliada y leída solo con dígitos y guiones. Sirve para contrastar el número del frente. */
  function releerLinea(u) {
    var out = [], alturas = [0.2, 0.3];
    return alturas.reduce(function (p, fr) {
      return p.then(function () {
        var hh = Math.round(u.height * fr), y0 = u.height - hh, f = Math.max(1, Math.min(3, 2600 / u.width)), c = lienzo(u.width * f, hh * f), g = c.getContext('2d');
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(u, 0, y0, u.width, hh, 0, 0, c.width, c.height);
        return [realzar(c), contrasteLocal(c, false)].reduce(function (q, v) {
          return q.then(function () { return reconocer(v, { tessedit_pageseg_mode: '6', tessedit_char_whitelist: '0123456789-MFPA' }).then(function (r) { String(r.data.text || '').split(/\r?\n/).forEach(function (l) { if (/\d{9,11}/.test(l) && /-/.test(l)) out.push(l.replace(/\s+/g, '')); }); }); });
        }, Promise.resolve());
      });
    }, Promise.resolve()).then(function () { return out; }).catch(function () { return []; });
  }
  function leerTarjetas(r, textoBase) {
    var cs = tarjetas(r), todo = [textoBase];
    return cs.reduce(function (p, t) { return p.then(function () { return reconocer(contrasteLocal(t, false)).then(function (o) { todo.unshift(o.data.text); }); }); }, Promise.resolve()).then(function () {
      if (tieneLinea(todo.join('\n'))) return;
      /* la línea de lectura (letra muy pequeña al pie del reverso) se lee aparte: solo la franja inferior de la última tarjeta */
      var u = cs[cs.length - 1], hh = Math.round(u.height * 0.22), fr = lienzo(u.width, hh); fr.getContext('2d').drawImage(u, 0, u.height - hh, u.width, hh, 0, 0, u.width, hh);
      return reconocer(contrasteLocal(fr, false)).then(function (o) { todo.unshift(o.data.text); });
    }).then(function () {
      return cs.reduce(function (p, t) { return p.then(function () { return releerNumero(t).then(function (ls) { ls.forEach(function (l) { todo.push(l); }); }); }); }, Promise.resolve());
    }).then(function () {
      if (tieneLinea(todo.join('\n'))) return;
      return releerLinea(cs[cs.length - 1]).then(function (ls) { ls.forEach(function (l) { todo.push(l); }); });
    }).then(function () {
      if (cedulaCompleta(todo.join('\n'))) return todo.join('\n');
      return cs.reduce(function (p, t) { return p.then(function () { return reconocer(contrasteLocal(t, true)).then(function (o) { todo.splice(cs.length, 0, o.data.text); }); }); }, Promise.resolve()).then(function () { return todo.join('\n'); });
    });
  }
  function tieneLinea(t) { return /-M?F?-?(\d{9,11})-\d{8}/.test(t) || /-[MF]-(\d{9,11})-/.test(t) || /[MmFf]{1,2}\d{6,7}\s?COL(\d{9,11})/.test(t); }
  function cedulaCompleta(t) {
    var num = /(?:N[UÚ]MERO|NUIP)\s*:?\s*([\d.\s]{6,14})/i.exec(t), ok = num && num[1].replace(/\D/g, '').length >= 6;
    var lin = /-M?F?-?(\d{9,11})-\d{8}/.test(t) || /-[MF]-(\d{9,11})-/.test(t) || /[MmFf]{1,2}\d{6,7}\s?COL(\d{9,11})/.test(t);
    return !!(ok && lin);
  }

  /* Recuadro sombreado de totales: se desenfoca, se amplía y se prueba con varios umbrales (el texto sobre fondo gris no se lee bien directo). */
  function leerTotales(c, palabras) {
    var ref = palabras.filter(function (w) { return /PROMEDIO/i.test(w.text); }).sort(function (a, b) { return b.bbox.y0 - a.bbox.y0; })[0];
    if (!ref) return Promise.resolve('');
    var y0 = Math.max(0, ref.bbox.y0 - 18), y1 = Math.min(c.height, ref.bbox.y1 + 60), banda = lienzo(c.width, y1 - y0);
    banda.getContext('2d').drawImage(c, 0, y0, c.width, y1 - y0, 0, 0, c.width, y1 - y0);
    var ampl = lienzo(banda.width * 2, banda.height * 2); ampl.getContext('2d').drawImage(banda, 0, 0, ampl.width, ampl.height);
    var gb = grisBorroso(ampl, 2), px = gb.g, suma = 0, n = 0; for (var i = 0; i < px.length; i += 4) { suma += px[i]; n++; }
    var media = suma / n, umbrales = [media * 0.78, media * 0.88, media * 0.95], textos = [];
    return umbrales.reduce(function (p, u) {
      return p.then(function () {
        var t = aLienzo(px, gb.w, gb.h, function (v) { return v < u ? 0 : 255; });
        return reconocer(t).then(function (r) { textos.push(r.data.text); });
      });
    }, Promise.resolve()).then(function () { return textos.join('\n'); });
  }

  /* PDF → texto (si hay capa de texto) y lienzos de las páginas */
  function pdfLibre() { return script('vendor/pdf.min.js').then(function () { root.pdfjsLib.GlobalWorkerOptions.workerSrc = BASE + 'vendor/pdf.worker.min.js'; return root.pdfjsLib; }); }
  function pdfTexto(pag) {
    return pag.getTextContent().then(function (tc) {
      var filas = [];
      tc.items.forEach(function (it) { if (!it.str || !it.str.trim()) return; var y = Math.round(it.transform[5] / 3); var f = filas.filter(function (r) { return Math.abs(r.y - y) <= 1; })[0]; if (!f) { f = { y: y, p: [] }; filas.push(f); } f.p.push({ x: it.transform[4], t: it.str }); });
      return filas.sort(function (a, b) { return b.y - a.y; }).map(function (f) { return f.p.sort(function (a, b) { return a.x - b.x; }).map(function (p) { return p.t; }).join(' '); }).join('\n');
    });
  }
  function pdfLienzo(pag, escala) { var v = pag.getViewport({ scale: escala }), c = lienzo(v.width, v.height); return pag.render({ canvasContext: c.getContext('2d'), viewport: v }).promise.then(function () { return c; }); }

  function leer(file, tipo, progreso) {
    progreso = progreso || function () {};
    var esPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
    var res = { texto: '', escaneado: false, imagenes: [], avisos: [] };
    function ocrLienzos(lienzos) {
      res.escaneado = true; res.paginas = lienzos.length; var textos = [], politica = tipo === 'balance' && lienzos.length >= 3, hallado = false;   /* un balance de 3 páginas o más es siempre el de Esp. Política (autora, 09/12/2026) */   /* Esp. Política y Estrategia Marítima (balance del SMA): solo se leen la página 1 (programa, nombre y fechas) y la 3 (promedio) (autora, 08/12/2026) */
      return lienzos.reduce(function (p, c, i) {
        return p.then(function () {
          if (politica && (i === 1 || (i >= 2 && hallado))) return;   /* la 2 no se lee; de la 3 en adelante se lee hasta encontrar el promedio */
          progreso('Leyendo página ' + (i + 1) + ' de ' + lienzos.length + '…');
          if (tipo === 'cedula') c = recortarContenido(c, 2800);
          return mejorGiro(c, tipo).then(function (g) {
            var r = rotar(c, g); res.imagenes.push(jpeg(r, 1500, 0.7));
            return reconocer(r).then(function (o) {
              var t = o.data.text;
              if (tipo === 'cedula' && !cedulaCompleta(t)) {   /* respaldo: foto oscura o con reflejos → se vuelve a leer con el contraste corregido */
                progreso('Mejorando la lectura de la cédula…');
                return leerTarjetas(r, t).then(function (tt) { textos.push(tt); });
              }
              if (tipo !== 'balance') { textos.push(t); return; }
              if (i === 0 && /POL[IÍ]TICA\s+Y\s+ESTRATEGIA/i.test(t)) politica = true;
              if (politica) {
                var conProm = function (x) { return /PROMEDIO\s+\w*\s*ACUMULADO\D{0,25}\d{1,2}[.,]\d{1,3}/i.test(x); };
                if (i === 0) {
                  /* Página 1: el nombre y las fechas van en celdas sombreadas y el OCR directo suele perderlos. Si falta alguno, se relee con el fondo quitado y se lee aparte la celda del nombre y la de la fecha (autora, 08/12/2026). */
                  var hayNombre = /\b\d{8,10}\s+[A-ZÁÉÍÓÚÑ]{3,}\s+[A-ZÁÉÍÓÚÑ]{3,}\s+[A-ZÁÉÍÓÚÑ]{3,}/.test(t), hayFecha = /\d{1,2}\s*[\/\-.]\s*\d{1,2}\s*[\/\-.]\s*20(?:2[3-9]|[3-9]\d)(?!\d)/.test(t);
                  if (hayNombre && hayFecha) { textos.push(t); return; }
                  progreso('Mejorando la lectura de la primera página…');
                  return leerPrimeraPagina(r, t).then(function (x) { textos.push(x); });
                }
                if (conProm(t)) { hallado = true; textos.push(t); return; }
                if (!/ACUMULADO/i.test(t)) { return; }   /* esta página no es la del promedio: se sigue con la siguiente */
                return reconocer(realzar(r)).then(function (o2) {
                  textos.push(t + '\n' + o2.data.text); if (conProm(o2.data.text)) { hallado = true; return; }
                  /* El número va en una celda sombreada a la derecha de la etiqueta: se lee solo esa celda (autora, 08/12/2026). */
                  var ac = palabrasDe(o.data).filter(function (w) { return w.bbox && /^Acumulado/i.test(String(w.text).trim()); }).sort(function (a, b) { return b.bbox.y0 - a.bbox.y0; })[0];
                  if (!ac) return;
                  return leerCelda(r, ac.bbox, ac.bbox.x1 + 10, Math.min(r.width, ac.bbox.x1 + r.width * 0.3), 700, '7', '0123456789.,').then(function (v) {
                    var m = /(\d{1,2})\s*[.,]\s*(\d{3})/.exec(v || ''); if (m) { textos.push('Promedio Condenado Acumulado ' + m[1] + '.' + m[2]); hallado = true; }
                  });
                });
              }
              return leerTotales(r, palabrasDe(o.data)).then(function (extra) {
                var todo = t + '\n' + extra, hayPeriodo = /terminaci[oó]n\D{0,12}\d{4}\s*[-–]\s*[12]/i.test(todo), hayProm = /PROMEDIO\s+PONDERADO\D{0,25}\d{1,2}[.,]\d{1,3}/i.test(todo);
                if (hayPeriodo && hayProm) { textos.push(todo); return; }
                return reconocer(realzar(r)).then(function (o2) { textos.push(todo + '\n' + o2.data.text); });
              });
            });
          });
        });
      }, Promise.resolve()).then(function () { res.texto = textos.join('\n'); return res; });
    }
    if (!esPdf) return cargarImagen(file).then(function (im) { var c = lienzo(im.width, im.height); c.getContext('2d').drawImage(im, 0, 0); return ocrLienzos([escalar(c, 2600)]); });
    return file.arrayBuffer().then(function (buf) {
      return pdfLibre().then(function (lib) { return lib.getDocument({ data: new Uint8Array(buf), useSystemFonts: false, standardFontDataUrl: BASE + 'vendor/standard_fonts/' }).promise; }).then(function (pdf) {
        var n = Math.min(pdf.numPages, 8), idx = []; for (var i = 1; i <= n; i++) idx.push(i);
        var textos = [], pags = [];
        return idx.reduce(function (p, i) { return p.then(function () { return pdf.getPage(i).then(function (pg) { pags.push(pg); return pdfTexto(pg).then(function (t) { textos.push(t); }); }); }); }, Promise.resolve()).then(function () {
          var t = textos.join('\n'), util = t.replace(/\s+/g, '').length;
          if (util >= 120 && (tipo !== 'cedula' || /NUMERO|N[ÚU]MERO|APELLIDOS/i.test(t))) {
            res.texto = t; res.paginas = pdf.numPages;     /* PDF digital: se lee directo, sin OCR */
            /* Se guardan también las imágenes de las páginas para que Estadística pueda ver el documento si hay que revisarlo. */
            return pags.slice(0, 3).reduce(function (p, pg) { return p.then(function () { return pdfLienzo(pg, 2.5).then(function (c) { res.imagenes.push(jpeg(c, 1600, 0.72)); }); }); }, Promise.resolve()).catch(function () {}).then(function () { return res; });
          }
          progreso('Documento escaneado: preparando la lectura…');
          return pags.reduce(function (p, pg) { return p.then(function (arr) { return pdfLienzo(pg, 4).then(function (c) { arr.push(c); return arr; }); }); }, Promise.resolve([])).then(ocrLienzos);
        });
      });
    });
  }
  function terminar() { if (worker) { worker.terminate(); worker = null; workerP = null; } }
  /* Convierte la primera página de un PDF (base64) en una imagen JPEG de alta calidad (se usa para que el certificado no sea editable). */
  function pdfAImagen(base64, escala) {
    var bin = atob(base64), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return pdfLibre().then(function (lib) { return lib.getDocument({ data: u8, useSystemFonts: false, standardFontDataUrl: BASE + 'vendor/standard_fonts/' }).promise; }).then(function (pdf) { return pdf.getPage(1); }).then(function (pg) {
      return pdfLienzo(pg, escala || 3.5).then(function (c) { return c.toDataURL('image/jpeg', 0.92); });
    });
  }
  root.Lector = { leer: leer, precalentar: function () { return ocrWorker().catch(function () {}); }, terminar: terminar, jpeg: jpeg, pdfAImagen: pdfAImagen, _prueba: { tarjetas: tarjetas, recortarContenido: recortarContenido, contrasteLocal: contrasteLocal } };
})(window);
