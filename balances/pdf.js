/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/* Balance Académico · PDF con la geometría del formato oficial (EDUCA-FT-009-JINEN).
   Página 612 pt de ancho; alto Carta (792) u Oficio (936) según lo que ocupe el balance. Arial (Helvetica en jsPDF), notas con coma y 3 decimales.
   Uso: BalancePDF.generar(jsPDF, {prog, estado, res, logo, marca, firmas}) → doc jsPDF */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BalancePDF = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var X = { area0: 36.6, area1: 50.2, cod0: 50.4, cod1: 95.4, vig0: 96.1, vig1: 246.0, ccod0: 246.7, ccod1: 292.7,
            cnom0: 293.4, cnom1: 453.9, cre0: 454.7, cre1: 494.0, not0: 494.7, not1: 534.1, hab0: 534.8, hab1: 574.2 };
  var LEFT = 36.6, RIGHT = 574.9, G0 = 6, G = G0, TOP = 113.4 + G, PITCH = 10.44, PITCH_MAX = 15.6, LINEA = [115, 115, 115];   // LINEA: gris de líneas y bordes   // G: espacio en blanco entre el título y el bloque de datos
  var LOGO_X = 83.0, TC = (LOGO_X + 0.7 + 453.9) / 2;   // celda del logo angosta (autora, 05/12/2026); TC: centro del título
  var CARTA = 792, OFICIO = 936, BAJO = 141, SIN_OBS = 24, SUBE_FIRMAS = 9;   // BAJO: del fin de la tabla al borde de la hoja (totales, observaciones, firmas y margen)
  var AZUL = [226, 238, 250], AZUL2 = [218, 233, 248], GRIS = [242, 242, 242];

  function fmt(n) { return (Math.round(Number(n) * 1000) / 1000).toFixed(3).replace('.', ','); }
  function fmtCred(c) { return c > 0 ? String(c).replace('.', ',') : ''; }

  function partirEtiqueta(t) {
    t = String(t || '');
    var i = t.indexOf('(');
    if (i > 0) return [t.slice(0, i).trim(), t.slice(i)];
    i = t.indexOf(':');
    if (i > 0) return [t.slice(0, i + 1), t.slice(i + 1).trim()];
    var m = t.match(/\s\d+\s*cr[eé]ditos/i);
    if (m) return [t.slice(0, m.index), t.slice(m.index + 1)];
    return [t, ''];
  }

  /* Título de la columna del pénsum: «PÉNSUM 2025-2» (el año de la reforma, sin las palabras «reforma» ni «vigente»); solo si el programa no tiene reforma escrita dice «PÉNSUM VIGENTE» (autora, 05/12/2026) */
  function tituloPensum(prog) {
    var n = String((prog && prog.pensumNombre) || '').replace(/\b(reforma|plan de estudios|p[eé]nsum)\b/gi, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
    return !n || n === 'VIGENTE' ? 'PÉNSUM VIGENTE' : 'PÉNSUM ' + n;
  }
  function generar(JsPDF, o) {
    var G = G0;   // espacio en blanco del encabezado: se reduce solo cuando hace falta más espacio (autora, 05/12/2026)
    var prog = o.prog, e = o.estado, res = o.res;
    /* La constancia dice quién valida: «…validado por el Jefe de Programa de Administración Marítima - DV NOMBRE.» Solo en el PDF, para no cambiar el texto que el Jefe ya aprobó (autora, 05/12/2026) */
    var jf = (o.firmas && o.firmas.jefe) || {}, jfNom = String(jf.nombre || '').replace(/\s+/g, ' ').trim().split(' ').map(function (w, i) {   // grado (primera palabra) en mayúscula; el resto capitalizado, salvo artículos y preposiciones
      var m = w.toLowerCase();
      if (i === 0 && /^(DO|OD|DV|PD|DR|DRA|ALM|VALM|CALM|CN|CF|CC|TN|TF|TC|MY|CT|ST|SS|ALF|CR|BG|MG|TE|SP|SM|PLT|CD|GM|ASP|CPT|TTE|CTE|SMC|SMP|SV|SJ|CP|CS|TK|TCCIM|MYCIM|TECIM|STCIM|DC|S[1-9])\d*$/i.test(w)) return w.toUpperCase();   // grado, a veces con número (DO1, PD2)
      if (i === 1 && /^\d+$/.test(w) && /^(DO|OD|DV|PD|DR|DRA)\d*$/i.test(String(jf.nombre || '').trim().split(/\s+/)[0])) return w;   // número suelto después del grado civil   // solo el grado va en mayúscula; un nombre sin grado (ej. Beyty) se capitaliza
      return i > 0 && /^(de|del|la|las|los|el|y|e)$/.test(m) ? m : m.charAt(0).toUpperCase() + m.slice(1);
    }).join(' ');
    var jfProg = String(jf.programa || (prog && prog.nombre) || '').trim();   // trae « (E)» al final cuando el Jefe es encargado: también debe salir en las observaciones (autora, 09/12/2026)
    var jfTxt = 'Jefe de Programa' + (jfProg ? ' de ' + jfProg : '') + (jfNom ? ' - ' + jfNom : '');
    var notasPdf = ((res && res.notasAuto) || []).map(function (t) { return String(t).replace(/validadas por el Jefe de Programa\.$/, 'validadas por el ' + jfTxt + '.'); });
    /* la frase «…revisado y validado por el Jefe de Programa de X - NOMBRE.» va SIEMPRE al final, después de lo que escribe el Jefe (autora, 06/12/2026) */
    var esVal = function (t) { return / validad[oa]s? por el Jefe de Programa/.test(t); };
    var obsTodas = notasPdf.filter(function (t) { return !esVal(t); }).concat([String(e.observaciones || '').replace(/\s+/g, ' ').trim()], notasPdf.filter(esVal)).filter(Boolean).join('\n');   // notas automáticas + texto del jefe + validación
    var sinFirmas = !!res.invalido || res.completo === false;   // por corregir o incompleto: las firmas y el QR solo se ven cuando lo corrijan (autora, 06/12/2026)
    var invalido = !!res.invalido;   // balance por corregir: solo queda la advertencia en rojo, sin firmas ni QR (autora, 06/12/2026)
    if (invalido) obsTodas = '';
    var hayObs = !!obsTodas || !!res.obsRoja;   // sin observaciones no se dibuja el cuadro y las firmas suben
    /* Los renglones de OBSERVACIONES de más (pasados de 3) agrandan el cuadro y bajan las firmas: ese espacio se reserva antes de escoger la hoja y apretar la tabla, para que las firmas no se salgan de la página ni de la impresión (autora, 05/12/2026) */
    var extraObsPre = 0;
    if (hayObs) {
      var med = new JsPDF({ unit: 'pt', format: [612, CARTA], orientation: 'portrait' });
      med.setFont('helvetica', 'bold'); med.setFontSize(6.1);
      var mx0 = 41.5 + med.getTextWidth('OBSERVACIONES:') + 4, mAncho = 571.0 - 41.5;
      med.setFont('helvetica', 'normal'); med.setFontSize(6.1);
      var ml1 = med.splitTextToSize(obsTodas.replace(/\s*\n\s*/g, ' '), 571.0 - mx0), mn = 1 + (ml1.length > 1 ? med.splitTextToSize(ml1.slice(1).join(' '), mAncho).length : 0);
      extraObsPre = Math.max(0, mn - 3) * 7.4;   // sin tope de renglones: si no caben en una hoja pasan a la segunda página (autora, 05/12/2026)
    }
    var notasPie = [];   // notas debajo del cuadro de observaciones: qué significa cada marca
    var cuenta = function (k) { return res.lineas.filter(function (l) { return l[k]; }).length; };   // cuántas materias llevan cada marca, entre paréntesis (autora, 05/12/2026)
    if (cuenta('actDipl')) notasPie.push('(ACT.) Asignatura actualizada con el Diplomado de Actualización, sin nota. (' + cuenta('actDipl') + ')');
    var nHomExt = res.lineas.filter(function (l) { return l.hom && l.ext; }).length, nHomPro = cuenta('hom') - nHomExt;
    if (nHomPro) notasPie.push('* Asignatura homologada. (' + nHomPro + ')');
    if (nHomExt) notasPie.push('\u00a4 Asignatura homologada de otra universidad. (' + nHomExt + ')');   // las de otra universidad llevan otra marca (autora, 06/12/2026)
    if (cuenta('suf')) notasPie.push('** Asignatura aprobada por examen de suficiencia. (' + cuenta('suf') + ')');
    if (cuenta('fuera')) notasPie.push('+ Asignatura cargada por fuera del SMA. (' + cuenta('fuera') + ')');
    if (cuenta('dirigida')) { var pd = []; res.lineas.forEach(function (l) { if (l.dirigida && l.desde && pd.indexOf(l.desde) < 0) pd.push(l.desde); }); notasPie.push('# Asignatura dirigida' + (pd.length ? ' (' + pd.join('; ') + ')' : '') + '. (' + cuenta('dirigida') + ')'); }
    var notaLinea = notasPie.join('      ');   // todas las notas en una sola fila (autora, 05/12/2026)
    var BAJOX = (hayObs ? BAJO + extraObsPre : BAJO - SIN_OBS) + (notaLinea ? 8.4 : 0);
    // los renglones del encabezado (nombre, programa y títulos de columnas) miden lo mismo que los de materias
    function topDe(hr) { return 113.4 + G + 2 * (hr - 11) + (hr - 12.4) + (G - 4.1); }   // el hueco sobre la tabla es igual al hueco sobre el bloque de datos
    var lineasPre = res.lineas.filter(function (l) { return l.kind !== 'optvacia'; }).length;
    /* Si las observaciones son tan largas que ni en Oficio, con los espacios del encabezado al mínimo y los renglones un poco más apretados, caben junto con las firmas, el cuadro de observaciones, las notas y las firmas pasan a una segunda página (autora, 05/12/2026) */
    var PITCH_MIN = 9.6, gAntes = G; G = 2.2;
    var cabeSolo = topDe(PITCH_MIN) + lineasPre * PITCH_MIN + BAJOX <= OFICIO; G = gAntes;
    var dosPaginas = hayObs && !cabeSolo, hojasTot = dosPaginas ? 2 : 1;
    if (dosPaginas) BAJOX = 60;   // en la primera página solo quedan la tabla y la franja de totales
    // Carta si cabe; si no, Oficio. Solo si ni así cabe, se aprietan los renglones.
    if (topDe(PITCH) + lineasPre * PITCH + BAJOX > OFICIO) G = 2.2;   // ni en Oficio cabe: primero se achican los dos espacios en blanco del encabezado, antes de apretar los renglones
    var H = dosPaginas || topDe(PITCH) + lineasPre * PITCH + BAJOX <= CARTA ? CARTA : OFICIO;   // una sola hoja: Carta si cabe, si no Oficio; si no cabe en una Oficio, dos hojas Carta (autora, 05/12/2026)
    var doc = new JsPDF({ unit: 'pt', format: [612, H], orientation: 'portrait', compress: true });
    (function (d) {   // los nombres escritos con tilde «descompuesta» (I + ´) salían mal en el PDF: se normalizan siempre a una sola letra (Í)
      var t0 = d.text, w0 = d.getTextWidth, nf = function (s) { return typeof s === 'string' ? s.normalize('NFC') : Array.isArray(s) ? s.map(nf) : s; };
      d.text = function (s) { var a = Array.prototype.slice.call(arguments); a[0] = nf(s); return t0.apply(d, a); };
      d.getTextWidth = function (s) { return w0.call(d, nf(s)); };
    })(doc);
    doc.setProperties({ title: 'Balance Académico - ' + (e.estudiante.nombres + ' ' + e.estudiante.apellidos).trim(), creator: 'Portal ENAP' });
    var lineas = res.lineas.filter(function (l) { return l.kind !== 'optvacia'; });
    var N = lineas.length;
    var HR = PITCH_MAX, pitch = PITCH_MAX;
    for (var it0 = 0; it0 < 6; it0++) { pitch = Math.min(PITCH_MAX, (H - BAJOX - (2 * pitch - 19.7) - topDe(HR)) / Math.max(N, 1)); HR = pitch; }
    var E1 = HR - 11, GB = G + 2 * E1, GC = GB + (G - 0.8 - 3.3), GT = GC + (HR - 12.4), TOP = topDe(HR);
    var T = TOP + N * pitch;                   // fin de la tabla
    var fs = 6.1 * Math.min(1.1, pitch / PITCH * 1.04);

    function textoEl(s, x, y, size, maxW, rgb) {   // nombres de asignaturas: mismo tamaño de letra; si no caben se cortan con puntos suspensivos
      s = String(s == null ? '' : s); if (!s) return;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(size);
      if (doc.getTextWidth(s) > maxW) { while (s.length > 1 && doc.getTextWidth(s + '…') > maxW) s = s.slice(0, -1); s = s.replace(/[\s,;:(]+$/, '') + '…'; }
      texto(s, x, y, size, false, 'left', undefined, rgb);
    }
    function negro(x0, y0, x1, y1) { doc.setFillColor(LINEA[0], LINEA[1], LINEA[2]); doc.rect(x0, y0, x1 - x0, y1 - y0, 'F'); }
    function gris(x0, y0, x1, y1) { doc.setFillColor(GRIS[0], GRIS[1], GRIS[2]); doc.rect(x0, y0, x1 - x0, y1 - y0, 'F'); }
    function fondo(c, x0, y0, x1, y1) { doc.setFillColor(c[0], c[1], c[2]); doc.rect(x0, y0, x1 - x0, y1 - y0, 'F'); }
    function texto(s, x, y, size, bold, align, maxW, rgb) {
      s = String(s == null ? '' : s); if (!s) return;
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      var z = size; doc.setFontSize(z);
      if (maxW) { var w = doc.getTextWidth(s); if (w > maxW) { z = size * maxW / w; doc.setFontSize(z); } }
      if (rgb) doc.setTextColor(rgb[0], rgb[1], rgb[2]); else doc.setTextColor(0, 0, 0);
      doc.text(s, x, y, { align: align || 'left', baseline: 'alphabetic' });
      doc.setFontSize(size);
    }


    /* marca de agua */
    function marcaAgua() {
    if (o.marca) {
      try {
        doc.saveGraphicsState();
        doc.setGState(new doc.GState({ opacity: o.opacidadMarca || 1 }));
        doc.addImage(o.marca, 'PNG', 297.45 - 342 * 1.3 / 2, 454.0 - 503.2 * 1.3 / 2 + (H - 972) / 2, 342 * 1.3, 503.2 * 1.3);   // más angosta: antes se veía estirada a lo ancho
        doc.restoreGraphicsState();
      } catch (err) { /* sin marca de agua */ }
    }
    }
    marcaAgua();

    /* franjas azules (encabezado de tabla, columna de áreas, totales) */
    fondo(AZUL, LEFT, 100.0 + GC, 574.7, 113.2 + GT);       // entre el bloque de datos y la tabla queda un espacio en blanco de 4 pt
    var finPensum = T, iOpt = -1;
    lineas.forEach(function (l, i) { if (iOpt < 0 && l.kind === 'opt') iOpt = i; });
    if (iOpt >= 0) finPensum = TOP + iOpt * pitch;
    fondo(AZUL, LEFT, TOP - 0.3, X.area1, finPensum + 0.3);
    /* electivas: el fondo del rótulo queda blanco (autora, 05/12/2026) */

    /* encabezado (caja del título): se repite en la segunda página cuando las observaciones y las firmas pasan a ella */
    function cabecera(pag, tot) {
    negro(37.0, 36.1, 574.9, 36.8); negro(37.0, 72.1, 574.9, 72.9);
    negro(36.2, 36.1, 37.0, 72.9); negro(LOGO_X, 36.8, LOGO_X + 0.7, 72.9); negro(453.9, 36.8, 454.7, 72.9); negro(574.2, 36.8, 574.9, 72.9);
    gris(LOGO_X + 0.7, 54.1, 453.9, 54.9); gris(454.7, 54.1, 574.2, 54.9); gris(534.1, 54.9, 534.8, 72.1);
    if (o.logo) { try { doc.addImage(o.logo, 'PNG', (37.0 + LOGO_X) / 2 - 10.35, 37.9, 20.7, 32.0); } catch (err) {} }

    var h = prog.encabezado;
    texto(h.titulo || 'BALANCE ACADÉMICO', TC, 49.0, 10.7, true, 'center');
    // “Proceso: Educación” y “Código: …” con la etiqueta en negrilla
    function etiquetaValor(linea, cx, y, size) {
      var i = linea.indexOf(':');
      var a = i > 0 ? linea.slice(0, i + 1) : '', b = i > 0 ? linea.slice(i + 1).trim() : linea;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(size); var wa = doc.getTextWidth(a + ' ');
      doc.setFont('helvetica', 'normal'); var wb = doc.getTextWidth(b);
      var x0 = cx - (wa + wb) / 2;
      texto(a, x0, y, size, true); texto(b, x0 + wa, y, size, false);
    }
    etiquetaValor(h.proceso || 'Proceso: Educación', TC, 60.8, 6.1);
    etiquetaValor(h.codigo || 'Código: EDUCA-FT-009-JINEN', TC, 69.8, 6.1);
    etiquetaValor(h.autoridad || 'Autoridad: JINEN', 514.5, 47.5, 6.8);
    texto('Rige a partir de:', 495.3, 61.4, 6.1, true, 'center');
    texto(h.rige || '', 495.3, 69.3, 6.1, false, 'center');
    texto('Página', 555.5, 61.3, 6.1, false, 'center');
    (function () {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(6.1); var a = doc.getTextWidth(String(pag)), a2 = doc.getTextWidth(String(tot));
      doc.setFont('helvetica', 'normal'); var b = doc.getTextWidth(' de ');
      var tw = a + b + a2, x0 = 555.5 - tw / 2;
      texto(String(pag), x0, 69.2, 6.1, true); texto(' de ', x0 + a, 69.2, 6.1, false); texto(String(tot), x0 + a + b, 69.2, 6.1, true);
    })();
    }
    /* encabezado */
    negro(37.0, 72.1 + G, 574.9, 72.9 + G); negro(37.0, 95.6 + GB, 574.9, 96.3 + GB);                  // cierra el bloque de datos
    negro(37.0, 99.6 + GC, 574.9, 100.3 + GC); negro(37.0, 112.7 + GT, 574.9, 113.4 + GT);   // encabezado de la tabla
    negro(36.2, 72.1 + G, 37.0, 96.3 + GB); negro(453.9, 72.1 + G, 454.7, 96.3 + GB); negro(574.2, 72.1 + G, 574.9, 96.3 + GB);
    /* sin la línea entre «Nombres y apellidos» y «Programa académico», ni entre «Fecha elaboración» y «Periodo de terminación» (autora, 05/12/2026) */

    cabecera(1, hojasTot);

    var nombreCompleto = (e.estudiante.nombres + ' ' + e.estudiante.apellidos).replace(/\s+/g, ' ').trim().toUpperCase();
    // las dos filas del bloque de datos van centradas verticalmente en su celda (72,9–83,9 y 84,6–95,6)
    var Y1 = 72.9 + G + HR / 2 + 2.3 + 1.3, Y2 = 84.6 + G + E1 + HR / 2 + 2.3 - 1.3;   // nombres y fecha un poco más abajo, programa y periodo un poco más arriba (autora, 05/12/2026)
    texto('NOMBRES Y APELLIDOS:', 47.4, Y1, 6.5, true);
    function xIzq(etq) { doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5); return 47.4 + doc.getTextWidth(etq) + 3.2; }   // el nombre y el programa van pegados a los dos puntos de su etiqueta (autora, 05/12/2026)
    texto(nombreCompleto, xIzq('NOMBRES Y APELLIDOS:'), Y1, 6.5, false, 'left', 400);
    texto('PROGRAMA ACADÉMICO:', 47.4, Y2, 6.5, true);
    texto(String(prog.nombre || '').toUpperCase(), xIzq('PROGRAMA ACADÉMICO:'), Y2, 6.5, false, 'left', 400);
    function xValor(etq) { doc.setFont('helvetica', 'bold'); doc.setFontSize(6.1); return 458.5 + doc.getTextWidth(etq) + 3.2; }   // el valor va pegado a los dos puntos de su etiqueta, con un espacio
    texto('Fecha elaboración:', 458.5, Y1, 6.1, true);
    /* Fecha de elaboración (autora, 08/12/2026): la del día en que el Decano firmó el balance; mientras no lo firme, la de hoy. Al rehacer se fija la del Decano con window.__FECHA_ELAB. Siempre en hora de Colombia. */
    var fdec = o.firmas && o.firmas.decano && o.firmas.decano.fecha, hoy = (typeof window !== 'undefined' && window.__FECHA_ELAB) ? new Date(window.__FECHA_ELAB) : (fdec && !isNaN(new Date(fdec).getTime()) ? new Date(fdec) : new Date());
    var pf = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(hoy).forEach(function (x) { pf[x.type] = x.value; });
    texto(+pf.day + '/' + +pf.month + '/' + pf.year, xValor('Fecha elaboración:'), Y1, 6.1, false);
    texto('Periodo de terminación:', 458.5, Y2, 6.1, true);
    texto(res.periodoTerm, xValor('Periodo de terminación:'), Y2, 6.1, false);

    /* títulos de columnas */
    var by = 100.3 + GC + HR / 2 + 1.7;
    texto('COD.', 72.9, by, 6.1, true, 'center'); texto(tituloPensum(prog), 100.4, by, 6.1, true);   // con una reforma de pénsum (p. ej. «Reforma Pénsum 2023») el título lleva su nombre y no «vigente» (autora, 05/12/2026)
    texto('COD.', 269.7, by, 6.1, true, 'center'); texto('PÉNSUM CURSADO', 297.7, by, 6.1, true);   // la columna de código del pénsum cursado es más ancha (autora, 04/12/2026): caben códigos como EPA01646
    texto('CRÉDITOS', 474.8, by, 6.1, true, 'center'); texto('NOTA', 514.9, by, 6.1, true, 'center'); texto('HAB.', 555.0, by, 6.1, true, 'center');

    /* separadores finos entre filas */
    var segs = [[X.cod0, X.cod1], [X.vig0, X.vig1], [X.ccod0, X.ccod1], [X.cnom0, X.cnom1], [X.cre0, X.cre1], [X.not0, X.not1], [X.hab0, X.hab1]];
    lineas.forEach(function (l, i) {
      var y = TOP + (i + 1) * pitch - 0.3;
      var desde = l.kind === 'opt' ? 2 : 0;
      for (var s = desde; s < segs.length; s++) gris(segs[s][0], y - 0.7, segs[s][1], y);
    });

    /* filas */
    var gruposOpt = {};
    doc.setFont('helvetica', 'normal'); doc.setFontSize(fs); var XM = 514.4 + doc.getTextWidth('10,000') / 2 + 1.4;   // una sola columna de marcas, alineada verticalmente a la derecha del número (la misma posición para todas las filas) (autora, 05/12/2026)
    var AZUL_PC = [30, 94, 168];   // color de «POR CURSAR CCP»: azul, nunca rojo (el rojo es solo para errores y notas bajas)
    lineas.forEach(function (l, i) {
      var y = TOP + i * pitch + 7.0 * pitch / PITCH;
      if (l.kind !== 'opt') {
        texto(l.codVig, 72.9, y, fs, false, 'center', 42);   // columnas de código más anchas: los códigos largos (POS500360…) caben con su tamaño normal (autora, 05/12/2026)
        textoEl(l.nombreVig, 100.4, y, fs, X.vig1 - 100.4 - 2, l.porCursar ? AZUL_PC : null);   // balance previo: lo que falta, en azul (autora, 14/12/2026)   // el nombre de la materia queda separado ~1,5 mm del borde (autora, 04/12/2026)
      } else (gruposOpt[l.bloque] = gruposOpt[l.bloque] || []).push(i);
      texto(l.actDipl ? '—' : l.cod, 269.7, y, fs, false, 'center', 40);   // Diplomado Act.: una raya en código y nombre en vez de «Diplomado de Actualización» (autora, 08/12/2026)
      var marca = l.suf ? '**' : l.hom ? (l.ext ? '\u00a4' : '*') : l.fuera ? '+' : l.dirigida ? '#' : '';   // el asterisco va sobre la nota (arriba a la derecha del número), en verde; el nombre no se corre (autora, 05/12/2026)
      if (l.porCursar) { doc.setFont('helvetica', 'bold'); texto('POR CURSAR CCP', 297.7, y, fs, true, 'left', X.cnom1 - 297.7 - 2, AZUL_PC); }
      else textoEl(l.actDipl ? '—' : l.nombre, 297.7, y, fs, X.cnom1 - 297.7 - 2);
      texto(fmtCred(l.cred), 474.3, y, fs, false, 'center');
      var ROJO = [179, 38, 30], VERDE = [0, 110, 60], min = res.minimo || 6;   // rojo: nota menor al mínimo; verde: habilitación aprobada
      if (marca && l.nota != null) texto(marca, XM, y, fs, true);
      texto(l.nota != null ? fmt(l.nota) : (l.actDipl ? '(ACT.)' : ''), 514.4, y, fs, false, 'center', undefined, l.nota != null && (l.nota < min || l.homBaja) ? ROJO : null);   // ACT: actualizada por el Diplomado, sin nota (autora, 06/12/2026)
      texto(l.hab != null ? fmt(l.hab) : '', 554.5, y, fs, false, 'center', undefined, l.hab != null ? (l.hab < min ? ROJO : VERDE) : null);
    });

    /* rótulo de cada bloque de electivas / optativas, centrado en las filas del bloque */
    Object.keys(gruposOpt).forEach(function (k) {
      var idx = gruposOpt[k], a = TOP + idx[0] * pitch, b = TOP + (idx[idx.length - 1] + 1) * pitch;
      var bl = (prog.items.filter(function (it) { return it.id === k; })[0]) || {};
      var p = partirEtiqueta(bl.label || ''), cy = (a + b) / 2 + 2.3;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(fs); var w1 = doc.getTextWidth(p[0] + (p[1] ? ' ' : ''));
      doc.setFont('helvetica', 'normal'); var w2 = doc.getTextWidth(p[1]);
      var x0 = (LEFT + X.vig1) / 2 - (w1 + w2) / 2;
      texto(p[0], x0, cy, fs, true); texto(p[1], x0 + w1, cy, fs, false);
    });

    /* rótulos verticales de área (agrupando filas consecutivas) */
    var i = 0;
    while (i < N) {
      var j = i, esOpt = lineas[i].kind === 'opt';
      while (j + 1 < N && lineas[j + 1].area === lineas[i].area && (lineas[j + 1].kind === 'opt') === esOpt) j++;
      var a = TOP + i * pitch, b = TOP + (j + 1) * pitch;
      var t = lineas[i].area, size = esOpt ? 5.3 : 6.1;
      doc.setFont('helvetica', 'bold'); doc.setFontSize(size);
      var w = doc.getTextWidth(t), disp = (b - a) - 3;
      if (w > disp) { size = size * disp / w; doc.setFontSize(size); w = doc.getTextWidth(t); }
      doc.setTextColor(0, 0, 0);
      if (!esOpt) doc.text(t, (X.area0 + X.area1) / 2 + 0.36 * size + 0.4, (a + b) / 2 + w / 2, { angle: 90 });
      if (b < T - 0.5) negro(37.0, b - 0.6, 574.9, b + 0.1);          // límite entre áreas
      i = j + 1;
    }

    /* líneas verticales y de contorno de la tabla */
    negro(36.2, 99.6 + GC, 37.0, T + 0.0);
    negro(574.2, 100.3 + GC, 574.9, T);
    negro(49.7, TOP, 50.4, iOpt >= 0 ? finPensum + 0.4 : T);
    negro(95.4, 100.3 + GC, 96.1, finPensum + 0.4);
    [246.0, 292.7, 453.9, 494.0, 534.1].forEach(function (x) { negro(x, 100.3 + GC, x + 0.7, T); });
    negro(37.0, T - 0.8, 574.9, T);

    /* totales y observaciones: cajas contiguas, una sola línea entre cada una. Los dos renglones de totales miden lo mismo que los de materias. */
    var HB = 2 * pitch, TS = T + HB - 19.7;      // TS: lo que va debajo de los totales se corre lo que crecieron
    fondo(AZUL, LEFT, T, 574.7, T + HB);
    negro(37.0, T + HB - 0.7, 574.9, T + HB);
    negro(36.2, T, 37.0, T + HB); negro(453.9, T, 454.7, T + HB); negro(574.2, T, 574.9, T + HB);
    gris(37.0, T + HB / 2 - 0.35, 453.9, T + HB / 2 + 0.35); gris(454.7, T + HB / 2 - 0.35, 574.2, T + HB / 2 + 0.35);
    texto('Balance generado automáticamente en el Portal Estadístico', 42.0, T + HB / 2 + 2.3, 6.1, false, 'left');   // franja azul de totales (autora, 05/12/2026)
    texto('TOTAL CRÉDITOS APROBADOS', 443.4, T + HB / 4 + 2.6 + 1.3, 6.1, true, 'right');   // créditos un poco más abajo y promedio un poco más arriba (autora, 05/12/2026)
    texto(String(res.totalCreditos).replace('.', ','), 514.85, T + HB / 4 + 2.8 + 1.3, 6.8, true, 'center');
    texto('PROMEDIO PONDERADO ACUMULADO', 443.4, T + 3 * HB / 4 + 2.6 - 1.3, 6.1, true, 'right');
    if (res.promedio == null) texto('POR CORREGIR', 514.85, T + 3 * HB / 4 + 2.8 - 1.3, 6.1, true, 'center', undefined, [179, 38, 30]); else texto(fmt(res.promedio), 514.85, T + 3 * HB / 4 + 2.8 - 1.3, 6.8, true, 'center');
    if (dosPaginas) {                              // observaciones, notas y firmas en la segunda página
      doc.addPage([612, H], 'portrait'); marcaAgua(); cabecera(2, hojasTot);
      TS = 90 - 19.7; negro(37.0, 90.0, 574.9, 90.7);
    }
    if (hayObs) {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(6.1);
    var xIni = 41.5, xFin = 571.0, x0 = xIni + doc.getTextWidth('OBSERVACIONES:') + 4, anchoObs = xFin - x0, lsObs = [];   // sangría reducida a ambos lados (autora, 04/12/2026)
    doc.setFont('helvetica', 'normal'); doc.setFontSize(6.1);
    var anchoTodo = xFin - xIni, segs = [obsTodas.replace(/\s*\n\s*/g, ' ')];       // todo seguido en un solo párrafo; el primer renglón va junto a la etiqueta y los demás ocupan todo el ancho
    var l1 = doc.splitTextToSize(segs[0], anchoObs);
    lsObs.push(l1[0]);
    var resto = l1.slice(1).join(' ');
    if (resto) lsObs = lsObs.concat(doc.splitTextToSize(resto, anchoTodo));
    segs.slice(1).forEach(function (seg) { lsObs = lsObs.concat(doc.splitTextToSize(seg, anchoTodo)); });
    var nNorm = lsObs.length; if (res.obsRoja) { doc.setFont('helvetica', 'bold'); lsObs = lsObs.concat(doc.splitTextToSize(res.obsRoja, anchoTodo - 4)); doc.setFont('helvetica', 'normal'); }   // advertencia en rojo: homologada con menos de 7,5 (autora, 06/12/2026)
    var extraObs = Math.max(0, lsObs.length - 3) * 7.4;     // cada renglón de más agranda el cuadro y baja las firmas
    negro(37.0, TS + 47.9 + extraObs, 574.9, TS + 48.6 + extraObs);
    negro(36.2, TS + 19.7, 37.0, TS + 48.6 + extraObs); negro(574.2, TS + 19.7, 574.9, TS + 48.6 + extraObs);
    var yObs = (TS + 19.7 + TS + 48.6 + extraObs) / 2 - (lsObs.length - 1) * 7.4 / 2 + 2.2;   // el texto queda centrado verticalmente en el cuadro
    texto('OBSERVACIONES:', xIni, yObs, 6.1, true);
    lsObs.forEach(function (l, i) {   // justificado: el espacio sobrante se reparte entre las palabras; el último renglón queda a la izquierda
      var xl = i === 0 ? x0 : xIni, wl = xFin - xl, y = yObs + i * 7.4, pal = l.split(' ');
      if (i >= nNorm) { texto(l, xl, y, 6.1, true, 'left', undefined, [179, 38, 30]); return; }
      if (i === nNorm - 1 || pal.length < 2) { texto(l, xl, y, 6.1, false); return; }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(6.1); doc.setTextColor(0, 0, 0);
      var sum = 0; pal.forEach(function (w) { sum += doc.getTextWidth(w); });
      var gap = (wl - sum) / (pal.length - 1), cx = xl;
      pal.forEach(function (w) { doc.text(w, cx, y, { baseline: 'alphabetic' }); cx += doc.getTextWidth(w) + gap; });
    });
    TS += extraObs;
    } else TS -= SIN_OBS;                        // sin cuadro de observaciones: las firmas suben ese espacio
    if (notasPie.length) {                        // nota de las marcas, justo debajo del último cuadro
      var yCaja = hayObs ? TS + 48.6 : TS + 19.7 + SIN_OBS;
      texto(notaLinea, 41.5, yCaja + 8.4 - 1.2, 6.1, false);
      TS += 8.4;
    }

    TS -= SUBE_FIRMAS;                            // las firmas y el QR suben un poco: sobraba espacio entre las notas y las firmas (autora, 06/12/2026)
    /* firmas */
    var f = o.firmas || {};
    function bloqueFirma(rol, f1, cx, x0, x1) {
      if (sinFirmas && f1) f1 = Object.assign({}, f1, { img: null, soloLinea: true, fecha: '' });   // sin firma: solo la línea y el cargo
      if (f1 && f1.img) {
        if (!f1.oculta) {                       // “oculta”: la vista previa la dibuja el usuario encima, con el mouse
          var g = geometriaFirma(rol, f1.w, f1.h, f1.pos);
          try { doc.addImage(f1.img, f1.tipo || 'PNG', g.cx - g.w / 2, TS + g.top, g.w, g.h, undefined, 'FAST'); } catch (err) {}
        }
      }
      else if (!(f1 && f1.soloLinea)) {           // soloLinea: el Decano firma aparte, solo queda su línea y su cargo
        doc.setFont('helvetica', 'italic'); doc.setFontSize(7.6); doc.setTextColor(150, 150, 150);
        doc.text('Pendiente de firma', cx, TS + 87.8, { align: 'center' }); doc.setTextColor(0, 0, 0);
      }
      negro(x0, TS + 96.2, x1, TS + 96.9);
      texto(((f1 && f1.nombre) || '').toUpperCase(), cx, TS + 106.5, 7.6, true, 'center', x1 - x0 + 20);
      var cg = (f1 && f1.cargo) || '', prg = String((f1 && f1.programa) || '').replace(/\s+de\s+Infanter[ií]a\s+de\s+Marina$/i, ' de IM'), ancho = x1 - x0 + 40;   // «…para Oficiales de IM»: más corto (autora, 06/12/2026)
      if (prg) {                                  // “Jefe de Programa Oceanografía Física”: en una línea si cabe, si no en dos
        doc.setFont('helvetica', 'normal'); doc.setFontSize(7.6);
        if (doc.getTextWidth(cg + ' ' + prg) <= ancho) { var tw = doc.getTextWidth(cg + ' ' + prg), fz = tw > 172 ? 7.6 * 172 / tw : 7.6; texto(cg + ' ' + prg, cx, TS + 115.7, fz, false, 'center', ancho); doc.setFontSize(7.6); }   // en una sola línea y sin llegar al QR (autora, 06/12/2026)
        else { texto(cg, cx, TS + 115.7, 7.6, false, 'center', ancho); texto(prg, cx, TS + 123.9, 7.6, false, 'center', ancho); }
      } else texto(cg, cx, TS + 115.7, 7.6, false, 'center', ancho);
      var yFin = (prg && doc.getTextWidth(cg + ' ' + prg) > ancho) ? TS + 123.9 : TS + 115.7;
      if (f1 && f1.img && f1.fecha) {             // fecha y hora de la firma digital, debajo del cargo
        var fd = new Date(f1.fecha), ft = '';
        try { ft = fd.toLocaleString('es-CO', { timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }); } catch (err) { ft = String(f1.fecha); }
        doc.setFont('helvetica', 'normal'); doc.setFontSize(5.8); doc.setTextColor(100, 100, 100);   // un poco más oscuro (autora, 05/12/2026)
        doc.text('Firmado electrónicamente: ' + ft, cx, yFin + 8.6, { align: 'center' }); doc.setTextColor(0, 0, 0);
      }
    }
    fijarSeparacion(/marina mercante/i.test(String((f.decano && f.decano.programa) || '')));   // Marina Mercante: las dos firmas más separadas, sus cargos y programas son más largos (autora, 09/12/2026)
    var cxJ = cxFirma('jefe'), cxD = cxFirma('decano');
    bloqueFirma('jefe', f.jefe, cxJ, cxJ - 80, cxJ + 80);
    bloqueFirma('decano', f.decano, cxD, cxD - 80, cxD + 80);
    /* QR de validación entre las dos firmas (autora, 05/12/2026): o.validacion = { QR: window.qrcode, enlace, codigo } */
    var v = sinFirmas ? null : o.validacion;
    if (v && v.QR && v.codigo) {
      try {
        var qr = v.QR(0, 'M'); qr.addData(v.enlace + '?balance=' + encodeURIComponent(v.codigo)); qr.make();
        var nq = qr.getModuleCount(), T = 34, cel = T / nq, qcx = QR_CX, qx, qy;
        /* Si debajo de las firmas sobra hoja (balance corto), el QR va abajo a la izquierda y a su derecha la leyenda; si no cabe así, va al centro entre las dos firmas (autora, 05/12/2026) */
        var pieQR = H - (TS + 112) >= T + 14 + 30;
        if (pieQR) { qcx = LEFT + T / 2; qx = LEFT; qy = H - 22 - 13 - T; } else { qx = QR_CX - T / 2; qy = TS + 111.7 - T; }   // en el centro, el final del texto del QR (el código) queda a la altura de «Firmado electrónicamente» (autora, 05/12/2026)
        doc.setFillColor(0, 0, 0);
        for (var r = 0; r < nq; r++) for (var c = 0; c < nq; c++) if (qr.isDark(r, c)) doc.rect(qx + c * cel, qy + r * cel, cel + 0.15, cel + 0.15, 'F');
        texto('Validar balance', qcx, qy + T + 6.8, 5.2, true, 'center', T);   // el texto va centrado bajo el QR y nunca más ancho que él
        texto(v.codigo, qcx, qy + T + 12.6, 4.8, false, 'center', T);
        if (pieQR) {   // pie como el de los certificados: leyenda del balance y datos de la institución, centrados verticalmente con el bloque del QR (cuadro + «Validar balance» y código)
          var pie = ['Este balance fue creado automáticamente en el Portal de Servicios Digitales Estadística.',
            'Línea anticorrupción Armada Nacional 01 8000 11 69 69 – 24 Horas · Oficina de Estadística – Registro Académico',
            'Barrio Manzanillo, Avenida El Bosque – Conmutador 5-6724610 Ext 143 - Cartagena, Colombia',
            '“Protegemos el azul de la Bandera”'], anchoPie = RIGHT - (LEFT + T + 10);   // QR abajo a la izquierda; el texto va a su derecha, pegado a él
          pie.forEach(function (t, k) { texto(t, LEFT + T + 10, qy + 11.1 + k * (T - 1.2 - 5.2) / (pie.length - 1), 6.9, k === 0, 'left', anchoPie); });
        }
      } catch (err) {}
    }
    doc.balanceT = TS;                           // la pantalla lo necesita para ubicar la firma sobre la vista previa
    /* Marca de agua grande «POR CORREGIR» en cada página cuando el balance tiene una homologada con menos de 7,5 (autora, 06/12/2026) */
    if (res.invalido) {
      for (var pg = 1; pg <= doc.getNumberOfPages(); pg++) {
        doc.setPage(pg); doc.saveGraphicsState();
        doc.setGState(new doc.GState({ opacity: 0.22 }));
        doc.setFont('helvetica', 'bold'); doc.setFontSize(80); doc.setTextColor(179, 38, 30);
        var wv = doc.getTextWidth('POR CORREGIR'), ang = 52 * Math.PI / 180; doc.text('POR CORREGIR', 306 - wv / 2 * Math.cos(ang), H / 2 + wv / 2 * Math.sin(ang), { angle: 52 });
        doc.restoreGraphicsState(); doc.setTextColor(0, 0, 0);
      }
    }
    return doc;
  }

  /* Lugar de la firma: centro horizontal (cx), borde superior (top, desde el inicio del cuadro de firmas) y ancho (w), en puntos.
     Sin posición guardada va donde la plantilla la pone: abajo y centrada sobre la línea de firma. */
  var QR_DER = 574.9, QR_CX = (LEFT + RIGHT) / 2, FIRMA_BASE = { jefe: { cx: 190.0, bw: 137.1 }, decano: { cx: 422.0, bw: 137.1 } }, FIRMA_ALTO = 34, FIRMA_ARRIBA = 58.5;   // la firma termina sobre la línea, no pisa el nombre ni sube sobre el cuadro de observaciones: su borde superior queda por debajo de TOPE_FIRMA (57,6) (autora, 06/12/2026 y 08/12/2026)
  var SEP = 0;   // puntos que se aleja cada firma del centro (solo Marina Mercante)
  function fijarSeparacion(mercante) { SEP = mercante ? 22 : 0; }
  function cxFirma(rol) { return FIRMA_BASE[rol].cx + (rol === 'jefe' ? -SEP : SEP); }
  function geometriaFirma(rol, w0, h0, pos) {
    var b = { cx: cxFirma(rol), bw: FIRMA_BASE[rol].bw }, ratio = w0 && h0 ? h0 / w0 : null, w, h;
    if (ratio) { var k = Math.min(b.bw / w0, FIRMA_ALTO / h0); w = w0 * k; h = h0 * k; } else { w = b.bw; h = FIRMA_ALTO; ratio = h / w; }
    var g = { cx: b.cx, top: FIRMA_ARRIBA + (FIRMA_ALTO - h), w: w, h: h, ratio: ratio };
    if (pos && pos.k > 0) {                               // ubicación elegida por la persona: desplazamiento (pt) y escala sobre el tamaño base
      g.w = g.w * pos.k; g.h = g.h * pos.k; g.cx = b.cx + (pos.dx || 0); g.top = FIRMA_ARRIBA + FIRMA_ALTO - g.h + (pos.dy || 0);
    } else if (pos && pos.w > 0) { g.cx = pos.cx; g.top = pos.top; g.w = pos.w; g.h = pos.w * ratio; }
    return g;
  }

  return { generar: generar, geometriaFirma: geometriaFirma, fijarSeparacion: fijarSeparacion, TOPE_FIRMA: 48.6 + SUBE_FIRMAS };   // TOPE_FIRMA: borde inferior del cuadro de arriba, relativo al cuadro de firmas
});
