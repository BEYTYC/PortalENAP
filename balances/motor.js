/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/* Balance Académico · motor de datos (sin interfaz).
   Funciona en el navegador (window.BalanceMotor) y en Node (module.exports) para pruebas. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BalanceMotor = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ───────── utilidades ───────── */
  function quitarTildes(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function normCode(s) { return String(s == null ? '' : s).toUpperCase().replace(/\s+/g, '').trim(); }
  function normTexto(s) { return quitarTildes(s).toUpperCase().replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  var PALABRAS_TILDE = 'administración adrián andrés angélica antropología análisis artillería atención auditoría automática automático benítez bermúdez biología básica básicas básico capítulo cartografía castañeda cañón computación comunicación construcción contratación cortés cortéz cálculo cálidad cárdenas céspedes dinámica dirección diseño distribución domínguez díaz ecología economía económica económico educación electrónica electrónicas electrónico eléctrica eléctrico español estadística estadístico estratégica estratégicas estratégico evaluación fabián fernández filosofía formación fundamentación física físico geografía geometría gestión gonzález gutiérrez gómez hernández hidrografía hidráulica héctor ibáñez información informática ingeniería inglés innovación introducción investigación jesús jiménez joaquín josé julián jurídica jurídico logística logísticas logístico logísticos lucía lópez martínez maría marín marítima marítimas marítimo matemática matemáticas matías mecánica mecánico mejía meteorología metodología metodológico muñoz máquina máquinas más méndez módulo módulos mónica navegación neumática nicolás náutica náuticas náutico número números núñez oceanografía operación ordóñez organización período peñaranda planeación planificación política políticas producción programación propulsión práctica prácticas psicología pérez pública públicas público química ramírez ramón rodríguez rubén sebastián según sistémico sociología sofía sánchez también tecnología tecnologías tecnológico teoría termodinámica teórica teórico tomás trigonometría táctica tácticas técnica técnico velásquez verónica vásquez vázquez víctor álgebra álvarez ángel ángela ética óscar oceanográfico oceanográfica oceanográficos oceanográficas oceanógrafo oceanógrafos hidroacústica hidroacústico acústica acústico numérica numérico modelación interacción oceanoatmósfera atmósfera atmosférica atmosférico geológica geológico geología químico biológica biológico hidrográfica hidrográfico climatología meteorológica meteorológico telemática teledetección contaminación sísmica magnético electromagnético óptica óptico pronóstico pronósticos energía energías océanos océano océanica océanico oceánica oceánico marítimos batimetría topografía'.split(' ');
  var NOMBRES_TILDE = 'abelardo adán adelaida agustín aída alejandra ámbar amparo anaís ángela ángeles ángel andrés angélica aníbal antonia ariadna aurelio bárbara beatriz belén benjamín bernardo berta camilo claudia clemencia cristóbal dámaso damián dayana débora diana dolores edén edgar edgardo eduardo efraín elías eloísa emilia emilio emmanuel enrique erika ernesto esperanza esteban eugenia eulalia evaristo ezequiel fabián fabiola félix fernán fidel flavia francisco germán gloria graciela guillermo gustavo héctor hernán hilda horacio hugo humberto ignacio inés iván ivón jacinto jairo jazmín jeremías jerónimo jesús joaquín jorge josé josefa josué julián julio lázaro leandro leónidas leonardo lissette lizbeth lorena lourdes lucía luciano luisa maría marín mariano marisol martín matías mauricio máximo mayerlín mercedes mónica nathalia nicolás norberto olga óscar pablo paulina pedro rafael ramón raúl rebeca regina reinaldo renán rené ricardo roberto rocío rodolfo rogelio román rosalía rubén sandra santiago sebastián sergio silvia sofía sonia tadeo teodoro teófilo tomás ulises úrsula valentín valeria vanessa verónica vicente víctor viviana xiomara yeison zacarías zoé acevedo álvarez álvaro ángulo aranda arévalo arrázola ávila ávalos barrios bátiz bayona beltrán benítez bermúdez bohórquez bolaños bonilla bórquez caballero cabarcas cáceres cadavid calderón camargo cañón cárdenas cárcamo carrasquilla carrión castañeda castaño castellanos castillo cepeda céspedes chávez cifuentes colón córdoba cordero corrales cortés cortéz cuéllar cuesta dávila domínguez durán echeverría escobar espinosa estévez fajardo fernández figueroa flórez fonseca fontalvo fuentes galán gálvez gámez garcés garzón gaviria gómez gonzález guerrero guzmán gutiérrez heredia hernández herrán herrera higuita ibáñez íñiguez iriarte jaimes jaramillo jiménez juárez lemus león lópez lozano luján macías maldonado márquez martínez mejía meléndez méndez mercado mesa miranda molina montaño montoya morán morales muñoz mutis narváez navarro núñez ocampo olaya ordóñez orozco ortega ortiz osorio otálora pacheco padilla páez palacios paternina peñaranda peña pérez pimienta pineda pinzón pizarro polo portillo puello quintero quiñones quiroz ramírez ramos rendón restrepo reyes ríos rivera rodríguez rojas román romero rúa rubio ruiz salazar salcedo samper sánchez sandoval santander sarmiento sepúlveda serrano sierra solís sosa suárez tamayo tapia tobón toscano trujillo valdés valdéz valencia valenzuela vallejo vanegas vargas vásquez vázquez vega vélez velásquez velázquez vera vergara vidal villalobos villamizar viloria zabaleta zambrano zapata zárate zuluaga zúñiga'.split(' ');
  var MAPA_TILDE = null;
  function mapaTilde() {
    if (MAPA_TILDE) return MAPA_TILDE;
    MAPA_TILDE = {};
    PALABRAS_TILDE.concat(NOMBRES_TILDE).forEach(function (p) { if (p && quitarTildes(p) !== p) MAPA_TILDE[quitarTildes(p).toLowerCase()] = p; });
    return MAPA_TILDE;
  }
  /* Pone todas las tildes (y las ñ) que faltan en nombres de asignaturas y de personas, respetando mayúsculas.
     `extra` (opcional): nombres ya bien escritos (p. ej. los del pénsum) de los que se aprenden más palabras. */
  function tildar(texto, extra) {
    var mapa = mapaTilde();
    if (extra && extra.length) {
      mapa = Object.assign({}, mapa);
      extra.forEach(function (t) { String(t || '').split(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/).forEach(function (w) { if (w && quitarTildes(w) !== w) mapa[quitarTildes(w).toLowerCase()] = w.toLowerCase(); }); });
    }
    return String(texto == null ? '' : texto).replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g, function (w) {
      var b = mapa[quitarTildes(w).toLowerCase()];
      if (!b || quitarTildes(w) !== w && w.toLowerCase() === b) return w;
      if (w === w.toUpperCase() && w.length > 1) return b.toUpperCase();
      if (w.charAt(0) === w.charAt(0).toUpperCase() && w.charAt(0) !== w.charAt(0).toLowerCase()) return b.charAt(0).toUpperCase() + b.slice(1);
      return b;
    });
  }
  /* Nombres y apellidos de personas: además del diccionario, aplica las reglas del español que no fallan
     (apellidos en -ez llevan tilde en la sílaba anterior: Martínez, González, Rodríguez; -ción/-sión). */
  function tildarNombre(texto) {
    var t = tildar(texto);
    return t.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g, function (w) {
      var l = w.toLowerCase(), r = l;
      if (/^[a-zñ]+(c|s)ion$/.test(l)) r = l.replace(/ion$/, 'ión');
      else if (/^[a-zñ]{2,}ez$/.test(l) && !/[áéíóú]/.test(l) && (!/[aeiou]ez$/.test(l) || /(gu|qu)ez$/.test(l))) {
        var tallo = l.replace(/(gu|qu)?ez$/, ''), i = -1;
        for (var k = tallo.length - 1; k >= 0; k--) { if ('aeiou'.indexOf(tallo.charAt(k)) >= 0) { i = k; break; } }
        if (i >= 0) { var mp = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú' }; r = l.slice(0, i) + mp[l.charAt(i)] + l.slice(i + 1); }
      }
      if (r === l) return w;
      if (w === w.toUpperCase() && w.length > 1) return r.toUpperCase();
      return w.charAt(0) === w.charAt(0).toUpperCase() ? r.charAt(0).toUpperCase() + r.slice(1) : r;
    });
  }
  function soloDigitos(s) { return String(s == null ? '' : s).replace(/\D+/g, ''); }
  function titulo(s) {
    return String(s || '').toLowerCase().replace(/(^|[\s\-'(])([a-záéíóúüñ])/g, function (m, a, b) { return a + b.toUpperCase(); })
      .replace(/(^|[^A-Za-záéíóúüñÁÉÍÓÚÜÑ])(De|Del|La|Las|Los|Y|E)(?![A-Za-záéíóúüñÁÉÍÓÚÜÑ])/g, function (m, pre, w, i) { return i === 0 ? m : pre + w.toLowerCase(); })
      .replace(/(^|[^A-Za-záéíóúüñÁÉÍÓÚÜÑ])(Ii|Iii|Iv|Vi|Vii|Viii|Ix)(?![A-Za-záéíóúüñÁÉÍÓÚÜÑ])/g, function (m, pre, w) { return pre + w.toUpperCase(); });   // \b no entiende las tildes: «Iván» salía «IVán»
  }
  /* Nombre de asignatura: Title Case (todas las palabras con inicial mayúscula, salvo artículos, preposiciones y conectores), números romanos y siglas en MAYÚSCULA
     (autora, 09/12/2026). Si el nombre ya viene en minúscula/mixto, las palabras que ya están en mayúscula (SCM, TIC…) se respetan; si viene todo en mayúscula,
     solo se reconocen las siglas de la lista. */
  var TA_CONECT = /^(a|al|ante|bajo|con|contra|de|del|desde|e|el|en|entre|hacia|hasta|la|las|lo|los|o|para|por|según|sin|sobre|tras|u|un|una|unas|unos|y)$/;
  var TA_SIGLAS = /^(scm|tic|tics|iso|omi|imo|ism|isps|stcw|marpol|solas|erp|pmi|sma|cn|im|cad|cam|gps|ais|ecdis|sig|sgsi|sst|hse|phva|cfd|sql|enap|jinen|ocde|onu|pmbok|bpm|crm|kpi|ti)$/;
  var TA_ROMANOS = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$/;
  function tituloAsig(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (!s) return s;
    var hayMin = /[a-záéíóúüñ]/.test(s);
    var primera = true;
    return s.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+/g, function (w) {
      var l = w.toLowerCase(), r;
      if (/^[0-9]+$/.test(w)) r = w;
      else if (TA_ROMANOS.test(l) || TA_SIGLAS.test(l)) r = w.toUpperCase();
      else if (hayMin && w.length > 1 && w === w.toUpperCase() && /^[A-ZÁÉÍÓÚÜÑ]+$/.test(w)) r = w;   // sigla escrita a propósito en un nombre mixto
      else if (!primera && TA_CONECT.test(l)) r = l;
      else r = l.charAt(0).toUpperCase() + l.slice(1);
      primera = false;
      return r;
    });
  }
  /* Nombre de asignatura escrito a mano: siempre en Title Case y con todas las tildes (autora, 05/12/2026; 09/12/2026) */
  function limpiarNombre(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    var letras = s.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
    if (letras.length >= 3) s = tituloAsig(s);
    s = tildar(s, ['técnica técnicas técnico técnicos energética energético estadística matemáticas matemática física química lógica geología hidráulica mecánica electrónica táctica estratégico']);
    return s.replace(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+/g, function (w) {   // reglas del español que no fallan: -ción/-sión, -logía, -grafía, -gogía, -nomía, -metría
      var l = w.toLowerCase(), r = l;
      if (/^[a-zñ]+(c|s)ion(es)?$/.test(l) && !/ones$/.test(l)) r = l.replace(/ion$/, 'ión');
      else if (/^[a-zñ]+(logia|grafia|gogia|nomia|metria)$/.test(l)) r = l.replace(/ia$/, 'ía');
      if (r === l) return w;
      return w === w.toUpperCase() && w.length > 1 ? r.toUpperCase() : w.charAt(0) === w.charAt(0).toUpperCase() ? r.charAt(0).toUpperCase() + r.slice(1) : r;
    });
  }
  /* Notas: siempre 3 decimales y coma (7,950 · 10,000). */
  function fmtNota(n) {
    if (n == null || n === '' || isNaN(n)) return '';
    return (Math.round(Number(n) * 1000) / 1000).toFixed(3).replace('.', ',');
  }
  function fmtFecha(d) { d = d || new Date(); return d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear(); }
  function numero(s) {
    if (typeof s === 'number') return s;
    var t = String(s == null ? '' : s).trim().replace(',', '.');
    var n = parseFloat(t);
    return isNaN(n) ? 0 : n;
  }
  function hash(str) { // FNV-1a, suficiente para detectar cambios
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return ('00000000' + h.toString(16)).slice(-8);
  }

  /* ───────── lector del SMA ───────── */
  var RE_CURSO_BASICO = /curso\s+b[aá]sico\s+de\s+comando/i;
  var RE_PERIODO = /^\s*(\d{4})\s*-\s*(\d)\b/;

  function parseSMA(texto) {
    var lineas = String(texto || '').replace(/\r/g, '').split('\n');
    var ident = { codigo: '', documento: '', sexo: '', apellidos: '', nombres: '', programa: '', semestre: '' };
    var registros = [], periodos = [], periodoActual = null, avisos = [], progPeriodo = '';
    var cont = {};
    lineas.forEach(function (ln) {
      var celdas = ln.split('\t').map(function (c) { return c.trim(); });
      var c0 = celdas[0] || '';
      var m;
      if (/^c[oó]digo$/i.test(c0) && celdas[1] && /ident/i.test(celdas[1])) {
        ident.codigo = (celdas[1].match(/^(\S+)/) || [])[1] || '';
        m = celdas[1].match(/Ident\.?\s+(\S+)/i); if (m) ident.documento = m[1];
        m = celdas[1].match(/Sexo\s+(\S+)/i); if (m) ident.sexo = m[1];
        return;
      }
      if (/^apellidos$/i.test(c0)) { ident.apellidos = celdas[1] || ''; return; }
      if (/^nombres?$/i.test(c0)) { ident.nombres = celdas[1] || ''; return; }
      if (/^programa$/i.test(c0)) {
        var p = celdas[1] || '';
        m = p.match(/Sem:\s*(\d+)/i); if (m) ident.semestre = m[1];
        ident.programa = p.replace(/\s*Sem:.*$/i, '').trim();
        return;
      }
      m = ln.match(RE_PERIODO);
      if (m && celdas.length === 1) {
        periodoActual = m[1] + ' - ' + m[2];
        /* «2026 - 1 - MAESTRIA GESTION LOGISTICA 16 COHORTE»: el programa de cada periodo (si el SMA trae varios programas del mismo estudiante, la línea «Programa» solo dice uno) (autora, 05/12/2026) */
        var mp = ln.match(/^\s*\d{4}\s*-\s*\d\s*-\s*(.+?)\s*$/); progPeriodo = mp ? mp[1].replace(/\s*\d+\s*\S{0,3}\s*cohorte.*$/i, '').trim() : '';
        if (periodos.indexOf(periodoActual) < 0) periodos.push(periodoActual);
        return;
      }
      // fila de materia: Item, Código, Materia, Crd, 1P..4P, Def, Hab, Final
      if (/^\d+$/.test(c0) && celdas.length >= 10 && periodoActual) {
        var cod = celdas[1];
        var k = periodoActual + '|' + normCode(cod);
        cont[k] = (cont[k] || 0) + 1;
        registros.push({
          key: k + '|' + cont[k], periodo: periodoActual, progPeriodo: progPeriodo, item: +c0,
          cod: cod, nombre: celdas[2], crd: numero(celdas[3]),
          p: [numero(celdas[4]), numero(celdas[5]), numero(celdas[6]), numero(celdas[7])],
          def: numero(celdas[8]), hab: numero(celdas[9]), final: numero(celdas[10])
        });
      }
    });
    return { identidad: ident, periodos: periodos, registros: registros, avisos: avisos };
  }

  function firmaRegistro(r) { return [r.periodo, normCode(r.cod), r.def, r.hab, r.p.join(',')].join('|'); }

  /* Une varios pegados; los grupos repetidos (mismo periodo, código y notas) se cuentan una vez. */
  function unirSMA(textos) {
    var vistos = {}, registros = [], periodos = [], ids = [], cont = {}, avisosSMA = [];
    (textos || []).forEach(function (t, idx) {
      var s = parseSMA(t); s.avisos.forEach(function (a) { if (avisosSMA.indexOf(a) < 0) avisosSMA.push(a); });
      var estaVez = {};
      s.registros.forEach(function (r) {
        var f = firmaRegistro(r);
        if (vistos[f] != null && vistos[f] !== idx) return;      // repetido de un pegado anterior
        vistos[f] = idx; estaVez[f] = (estaVez[f] || 0) + 1;
        r.prog = String(s.identidad.programa || '').trim().toLowerCase();   // programa del SMA de donde viene (misma materia en otro programa: vale la de mayor nota)
        /* Si el periodo dice otro nivel (Especialización / Maestría) que la línea «Programa», manda el del periodo: así un SMA con varios programas no marca todo como del último (autora, 05/12/2026) */
        var nivelDe = function (t) { t = String(t || ''); return /maestr/i.test(t) ? 'M' : /especializ|^esp\b/i.test(t) ? 'E' : ''; };
        var pp = String(r.progPeriodo || '').trim().toLowerCase();
        if (pp && nivelDe(pp) && nivelDe(pp) !== nivelDe(r.prog)) r.prog = pp;
        if (pp && /curso\s+b[aá]sico|cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima/i.test(pp)) r.prog = pp;   /* las notas que el SMA trae del Curso Básico dentro de la historia (periodo «2012 - 1 - CURSO BASICO…») son de ese curso, aunque la línea «Programa» diga otro (autora, 07/12/2026) */
        var base = r.periodo + '|' + normCode(r.cod);
        cont[base] = (cont[base] || 0) + 1;
        r.key = base + '|' + cont[base];
        registros.push(r);
      });
      s.periodos.forEach(function (p) { if (periodos.indexOf(p) < 0) periodos.push(p); });
      if (s.identidad.documento || s.identidad.nombres || s.identidad.apellidos) { s.identidad.periodoMax = s.periodos.slice().sort(compararPeriodo).pop() || ''; ids.push(s.identidad); }
    });
    periodos.sort(compararPeriodo);
    return { identidades: ids, periodos: periodos, registros: registros, avisos: avisosSMA };
  }

  function compararPeriodo(a, b) {
    var x = String(a).split(/\s*-\s*/), y = String(b).split(/\s*-\s*/);
    return (+x[0] - +y[0]) || (+x[1] - +y[1]);
  }

  /* Periodo que corre hoy: 1 de enero a junio, 2 de julio a diciembre. */
  function periodoActual(hoy) { var d = hoy instanceof Date ? hoy : new Date(); return d.getFullYear() + ' - ' + (d.getMonth() < 6 ? 1 : 2); }

  /* Periodo de terminación: el periodo más reciente con notas (definitivas o parciales), nunca el más antiguo. Como en la plantilla, 3 o más cuenta como 2.
     Nunca pasa del periodo actual (autora, 04/12/2026): un periodo futuro que traiga el SMA (preinscripción o dato fuera de lugar) no cuenta como terminación. */
  function periodoTerminacion(registros, hoy) {
    var tope = periodoActual(hoy), ult = null;
    registros.forEach(function (r) {
      if (!(r.def > 0 || r.hab > 0 || r.final > 0 || (r.p || []).some(function (x) { return x > 0; }))) return;   // también cuenta el periodo en curso (solo parciales)
      var pr = String(r.periodo).split(/\s*-\s*/); if (+pr[1] > 2) pr[1] = 2;   // 3 o más cuenta como 2
      if (compararPeriodo(pr[0] + ' - ' + pr[1], tope) > 0) return;   // periodo que aún no empieza
      if (!ult || compararPeriodo(r.periodo, ult) > 0) ult = r.periodo;
    });
    if (!ult) return '';
    var p = ult.split(/\s*-\s*/);
    return p[0] + ' - ' + (+p[1] > 2 ? 2 : p[1]);
  }

  /* ───────── verificación de identidad ───────── */
  function fichaNombre(s) { return normTexto(s).split(' ').filter(Boolean).sort().join(' '); }
  /* Nombres «más o menos iguales» (autora, 03/12/2026): mismas palabras en cualquier orden, tolerando una letra de diferencia y que a uno le sobre o le falte un nombre.
     Si el documento es distinto pero el nombre se parece, es la misma persona; solo es otra persona si el nombre es claramente distinto. */
  function dist1(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1 || a.length < 4 || b.length < 4) return false;
    var i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return d + (a.length - i) + (b.length - j) <= 1;
  }
  function nombresParecidos(x, y) {
    var ta = normTexto(x).split(' ').filter(function (t) { return t.length > 2; }), tb = normTexto(y).split(' ').filter(function (t) { return t.length > 2; });
    if (!ta.length || !tb.length) return normTexto(x) === normTexto(y);
    var corto = ta.length <= tb.length ? ta : tb, largo = ta.length <= tb.length ? tb : ta, usados = {}, coinciden = 0;
    corto.forEach(function (t) { for (var k = 0; k < largo.length; k++) { if (!usados[k] && dist1(t, largo[k])) { usados[k] = true; coinciden++; return; } } });
    return coinciden >= Math.min(2, corto.length) && coinciden / corto.length >= 0.75;
  }

  /* est: {nombres, apellidos, tipoDoc: 'CC'|'PA'|'CE'..., documento}.
     Devuelve {ok, errores[], avisos[]}; los errores bloquean la creación. */
  /* Un pegado puede traer varios estudiantes: cada historial empieza con “Historia Academica”
     (o, si falta, con “Periodo Actual”). */
  function separarHistorias(texto) {
    var lineas = String(texto || '').replace(/\r/g, '').split('\n'), marca = [];
    lineas.forEach(function (l, i) { if (/^\s*Historia\s+Acad[eé]mica\s*$/i.test(l)) marca.push(i); });
    if (marca.length < 1) lineas.forEach(function (l, i) { if (/^\s*Periodo\s+Actual\b/i.test(l)) marca.push(i); });
    if (marca.length < 2) return String(texto || '').trim() ? [String(texto).trim()] : [];
    var out = [];
    marca.forEach(function (ini, k) { var t = lineas.slice(ini, k + 1 < marca.length ? marca[k + 1] : lineas.length).join('\n').trim(); if (t) out.push(t); });
    return out;
  }
  /* Los datos del estudiante salen del propio SMA. */
  function estudianteDeSMA(texto) {
    var id = parseSMA(texto).identidad;
    var pm = parseSMA(texto).periodos.slice().sort(compararPeriodo).pop() || '';
    return { documento: id.documento || '', nombres: tildar(id.nombres || ''), apellidos: tildar(id.apellidos || ''), programaSMA: id.programa || '', tipoDoc: 'CC', periodoMax: pm };
  }

  /* Las notas que se carguen se toman siempre: ni la cédula ni el nombre del SMA bloquean nada (autora, 03/12/2026; criterio «ante la duda se acepta»).
     Las diferencias solo salen como avisos informativos; `ok` es siempre verdadero y `errores` queda vacío. */
  function verificarEstudiante(smaUnido, est) {
    var avisos = [];
    var ids = smaUnido.identidades || [];
    if (!ids.length) return { ok: true, errores: [], avisos: ['No se encontró el encabezado del estudiante en lo pegado (cédula y nombre); se tomaron las notas tal cual.'] };
    var docs = {};
    ids.forEach(function (i) { if (i.documento) docs[soloDigitos(i.documento)] = 1; });
    var nombreSolicitud = fichaNombre((est.nombres || '') + ' ' + (est.apellidos || ''));
    var coincideNombre = ids.every(function (i) { return nombresParecidos(fichaNombre((i.nombres || '') + ' ' + (i.apellidos || '')), nombreSolicitud); });
    var iguales = !!docs[soloDigitos(est.documento)];
    if (!iguales && !coincideNombre) avisos.push('La cédula y el nombre del SMA son distintos a los de la solicitud; se tomaron las notas igual.');
    else if (!iguales) avisos.push('El número de documento del balance no aparece en el SMA, pero los nombres coinciden.');
    else if (!coincideNombre) avisos.push('La cédula coincide, pero el nombre del SMA es distinto al de la solicitud.');
    return { ok: true, errores: [], avisos: avisos };
  }

  /* ───────── estado del balance ───────── */
  function nuevoEstado(programaId, estudiante, quien) {
    var e = {
      v: 1, programaId: programaId,
      estudiante: {
        nombres: tildarNombre(estudiante.nombres || ''), apellidos: tildarNombre(estudiante.apellidos || ''),
        tipoDoc: estudiante.tipoDoc || 'CC', documento: estudiante.documento || '', nivel: estudiante.nivel || ''
      },
      textos: [],          // notas pegadas tal cual salen del SMA
      ediciones: {},       // idFila -> {cod, nombre}  (solo código y nombre cursado, nunca notas)
      vinculos: {},        // idFila -> key de registro SMA (equivalencia aplicada por el jefe)
      optativas: [],       // [{bloque, reg, cod?, nombre?}]
      manuales: [],        // asignaturas homologadas o notas que no están en el SMA, que el jefe agrega a mano: [{id, cod, nombre, crd, nota, periodo?, tipo}]
      requisitos: { pago: false, cumple: false },   // el jefe confirma: pagó el balance previo / cumplió los requisitos del pénsum para graduarse
      revisarPlan: true,   // balance recién generado: el Jefe debe revisar que asignaturas y créditos correspondan a la reforma vigente; la nota se quita al guardar (autora, 05/12/2026)
      obsReq: true,        // balance nuevo: no se firma sin que el Jefe apruebe las observaciones (autora, 05/12/2026); los anteriores no llevan esta marca
      observaciones: '',   // texto libre del jefe que sale en el recuadro OBSERVACIONES del PDF
      creado: new Date().toISOString(),
      firmas: { jefe: null },
      bitacora: []
    };
    registrar(e, quien, 'creó el balance');
    return e;
  }

  function registrar(e, quien, accion, detalle) {
    e.bitacora.push({ t: new Date().toISOString(), quien: quien || '', accion: accion, detalle: detalle || '' });
  }

  /* Lo que firman: si esto cambia, la firma deja de valer. */
  /* Promedio ponderado: Σ(créditos × nota) / Σ créditos, redondeado a 3 decimales de forma normal (8,7243 → 8,724; 8,7246 → 8,725; solo el empate exacto sube) con enteros, sin errores de coma flotante
     (p. ej. el promedio de 8,724 y 8,725 es 8,7245 → 8,725; con decimales binarios saldría 8,724). */
  function promedioPonderado(pares) {
    var sp = 0, sc = 0;
    (pares || []).forEach(function (x) { var c = Math.round(Number(x.cred) * 1000), n = Math.round(Number(x.nota) * 1000); if (c > 0 && isFinite(n)) { sp += c * n; sc += c; } });
    if (!(sc > 0)) return 0;
    return Math.floor((2 * sp + sc) / (2 * sc)) / 1000;
  }

  /* Código de validación del balance (el que lleva el QR): sale del contenido y del estudiante, así el Decano lo ve antes de firmar y es el mismo que el servidor registra al firmar. Formato BA-AAAA-XXXXXX (autora, 05/12/2026) */
  function codigoValidacion(e) {
    var j = e.firmas && e.firmas.jefe, h = (j && j.huella) || huella(e), base = [e.programaId, (e.estudiante || {}).documento, h].join('|');
    function fnv(t, h0) { var x = h0 >>> 0; for (var i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; } return x; }
    var n = (fnv(base, 2166136261) ^ fnv(base + '#', 0x9747b28c)) >>> 0, anio = j && j.fecha ? new Date(j.fecha).getFullYear() : new Date().getFullYear();
    return 'BA-' + anio + '-' + ('00000000' + n.toString(16).toUpperCase()).slice(-6);
  }

  function huella(e) {
    return hash(JSON.stringify({
      p: e.programaId, s: e.estudiante, t: e.textos.map(function (x) { return hash(x); }),
      d: e.ediciones, v: e.vinculos, o: e.optativas, m: (e.manuales && e.manuales.length) ? e.manuales : undefined, f: (e.fisica && Object.keys(e.fisica).length) ? e.fisica : undefined,
      q: (e.requisitos && (e.requisitos.pago || e.requisitos.cumple || e.requisitos.diplomado)) ? e.requisitos : undefined,
      da: e.diplomadoAct || undefined,
      ac: (e.dipAct && Object.keys(e.dipAct).length) ? e.dipAct : undefined,
      b: e.observaciones || undefined      // vacío no cambia la huella: los balances anteriores siguen válidos
    }));
  }

  var ETQ_REQ = { pago: 'el pago del balance previo', cumple: 'el cumplimiento de los requisitos del pénsum para la graduación', diplomado: 'que el estudiante realizó el Diplomado de Actualización' };
  function editarRequisito(e, campo, valor, quien) {
    e.requisitos = e.requisitos || { pago: false, cumple: false };
    valor = !!valor;
    if (!!e.requisitos[campo] === valor) return false;
    e.requisitos[campo] = valor;
    registrar(e, quien, (valor ? 'confirmó ' : 'quitó la confirmación de ') + ETQ_REQ[campo]);
    return true;
  }

  /* Diplomado de Actualización de un balance vencido (autora, 06/12/2026): periodo de realización y número del acta de cierre; la nota solo en Ciencias Navales e Infantería de Marina. Está vigente si se hizo hace menos de 3 años (el periodo 1 termina el 30 de junio; el 2, el 31 de diciembre). */
  function diplomadoConNota(programaId) { return programaId === 'cn-navales' || programaId === 'cn-infanteria'; }
  function vigenciaDiplomado(periodo, hoy) {
    var m = /^\s*(\d{4})\s*[-\/ ]\s*([12])\s*$/.exec(periodo || ''); if (!m) return { formato: false };
    var y = +m[1], fin = m[2] === '1' ? new Date(y, 5, 30) : new Date(y, 11, 31), lim = new Date(fin.getFullYear() + 3, fin.getMonth(), fin.getDate(), 23, 59, 59), h = hoy || new Date();
    return { formato: true, periodo: y + '-' + m[2], futuro: new Date(y, m[2] === '1' ? 0 : 6, 1) > h, ok: h <= lim, vence: lim };
  }
  function registrarDiplomadoAct(e, d, quien) {
    var v = vigenciaDiplomado(d.periodo), acta = String(d.acta || '').trim().slice(0, 30), nota = String(d.nota == null ? '' : d.nota).trim().replace(',', '.');
    var r = { periodo: v.formato ? v.periodo : String(d.periodo || '').trim(), acta: acta };
    /* El Diplomado de Actualización no lleva nota: no se pide, no se imprime y no entra al promedio (autora, 08/12/2026) */
    e.diplomadoAct = r; e.requisitos = e.requisitos || { pago: false, cumple: false }; e.requisitos.diplomado = true;
    registrar(e, quien, 'registró el Diplomado de Actualización', 'periodo ' + r.periodo + ', acta de cierre ' + (acta || 'sin número'));
    return r;
  }

  var MAX_OBSERVACIONES = 400;
  function editarActaDipl(e, numero, fecha, quien) {
    numero = String(numero || '').trim().slice(0, 30); fecha = /^\d{4}-\d{2}-\d{2}$/.test(fecha || '') ? fecha : '';
    var a = e.actaDipl || {}; if (a.numero === numero && (a.fecha || '') === fecha) return;
    if (!numero && !fecha) delete e.actaDipl; else e.actaDipl = { numero: numero, fecha: fecha };
    registrar(e, quien, 'editó el acta de aprobación del Diplomado', (numero ? 'acta ' + numero : 'sin número') + (fecha ? ', ' + fecha : ''));
  }
  function editarObservaciones(e, texto, quien) {
    var t = String(texto == null ? '' : texto).replace(/\s+/g, ' ').trim().slice(0, MAX_OBSERVACIONES);
    if (t === (e.observaciones || '')) return false;
    e.observaciones = t;
    registrar(e, quien, t ? 'editó las observaciones' : 'borró las observaciones', t ? t.slice(0, 80) + (t.length > 80 ? '…' : '') : '');
    return true;
  }

  function estadoFirmas(e) {
    var h = huella(e);
    function vig(f) { return !!(f && f.huella === h); }
    var j = vig(e.firmas.jefe), d = vig(e.firmas.decano);
    return { jefe: j, decano: d, huella: h,
      jefeObsoleta: !!(e.firmas.jefe && !j), decanoObsoleta: !!(e.firmas.decano && !d),
      fase: j ? 'firmado' : 'borrador' };      // solo firma el Jefe de Programa
  }

  /* Filas del Curso Básico de Comando dentro de lo pegado: por el nombre de la materia o porque el periodo (o la línea «Programa») dice Curso Básico. Devuelve {idx: {número de línea: nombre}} */
  function filasCursoBasico(texto) {
    var lns = String(texto || '').replace(/\r/g, '').split('\n'), idx = {}, progLinea = '', progPer = '', hayPer = false;
    var esCBp = function (x) { return /curso\s+b[aá]sico/i.test(x || ''); };
    lns.forEach(function (ln, i) {
      var c = ln.split('\t').map(function (x) { return x.trim(); });
      if (/^programa$/i.test(c[0])) { progLinea = c[1] || ''; return; }
      var m = ln.match(/^\s*\d{4}\s*-\s*\d\s*-\s*(.+?)\s*$/);
      if (RE_PERIODO.test(ln) && c.length === 1) { hayPer = true; progPer = m ? m[1] : ''; return; }
      if (/^\d+$/.test(c[0]) && c.length >= 10) {
        var ctx = hayPer && progPer ? progPer : progLinea;
        if (RE_CURSO_BASICO.test(c[2] || '') || esCBp(ctx)) idx[i] = c[2] || c[1] || 'Curso Básico';
      }
    });
    return { idx: idx, nombres: Object.keys(idx).map(function (k) { return idx[k]; }) };
  }
  var MSG_CURSO_BASICO = 'Las notas del Curso Básico no se pueden cargar pegando el SMA. Se incluyen como homologaciones («Agregar asignatura» → Homologada desde Básico) y aparecen como observaciones en el balance.';

  function agregarNotas(e, texto, quien) {
    var omitidos = [];
    if (!parseSMA(texto).identidad.programa) return { agregados: 0, omitidos: omitidos, rechazo: 'Copie todo el cuadro de notas del SMA desde el inicio, con el encabezado donde sale el programa.' };   // autora, 05/12/2026
    if (/^(esp|mae)-/.test(e.programaId || '')) {   // en un posgrado no se cargan del SMA notas de un programa de pregrado: se agregan a mano (autora, 05/12/2026)
      var pSMA = parseSMA(texto).identidad.programa, pn = String(pSMA || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (pn && !/maestr|especializ/i.test(pn) && /ingenier|administraci|ciencias\s+(nauticas|navales)|oceanografia\s+fisica|pregrado/i.test(pn))
        return { agregados: 0, omitidos: omitidos, rechazo: 'Esas notas son de un programa de pregrado (' + pSMA + '). En un posgrado no se cargan del SMA: agréguelas manualmente con «Agregar asignatura».' };
    }
    var cb = filasCursoBasico(texto);   // el Curso Básico de Comando no se carga del SMA, se agrega a mano como homologación; solo aplica a lo que se pega ahora, no a balances ya creados (autora, 05/12/2026; también por programa del periodo, 06/12/2026)
    var t = String(texto || '').replace(/\r/g, '').split('\n').filter(function (ln, i) {
      if (cb.idx[i]) { omitidos.push(cb.idx[i]); return false; }
      return true;
    }).join('\n').trim();
    if (!t) return { agregados: 0, omitidos: omitidos };
    var antes = unirSMA(e.textos).registros.length;
    e.textos.push(t);
    var despues = unirSMA(e.textos).registros.length;
    var n = despues - antes;
    if (n <= 0) { e.textos.pop(); return { agregados: 0, omitidos: omitidos }; }
    registrar(e, quien, 'pegó notas del SMA', n + ' asignaturas nuevas');
    return { agregados: n, omitidos: omitidos };
  }

  var ETQ_CAMPO = { cod: 'código cursado', nombre: 'nombre cursado', codVig: 'código del pénsum vigente', nombreVig: 'nombre del pénsum vigente', cred: 'créditos' };
  /* El jefe puede cambiar códigos, nombres y créditos de cada materia (nunca las notas); un valor vacío devuelve el original. */
  /* Las ediciones hechas a mano antes del 03/12/2026 (sin marca _e) se ignoran: los nombres y códigos vuelven al pénsum y al SMA (autora). */
  /* Desde el 04/12/2026 a ninguna materia se le editan códigos ni créditos (autora): solo vale el nombre completado donde el SMA lo cortó.
     Las ediciones de código o créditos que ya estaban guardadas se ignoran. */
  /* Excepción (autora, 04/12/2026): las materias de programs.js › creditosEditables (hoy MOF114 en la Maestría en Oceanografía) admiten editar solo sus créditos. */
  function credEditable(prog, cod) { return !!(prog && prog.meta && (prog.meta.creditosEditables || []).some(function (c) { return normCode(c) === normCode(cod); })); }
  function edValida(ed, cod, prog) { var o = {}; if (ed && ed._e) { if (ed.nombre) o.nombre = ed.nombre; if (ed.nombreVig) o.nombreVig = ed.nombreVig; if (ed.cred != null && ed.cred !== '' && credEditable(prog, cod)) o.cred = ed.cred; } return o; }
  function editarCursado(e, fila, campo, valor, quien, etiqueta) {
    if (campo !== 'nombre' && campo !== 'nombreVig' && !(campo === 'cred' && fila.credEditable)) return false;   // códigos y créditos no se editan (salvo los créditos de las materias de creditosEditables)
    var ed = e.ediciones[fila.id] || (e.ediciones[fila.id] = {}); ed._e = 1;
    var actual = campo === 'cod' ? fila.cod : campo === 'nombre' ? fila.nombre : campo === 'codVig' ? fila.codVig : campo === 'nombreVig' ? fila.nombreVig : fila.cred;
    var antes = actual == null ? '' : actual;
    valor = String(valor == null ? '' : valor).trim();
    if (campo === 'nombre' || campo === 'nombreVig') valor = limpiarNombre(valor);
    if (campo === 'cred' && valor !== '') { var n = parseFloat(valor.replace(',', '.')); if (!isFinite(n) || n < 0) return false; valor = String(n); }
    if (valor === String(antes)) return false;
    if (valor === '') delete ed[campo]; else ed[campo] = valor;
    registrar(e, quien, 'cambió ' + ETQ_CAMPO[campo] + ' de ' + (etiqueta || fila.nombreVig),
      '“' + (antes === '' ? '—' : antes) + '” → “' + (valor || 'original') + '”');
    return true;
  }

  /* Asignaturas que no vienen del SMA (homologadas o con la nota registrada a mano): se tratan como una nota más. */
  function registrosManuales(e) {
    return (e.manuales || []).map(function (m, i) {
      var per = m.periodo || ('0000 - ' + (i + 1)), dipl = m.tipo === 'diplomado', nota = +m.nota;
      return { key: per + '|' + normCode(m.cod) + '|m' + m.id, periodo: per, item: 9000 + i, cod: m.cod, nombre: limpiarNombre(m.nombre), crd: +m.crd,
               p: [0, 0, 0, 0], def: nota, hab: 0, final: nota, manual: true, tipo: m.tipo, desde: m.tipo === 'homologada' ? normDesde(m.desde) : (m.desde || ''), mid: m.id, dipl: dipl, motivo: m.motivo || '', noIdent: !!m.noIdent, sinNotas: !!m.sinNotas };   // dipl: la cubre un Diplomado; lleva la nota del Diplomado y se pondera con sus créditos
    });
  }
  /* d: {cod, nombre, crd, nota, periodo?, tipo: 'homologada' | 'manual'}. Devuelve {ok, error?, key?}. */
  /* Programas de la ENAP (los pone la página desde programas.js): un origen que no sea uno de ellos ni Curso Básico, Curso Comando, Diplomado o curso, es un programa externo a la ENAP (autora, 05/12/2026) */
  var PROG_ENAP = [];
  var PROG_ORIGEN_OBLIGATORIO = ['administracion', 'administracion-maritima', 'mae-logistica'];   // aquí toda homologada debe decir de dónde viene; si no, el balance no es válido (autora, 06/12/2026)
  function quitarTildes(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function setProgramasEnap(l) { PROG_ENAP = (l || []).map(quitarTildes).filter(Boolean); }
  var RE_EXTERNOS = /externos?\s+a\s+la\s+enap/i;
  function esProgramaEnap(d) { var n = quitarTildes(d); return !!n && PROG_ENAP.some(function (x) { return n.indexOf(x) >= 0 || x.indexOf(n) >= 0; }); }
  /* ¿El nombre de la asignatura cursada se parece (en palabras) al de la asignatura del plan? Compara raíces de 5 letras, sin tildes ni conectores (autora, 06/12/2026) */
  function nombresParecidos(a, b) {
    var raiz = function (t) {
      return normTexto(t).replace(/[.…]+$/, '').split(/[^a-z0-9ñ]+/).filter(function (w) { return w.length > 2 && !/^(del|las|los|para|por|con|sin|iii|ii)$/.test(w); }).map(function (w) { return w.slice(0, 5); });
    };
    var x = raiz(a), y = raiz(b); if (!x.length || !y.length) return true;   // sin nombre que comparar, no se avisa
    return x.some(function (w) { return y.indexOf(w) >= 0; });
  }
  function origenExterno(d) {
    d = String(d || '').trim(); if (!d) return false;
    if (RE_EXTERNOS.test(d)) return true;
    if (/curso\s+b[aá]sico|cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima|^(diplomado|curso)\b|^(especializaci[oó]n|otra\s+maestr[ií]a|ccp)$/i.test(d)) return false;
    return PROG_ENAP.length > 0 && !esProgramaEnap(d);
  }
  /* Antes los programas de otras universidades se escribían tal cual en «Homologada desde»: todo lo que no sea de la ENAP pasa a «Programa externo a la ENAP: <programa>» y queda por completar hasta que se diga la universidad (autora, 06/12/2026) */
  function normDesde(d) {
    d = String(d || '').replace(/\s+/g, ' ').trim(); if (!d || RE_EXTERNOS.test(d)) return d;
    if (/^(cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima)/i.test(d)) return 'Cursos de Comando';   /* «Curso Comando a Distancia», «Curso de Comando» y la Especialización en Política y Estrategia Marítima son lo mismo: Cursos de Comando (autora, 07/12/2026) */
    return origenExterno(d) ? 'Programa externo a la ENAP: ' + d : d;
  }
  /* La nota mínima de 7,500 no aplica cuando la asignatura viene del ciclo previo del mismo estudiante: de la Especialización en Logística a la Maestría en Gestión Logística, y de Ciencias Navales (Oficiales Navales o Infantería de Marina) a los Cursos de Complementación Profesional (autora, 06/12/2026) */
  var CCP_DEST = ['administracion', 'administracion-maritima', 'ing-electronica', 'ing-naval', 'oceanografia-fisica'];
  function delCicloCiencias(programaId, prog) { return CCP_DEST.indexOf(programaId) >= 0 && /CIENCIAS/.test(normTexto(prog || '')); }   // asignatura cursada en Ciencias Navales por un estudiante de los CCP
  function sinMinimoHom(programaId, desde) {
    var o = normTexto(desde || '');
    return (programaId === 'mae-logistica' && /ESPECIALIZACION.*LOGISTICA|^ESP\b.*LOG/.test(o)) || (CCP_DEST.indexOf(programaId) >= 0 && /CIENCIAS/.test(o));
  }
  var NOTA_MIN_SUF = 8, NOTA_MIN_HOMOL = 7.5, PROG_SIN_HOMOL = ['cn-navales', 'cn-infanteria'];   // programas de Ciencias Navales: sin homologación, salvo estudiantes de comisión
  /* El Jefe de Programa garantiza que validó contenidos, intensidad horaria y el 80 % de la asignatura repetida: con eso el balance puede avanzar (autora, 06/12/2026) */
  function garantizarRepetidas(e, claves, quien, motivo) {
    e.repGar = e.repGar || {};
    (claves || []).forEach(function (k) { e.repGar[k] = { t: new Date().toISOString(), quien: quien || '', motivo: String(motivo || '').replace(/\s+/g, ' ').trim().slice(0, 300) }; });
    registrar(e, quien, 'garantizó la validación de asignaturas repetidas', (claves || []).join(', '));
  }
  /* Las homologaciones hechas antes de pegar la historia del programa de origen hay que rehacerlas (autora, 06/12/2026): las del Curso Básico se quitan y las de una especialización o maestría de la ENAP quedan por completar hasta pegar las notas. Se hace una sola vez por balance y solo en los creados antes de la fecha de corte. */
  var HOM_REHACER_HASTA = '2026-12-07T03:00:00';
  function rehacerHomologaciones(e, quien) {
    var r = { quitadas: [], pendientes: [] };
    if (!e || e.homRehechas || String(e.creado || '') >= HOM_REHACER_HASTA) return r;
    e.homRehechas = new Date().toISOString();
    var ms = e.manuales || [];
    e.manuales = ms.filter(function (m) {
      if (m.tipo !== 'homologada') return true;
      if (/curso\s+b[aá]sico/i.test(String(m.desde || ''))) { r.quitadas.push(m.cod + ' ' + m.nombre); return false; }
      if (!origenExterno(m.desde) && String(m.desde || '').trim() && !sinMinimoHom(e.programaId, m.desde)) { m.sinNotas = true; r.pendientes.push(m.cod + ' ' + m.nombre); }
      return true;
    });
    if (r.quitadas.length || r.pendientes.length) registrar(e, quien, 'rehízo las homologaciones: quitó ' + r.quitadas.length + ' del Curso Básico y dejó ' + r.pendientes.length + ' por completar', '');
    return r;
  }
  function agregarManual(e, d, quien) {
    var cod = String(d.cod || '').replace(/\s+/g, ' ').trim().toUpperCase(), nombre = limpiarNombre(d.nombre);
    var crd = parseFloat(String(d.crd).replace(',', '.')), nota = parseFloat(String(d.nota).replace(',', '.'));
    var per = String(d.periodo || '').replace(/\s+/g, '').trim();
    if (!cod) return { ok: false, error: 'Escriba el código de la asignatura.' };
    if (!nombre) return { ok: false, error: 'Escriba el nombre de la asignatura.' };
    if (!isFinite(crd) || crd <= 0 || crd > 20) return { ok: false, error: 'Los créditos deben ser un número mayor que 0.' };
    var dipl = d.tipo === 'diplomado';
    if (!/^\d{1,2}[.,]\d{3}$/.test(String(d.nota).trim())) return { ok: false, error: 'La nota se escribe siempre con 3 decimales, por ejemplo 7,500.' };   // regla de la autora (01/12/2026)
    if (!isFinite(nota) || nota < 0 || nota > 10) return { ok: false, error: 'La nota debe estar entre 0 y 10.' };
    var mp = per.match(/^(\d{4})-?([1-4])$/); if (!per) return { ok: false, error: 'Escriba el periodo, por ejemplo 2023-1.' }; if (!mp) return { ok: false, error: 'El periodo se escribe así: 2023-1.' }; per = mp[1] + ' - ' + mp[2];
    var desde = String(d.desde || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (d.tipo === 'homologada' && !desde) return { ok: false, error: 'Indique desde qué programa se homologa la asignatura.' };
    if (d.tipo === 'suficiencia' && nota < NOTA_MIN_SUF) return { ok: false, error: 'El examen de suficiencia exige una calificación igual o superior a 8,000. Esta tiene ' + String(d.nota).trim().replace('.', ',') + '.' };   // Art. 42 lit. c y Art. 49 lit. d
    if (d.tipo === 'homologada') {   // condiciones de la homologación (autora, 05/12/2026)
      if (PROG_SIN_HOMOL.indexOf(e.programaId) >= 0 && !d.comision && !e.comision) return { ok: false, error: 'En los programas de Ciencias Navales no se aceptan homologaciones, salvo para estudiantes que vienen de comisión.' };
      if (nota < NOTA_MIN_HOMOL && !sinMinimoHom(e.programaId, desde)) return { ok: false, error: 'Solo se admite homologar asignaturas con calificación igual o superior a 7,500. Esta tiene ' + String(d.nota).trim().replace('.', ',') + '.' };
    }
    if (d.tipo === 'dirigida' && !desde) return { ok: false, error: 'Indique el programa en el que se vio la asignatura dirigida.' };   // autora, 05/12/2026
    if (d.tipo === 'manual' && d.exigeDesde && !desde) return { ok: false, error: 'Indique el programa o curso de origen de la asignatura.' };   // autora, 05/12/2026
    if (d.tipo === 'homologada' && d.comision && !e.comision) e.comision = true;   // estudiante que viene de comisión: sí puede homologar
    e.manuales = e.manuales || [];
    var id = Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var tipo = dipl ? 'diplomado' : d.tipo === 'suficiencia' ? 'suficiencia' : d.tipo === 'homologada' ? 'homologada' : d.tipo === 'dirigida' ? 'dirigida' : 'manual';
    e.manuales.push({ id: id, cod: cod, nombre: nombre, crd: crd, nota: Math.round(nota * 1000) / 1000, periodo: per || '', verif: d.deOrigen ? true : undefined, tipo: tipo, desde: (tipo === 'homologada' || tipo === 'manual' || tipo === 'dirigida') ? desde : '', motivo: (tipo === 'homologada' || tipo === 'manual') ? String(d.motivo || '').replace(/\s+/g, ' ').trim().slice(0, 300) : '' });
    if (!d.silencio) registrar(e, quien, tipo === 'homologada' ? 'agregó asignatura por homologación' : tipo === 'suficiencia' ? 'agregó asignatura por examen de suficiencia' : tipo === 'diplomado' ? 'agregó asignatura cubierta por Diplomado' : tipo === 'dirigida' ? 'agregó asignatura dirigida' : 'agregó asignatura cargada fuera del SMA', cod + ' ' + nombre + ' · ' + crd + ' créd. · ' + (dipl ? 'Diplomado, nota ' : 'nota ') + nota.toFixed(3) + (tipo === 'homologada' ? ' · desde ' + desde + (d.motivo ? ' · motivo: ' + String(d.motivo).replace(/\s+/g, ' ').trim().slice(0, 300) : '') : tipo === 'manual' ? ' · origen ' + desde + (d.motivo ? ' · por qué no está en el SMA: ' + String(d.motivo).replace(/\s+/g, ' ').trim().slice(0, 300) : '') : tipo === 'dirigida' ? ' · vista en ' + desde : ''));;
    return { ok: true, key: (per ? per : '0000 - ' + e.manuales.length) + '|' + normCode(cod) + '|m' + id };
  }
  /* Homologación que no se pudo identificar (autora, 06/12/2026): el balance queda no válido y no se puede descargar hasta corregirla */
  function marcarNoIdentificada(e, id, valor, quien) {
    var m = (e.manuales || []).filter(function (x) { return x.id === id; })[0]; if (!m || m.tipo !== 'homologada') return false;
    if (valor) m.noIdent = true; else delete m.noIdent;
    registrar(e, quien, valor ? 'marcó la homologación como no identificada' : 'quitó la marca de homologación no identificada', m.cod + ' ' + m.nombre);
    return true;
  }
  /* Cambia una homologada ya puesta (p. ej. su origen): la nueva reemplaza a la vieja y conserva su vínculo con la asignatura del plan (autora, 06/12/2026) */
  function reemplazarManual(e, id, d, quien) {
    var viejo = (e.manuales || []).filter(function (x) { return x.id === id; })[0]; if (!viejo) return { ok: false, error: 'No se encontró la asignatura.' };
    var copia = JSON.stringify(viejo), pos = e.manuales.indexOf(viejo);
    e.manuales = e.manuales.filter(function (x) { return x.id !== id; });
    var r = agregarManual(e, Object.assign({}, d, { silencio: true }), quien);
    if (!r.ok) { e.manuales.splice(pos, 0, JSON.parse(copia)); return r; }
    var suf = '|m' + id, nuevo = r.key;
    Object.keys(e.vinculos).forEach(function (f) { if (e.vinculos[f].slice(-suf.length) === suf) e.vinculos[f] = nuevo; });
    e.optativas.forEach(function (o) { if (o.reg.slice(-suf.length) === suf) o.reg = nuevo; });
    registrar(e, quien, 'cambió el origen de una homologación', viejo.cod + ' ' + viejo.nombre + ' · ahora desde ' + (d.desde || ''));
    return r;
  }
  /* Una homologada que viene del SMA sin tipo: el Jefe dice de dónde viene (autora, 06/12/2026) */
  function definirOrigenHom(e, regKey, desde, motivo, quien) {
    desde = String(desde || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    if (!desde) return { ok: false, error: 'Indique de dónde viene la homologación.' };
    e.homOrigen = e.homOrigen || {}; e.homOrigen[regKey] = { desde: desde, motivo: String(motivo || '').replace(/\s+/g, ' ').trim().slice(0, 300) };
    registrar(e, quien, 'definió el origen de una homologación', regKey + ' · desde ' + desde);
    return { ok: true };
  }
  function quitarManual(e, id, quien) {
    var m = (e.manuales || []).filter(function (x) { return x.id === id; })[0]; if (!m) return false;
    e.manuales = e.manuales.filter(function (x) { return x.id !== id; });
    Object.keys(e.vinculos).forEach(function (f) { if (/\|m/.test(e.vinculos[f]) && e.vinculos[f].slice(-id.length - 2) === '|m' + id) delete e.vinculos[f]; });
    e.optativas = e.optativas.filter(function (o) { return o.reg.slice(-id.length - 2) !== '|m' + id; });
    registrar(e, quien, 'quitó asignatura manual', m.cod + ' ' + m.nombre);
    return true;
  }

  function keyCod(k) { return String(k || '').split('|')[1] || ''; }
  function codigoTomado(e, reg, exceptoFila) {   // ¿esa materia ya fue elegida en otra fila u optativa?
    var c = normCode(reg.cod), tomado = false;
    Object.keys(e.vinculos).forEach(function (id) {
      if (id === exceptoFila) return;
      if (keyCod(e.vinculos[id]) === c) tomado = true;
    });
    e.optativas.forEach(function (o) { if (keyCod(o.reg) === c) tomado = true; });
    return tomado;
  }
  function quienTomo(e, reg, exceptoFila) {   // nombre de la fila u optativa que ya usa esa materia (para avisar al usuario)
    var c = normCode(reg.cod), donde = '';
    Object.keys(e.vinculos).forEach(function (id) { if (id !== exceptoFila && keyCod(e.vinculos[id]) === c) donde = id; });
    if (!donde) e.optativas.forEach(function (o) { if (keyCod(o.reg) === c) donde = 'optativa'; });
    return donde;
  }
  function aplicarEquivalencia(e, fila, reg, quien) {
    if (codigoTomado(e, reg, fila.id)) return false;
    e.vinculos[fila.id] = reg.key; if (e.dipAct) delete e.dipAct[fila.id];   // con una equivalencia ya no es «Diplomado Act.»
    registrar(e, quien, 'aplicó equivalencia a ' + fila.nombreVig,
      reg.cod + ' ' + reg.nombre + ' (' + reg.periodo + ') → ' + (fila.codVig || 'espacio de electiva'));
    return true;
  }
  /* El jefe decide qué es cada Física duplicada: {lab: keyDelLaboratorio} o {mismo: true} (misma materia repetida: vale la de mayor nota). */
  function decidirFisica(e, materiaCod, decision, quien, texto) {
    e.fisica = e.fisica || {};
    e.fisica[materiaCod] = decision;
    registrar(e, quien, 'cambió la lectura de ' + materiaCod + ' repetida', texto || (decision.mismo ? 'es la misma materia repetida (vale la de mayor nota)' : 'una de las dos es el laboratorio'));
  }
  /* «Diplomado Act.»: la asignatura del pénsum queda actualizada por el Diplomado de Actualización (autora, 06/12/2026) */
  function marcarDiplomadoAct(e, filas, quien) {
    e.dipAct = e.dipAct || {}; var n = 0;
    [].concat(filas).forEach(function (f) { if (f && f.id && !e.dipAct[f.id]) { e.dipAct[f.id] = true; n++; } });
    if (n) registrar(e, quien, 'marcó ' + n + (n === 1 ? ' asignatura' : ' asignaturas') + ' como actualizadas por el Diplomado de Actualización', [].concat(filas).map(function (f) { return f.nombreVig; }).join('; '));
    return n;
  }
  function quitarDiplomadoAct(e, fila, quien) {
    if (e.dipAct) delete e.dipAct[fila.id];
    registrar(e, quien, 'quitó «Diplomado Act.» de ' + fila.nombreVig);
  }
  function quitarRegistro(e, key, nombre, quien) {
    e.excluidos = e.excluidos || {}; e.excluidos[key] = true;
    if (e.homOrigen) delete e.homOrigen[key];
    registrar(e, quien, 'quitó una asignatura homologada del balance', nombre || key);
  }
  function quitarEquivalencia(e, fila, quien) {
    delete e.vinculos[fila.id];
    if (fila.origen === 'equiv-rec' || (equivRec[e.programaId] || {})[normCode(fila.codVig)]) { e.sinRec = e.sinRec || {}; e.sinRec[normCode(fila.codVig)] = true; }   // la equivalencia recordada no vuelve a aplicarse a este estudiante
    registrar(e, quien, 'quitó la equivalencia de ' + fila.nombreVig);
  }
  function agregarOptativa(e, bloque, reg, quien) {
    /* una electiva/optativa puede cursarse dos veces con el mismo código (ej. Electiva III): se bloquea solo el mismo registro, no el código */
    if (e.optativas.some(function (o) { return o.reg === reg.key; }) || Object.keys(e.vinculos).some(function (id) { return e.vinculos[id] === reg.key; })) return false;
    e.optativas.push({ bloque: bloque.id, reg: reg.key });
    registrar(e, quien, 'agregó optativa a ' + bloque.label, reg.cod + ' ' + reg.nombre);
    return true;
  }
  function fijarRanuras(e, bloque, n, quien) {
    n = Math.max(0, Math.min(12, Math.round(Number(n) || 0)));
    e.ranuras = e.ranuras || {};
    if (e.ranuras[bloque.id] === n) return false;
    e.ranuras[bloque.id] = n;
    registrar(e, quien, 'cambió el número de electivas de ' + bloque.label, String(n));
    return true;
  }
  function quitarOptativa(e, regKey, quien, nombre) {
    e.optativas = e.optativas.filter(function (o) { return o.reg !== regKey; });
    registrar(e, quien, 'quitó una optativa', nombre || regKey);
  }
  function editarOptativa(e, regKey, campo, valor, quien, antes) {
    if (campo !== 'nombre') return false;   // el código no se edita
    var o = e.optativas.filter(function (x) { return x.reg === regKey; })[0];
    if (!o) return false;
    valor = limpiarNombre(valor);
    if (valor === String(antes || '')) return false;
    o[campo] = valor; o._e = 1;
    registrar(e, quien, 'cambió el ' + (campo === 'cod' ? 'código' : 'nombre') + ' de una optativa', '“' + (antes || '—') + '” → “' + valor + '”');
    return true;
  }

  /* ───────── cruce con el pénsum ───────── */
  function aprobada(reg, minimo) { return reg.def >= minimo || reg.hab >= minimo; }
  function conNota(reg) { return reg.def > 0 || reg.hab > 0 || reg.final > 0; }

  function truncado(n) { return /\.\.\.|…/.test(String(n || '')); }
  function esMayusculas(n) { n = String(n || ''); return n === n.toUpperCase() && n !== n.toLowerCase(); }

  /* Índice de nombres completos del programa: pénsum, equivalencias (todas las columnas), optativas y electivas. */
  function indiceNombres(prog) {
    if (prog._indiceNombres) return prog._indiceNombres;
    var vistos = {}, lista = [];
    function add(cod, nombre) {
      nombre = String(nombre || '').trim();
      if (!nombre || truncado(nombre)) return;
      var k = normTexto(nombre) + '|' + normCode(cod);
      if (vistos[k]) return; vistos[k] = 1;
      lista.push({ cod: normCode(cod), nombre: nombre, tokens: normTexto(nombre).split(' ') });
    }
    Object.keys(prog.catalogo).forEach(function (k) { add(k, prog.catalogo[k].nombre); });
    Object.keys(prog.equivalencias).forEach(function (k) {
      var e = prog.equivalencias[k]; add(k, e.nombre);
      e.alts.forEach(function (a) { add(a.cod, a.nombre); });
    });
    prog._indiceNombres = lista;
    return lista;
  }
  /* “FUNDAMENTOS DE ...” o “PROCED. DISCIPL...” → el nombre completo si hay uno solo posible. */
  function completarTruncado(prog, cod, nombreSMA) {
    var base = String(nombreSMA || '').replace(/(\.\.\.|…).*$/, '');
    var pt = normTexto(base).split(' ').filter(Boolean);
    if (!pt.length) return null;
    var c = normCode(cod);
    var cand = indiceNombres(prog).filter(function (x) {
      if (x.tokens.length < pt.length) return false;
      for (var i = 0; i < pt.length; i++) if (x.tokens[i].indexOf(pt[i]) !== 0) return false;
      return true;
    });
    if (!cand.length) return null;
    var mismo = cand.filter(function (x) { return x.cod === c; });
    var pool = mismo.length ? mismo : cand;
    var nombres = {}; pool.forEach(function (x) { nombres[normTexto(x.nombre)] = x.nombre; });
    var ks = Object.keys(nombres);
    return ks.length === 1 ? nombres[ks[0]] : null;
  }
  /* Nombre completo con el que sale en el balance: Excel del programa primero; el SMA solo si no hay otro. */
  function extraTilde(prog) {   // nombres del pénsum (ya con tildes): de ahí se aprenden más palabras
    if (prog._extraTilde) return prog._extraTilde;
    var l = [];
    Object.keys(prog.catalogo || {}).forEach(function (k) { l.push(prog.catalogo[k].nombre); });
    (prog.items || []).forEach(function (it) { l.push(it.nombre); l.push(it.label); });
    return (prog._extraTilde = l);
  }
  /* Nombres completados a mano (código → nombre): se recuerdan para que, cuando el SMA vuelva a traer ese nombre cortado, salga como se editó. */
  var nombresGuardados = {};
  /* Equivalencias recordadas por programa ({ programaId: { CÓDIGO_VIGENTE: {cod, nombre} } }): lo que se cruzó a mano en un balance se aplica solo en los demás del mismo programa (autora, 05/12/2026). */
  var equivRec = {};
  var HOM_BAJA_BLOQUEA_DESDE = '2026-12-09T05:00:00';   // 09/12/2026 00:00 (Colombia): los balances ya cargados quedan como están; desde el 9 de diciembre una homologada con menos de 7,5 vuelve a bloquear (autora, 09/12/2026)
  var EQUIV_REC_HASTA = '2026-12-07T01:00:00';   // 06/12/2026, 8:00 p. m. (hora de Colombia)
  function fijarEquivalencias(o) { equivRec = o && typeof o === 'object' ? o : {}; }
  function fijarNombres(o) { nombresGuardados = o && typeof o === 'object' ? o : {}; }
  function nombreCompleto(prog, cod, nombreSMA) {
    var c = prog.catalogo[normCode(cod)];
    if (c && c.nombre) return tildar(c.nombre, extraTilde(prog));
    if (truncado(nombreSMA) && nombresGuardados[normCode(cod)]) return nombresGuardados[normCode(cod)];
    if (truncado(nombreSMA)) return tildar(completarTruncado(prog, cod, nombreSMA) || nombreSMA, extraTilde(prog));
    return tildar(esMayusculas(nombreSMA) ? titulo(nombreSMA) : nombreSMA, extraTilde(prog));
  }

  function minimoAprobacion(prog, est) {
    var nivel = (est && est.nivel) || prog.nivel || 'pregrado';
    return /pos/i.test(nivel) ? 7 : 6;
  }

  /* Semestre perdido: basta perder UNA materia (con la mejor nota del periodo si el código se repite).
     Si el estudiante lo repite (en un periodo posterior vuelve a cursar alguna de sus materias), el semestre anterior queda anulado. */
  function periodosPerdidos(regs, minimo) {
    var porPer = {};
    regs.forEach(function (r) { (porPer[r.periodo] = porPer[r.periodo] || []).push(r); });
    var pers = Object.keys(porPer).sort(compararPeriodo), anulados = [];
    pers.forEach(function (per, i) {
      var mejor = {};
      porPer[per].forEach(function (r) {
        var c = normCode(r.cod), nm = Math.max(r.final || 0, r.def || 0, r.hab || 0);
        if (!mejor[c] || nm > mejor[c].nm) mejor[c] = { r: r, nm: nm };
      });
      var codigos = Object.keys(mejor);
      var perdio = codigos.some(function (c) { return !aprobada(mejor[c].r, minimo); });
      if (!perdio) return;
      var repite = pers.slice(i + 1).some(function (q) { return porPer[q].some(function (r) { return codigos.indexOf(normCode(r.cod)) >= 0; }); });
      if (repite) anulados.push(per);
    });
    return anulados;
  }

  var PAR_LAB = { 'CB202': 'CB201', 'CB204': 'CB203' };   // laboratorio -> materia teórica (Oceanografía Física)
  var LAB_DE = { 'CB201': 'CB202', 'CB203': 'CB204' };

  /* prog: resultado de LectorExcel.parsePrograma · e: estado del balance */
  function calcular(prog, e) {
    var sma = unirSMA(e.textos);
    var todos = sma.registros.concat(registrosManuales(e));   // las manuales entran al mismo fondo que las del SMA
    // Oceanografía Física: las dos electivas habituales se ponen solas (una sola vez por balance) y el jefe las puede cambiar
    if (e.programaId === 'oceanografia-fisica' && !e.electivasDef && !(e.firmas && (e.firmas.jefe || e.firmas.decano))) {
      var blq = prog.items.filter(function (i) { return i.kind === 'bloque'; })[0], puestas = 0;
      if (blq) {
        ['OF400', 'OF324'].forEach(function (c) {
          var cand = todos.filter(function (r) { return normCode(r.cod) === c; });
          if (!cand.length || e.optativas.some(function (o) { return keyCod(o.reg) === c; })) return;
          var reg = cand.sort(function (x, y) { return compararPeriodo(y.periodo, x.periodo) || y.item - x.item; })[0];
          e.optativas.push({ bloque: blq.id, reg: reg.key }); puestas++;
        });
      }
      if (puestas) e.electivasDef = true;
    }
    var minimo = minimoAprobacion(prog, e.estudiante);
    var periodosAnulados = periodosPerdidos(todos, minimo);   // semestre perdido y repetido: no cuenta
    /* Semestre anulado: no cuenta, salvo las materias que el estudiante aprobó ahí y no volvió a cursar después (autora, 03/12/2026) */
    var registros = todos.filter(function (r) {
      if (periodosAnulados.indexOf(r.periodo) < 0) return true;
      if (!aprobada(r, minimo)) return false;
      var c = normCode(r.cod);
      return !todos.some(function (q) { return compararPeriodo(q.periodo, r.periodo) > 0 && normCode(q.cod) === c; });
    });
    if (e.excluidos) registros = registros.filter(function (r) { return !e.excluidos[r.key]; });   /* materia quitada a mano del balance (autora, 07/12/2026) */
    // Física Mecánica / Calor y Ondas dos veces en el mismo periodo: una es la materia y la otra el laboratorio. Se le pregunta al jefe.
    var duplicadosFisica = [], labRegs = {};
    Object.keys(LAB_DE).forEach(function (P) {
      var L = LAB_DE[P];
      var itP = prog.items.filter(function (i) { return i.kind === 'mat' && normCode(i.cod) === P; })[0];
      var itL = prog.items.filter(function (i) { return i.kind === 'mat' && normCode(i.cod) === L; })[0];
      if (!itP || !itL) return;
      var recs = registros.filter(function (r) { return normCode(r.cod) === P; });
      var dec = (e.fisica || {})[P];
      if (dec && dec.lab) {
        var lr = registros.filter(function (r) { return r.key === dec.lab; })[0];
        if (lr) { labRegs[L] = lr; registros = registros.filter(function (r) { return r !== lr; }); return; }
        dec = null;
      }
      if (dec && dec.mismo) return;
      var porPer = {};
      recs.forEach(function (r) { (porPer[r.periodo] = porPer[r.periodo] || []).push(r); });
      var per = Object.keys(porPer).filter(function (k) { return porPer[k].length >= 2; }).sort(compararPeriodo).pop();
      if (per) duplicadosFisica.push({ materia: P, lab: L, nombre: itP.nombre, nombreLab: itL.nombre, registros: porPer[per].slice(0, 2) });
    });
    var porClave = {}, porCodigo = {};
    registros.forEach(function (r) {
      porClave[r.key] = r;
      var c = normCode(r.cod);
      (porCodigo[c] = porCodigo[c] || []).push(r);
    });
    function notaMax(r) { return Math.max(r.final || 0, r.def || 0, r.hab || 0); }
    /* Misma materia en distintos programas: vale la de mayor nota; dentro de un mismo programa (otro semestre): la del periodo más reciente (autora, 02/12/2026). */
    function ultimo(lista) {
      var grupos = {}, claves = [];
      lista.forEach(function (r) { var g = r.prog || ''; if (!grupos[g]) { grupos[g] = []; claves.push(g); } grupos[g].push(r); });
      if (claves.length < 2) return ultimoPrograma(lista);
      var mejor = null;
      claves.forEach(function (g) {
        var c = ultimoPrograma(grupos[g]);
        if (c && (!mejor || notaMax(c) > notaMax(mejor) || (notaMax(c) === notaMax(mejor) && compararPeriodo(c.periodo, mejor.periodo) > 0))) mejor = c;
      });
      return mejor;
    }
    function ultimoPrograma(lista) {  // la nota vale del último periodo cursado (repetición)
      var mejor = null;
      lista.forEach(function (r) {
        var cmp = mejor ? compararPeriodo(r.periodo, mejor.periodo) : 1;
        // mismo periodo repetido en el SMA: gana el de mayor nota; si empatan, el último listado
        if (!mejor || cmp > 0 || (cmp === 0 && (notaMax(r) > notaMax(mejor) || (notaMax(r) === notaMax(mejor) && r.item > mejor.item)))) mejor = r;
      });
      /* Materia repetida en el MISMO semestre (regla de la autora, 01/12/2026): la NOTA (con la que se promedia) es la de la asignatura perdida (<mínimo)
         y la habilitación es la nota de la ganada. Ej.: 5.690 y habilitación 7.150. Si hay varias perdidas, vale la de mayor nota. */
      if (mejor) {
        var mismos = lista.filter(function (r) { return compararPeriodo(r.periodo, mejor.periodo) === 0; });
        if (mismos.length > 1) {
          var perd = mismos.filter(function (r) { return !aprobada(r, minimo); }).sort(function (x, y) { return (y.def || 0) - (x.def || 0); });
          var gan = mismos.filter(function (r) { return aprobada(r, minimo); }).sort(function (x, y) { return notaMax(y) - notaMax(x); });
          if (perd.length && gan.length) { var c = {}; Object.keys(perd[0]).forEach(function (k) { c[k] = perd[0][k]; }); c.hab = Math.max(gan[0].def || 0, gan[0].hab || 0); return c; }
        }
      }
      return mejor;
    }

    function mejorIdioma() {
      var mejor = null;
      registros.forEach(function (r) {
        var c = normCode(r.cod);
        if (reservados[c] || usados[c] || !/ingles|idiomas/i.test(normTexto(r.nombre))) return;
        // va el ÚLTIMO nivel (el de número más alto); entre iguales, la mejor nota y luego el periodo más reciente (autora, 03/12/2026)
        if (!mejor || nivelIdioma(r) > nivelIdioma(mejor) || (nivelIdioma(r) === nivelIdioma(mejor) && (notaMax(r) > notaMax(mejor) || (notaMax(r) === notaMax(mejor) && compararPeriodo(r.periodo, mejor.periodo) > 0)))) mejor = r;
      });
      return mejor;
    }
    function nivelIdioma(r) {   // «Nivel 4», «Niv. IV», «Inglés V» o «Inglés 3»: siempre el nivel más alto (autora, 05/12/2026); la persona puede cambiar la equivalencia con el selector de la fila
      var n = String(r.nombre || ''), m = /niv(?:el)?\.?\s*(\d+|[ivx]+)\b/i.exec(n) || /(?:ingl[eé]s|idiomas)\s+(\d+|[ivx]+)\b/i.exec(n) || /\b(\d+|[ivx]+)\s*$/i.exec(n);
      if (!m) return 0; if (/^\d+$/.test(m[1])) return +m[1];
      var R = { i: 1, v: 5, x: 10 }, t = 0, q = m[1].toLowerCase().split('').map(function (c) { return R[c]; });
      q.forEach(function (v, i) { t += (q[i + 1] > v) ? -v : v; }); return t;
    }
    /* Electivas e Inglés: si el SMA trae el mismo código dos veces y NINGUNA se perdió, no es un error: se muestran todas.
       Si alguna se perdió, sigue la regla de siempre (vale la última; en el mismo periodo, la nota es la de la perdida y la habilitación la de la ganada). */
    var asignadas = {}, filasPorCod = {};
    prog.items.forEach(function (i) { if (i.kind === 'mat' && i.cod) filasPorCod[normCode(i.cod)] = (filasPorCod[normCode(i.cod)] || 0) + 1; });
    function esRepetible(it) { return it.kind === 'mat' && /electiv|ingl[eé]s|idiomas/i.test(normTexto(it.nombre) + ' ' + normTexto(it.area)); }
    function repetidaSinPerdidas(lista) { return !!lista && lista.length >= 2 && lista.every(function (r) { return aprobada(r, minimo); }); }
    /* Dos periodos que comparten dos o más materias son el mismo semestre cursado de nuevo: se toma el último. Una sola materia repetida suelta sí se muestra, porque puede ser un código mal asignado. */
    var _repAprob = null;
    function repAprobadas() {   // materias distintas con el mismo código dos o más veces, todas aprobadas
      if (_repAprob == null) _repAprob = Object.keys(porCodigo).filter(function (c) { return repetidaSinPerdidas(porCodigo[c]); }).length;
      return _repAprob;
    }
    function semestreRepetido(a, b) {
      if (!a || !b || a.periodo === b.periodo) return false;
      var ca = {}, n = 0, vis = {};
      registros.forEach(function (x) { if (x.periodo === a.periodo) ca[normCode(x.cod)] = true; });
      registros.forEach(function (x) { var c = normCode(x.cod); if (x.periodo === b.periodo && ca[c] && !vis[c]) { vis[c] = true; n++; } });
      return n >= 2;
    }
    function ordenCronologico(lista) { return lista.slice().sort(function (a, b) { return compararPeriodo(a.periodo, b.periodo) || a.item - b.item; }); }
    // Una asignatura corregida en el pénsum (programas.js › correcciones) cambia de identidad: la equivalencia que se hubiera
    // guardado antes para ese código ya no vale. Se descarta una sola vez por balance (autora, 03/12/2026).
    ((prog.meta && prog.meta.correcciones) || []).forEach(function (c) {
      var k = normCode(c.cod); e.corrAplicadas = e.corrAplicadas || {};
      if (!e.corrAplicadas[k]) { e.corrAplicadas[k] = 1; if (e.vinculos && e.vinculos[k]) delete e.vinculos[k]; }
    });
    // Equivalencias guardadas para una fila que ya no existe en el pénsum (p. ej. MOF305 antes de pasar a ser MOF114): se descartan, para que no sigan reservando la materia.
    (function () {
      var ids = {}; prog.items.forEach(function (it) { ids[it.id] = true; });
      Object.keys(e.vinculos || {}).forEach(function (k) { if (!ids[String(k).split('#')[0]]) delete e.vinculos[k]; });
    })();
    // Asignaturas que nunca llevan equivalencia (programas.js › sinEquivalencia, autora 03/12/2026): se cruzan solo por su propio código.
    // Se descarta cualquier equivalencia guardada en su fila y cualquier otra fila que hubiera tomado esa materia.
    var sinEq = {};
    ((prog.meta && prog.meta.sinEquivalencia) || []).forEach(function (c) { sinEq[normCode(c)] = true; });
    if (Object.keys(sinEq).length) {
      prog.items.forEach(function (it) { if (sinEq[normCode(it.cod)] && e.vinculos) delete e.vinculos[it.id]; });
      Object.keys(e.vinculos || {}).forEach(function (k) { if (sinEq[keyCod(e.vinculos[k])]) delete e.vinculos[k]; });
      for (var si = e.optativas.length - 1; si >= 0; si--) if (sinEq[keyCod(e.optativas[si].reg)] && !(e.optativas[si].cod || e.optativas[si].nombre)) e.optativas.splice(si, 1);
    }
    var reservados = {};        // materias elegidas a mano (electivas/equivalencias/optativas): ninguna otra fila puede tomarlas
    Object.keys(e.vinculos).forEach(function (id) { var c = keyCod(e.vinculos[id]); if (c) reservados[c] = (reservados[c] || 0) + 1; });
    e.optativas.forEach(function (o) { var c = keyCod(o.reg); if (c) reservados[c] = (reservados[c] || 0) + 1; });
    var usados = {};            // códigos del SMA que ya sirvieron a una fila
    var regsUsados = {};
    var lineas = [], bloques = [], faltantes = [];
    // Balances guardados con la estructura anterior del pénsum: sus electivas apuntan a un bloque que ya no existe y quedaban ocultas
    // (pero ocupaban la asignatura). Se pasan al bloque de Electivas vigente.
    // Las asignaturas que son Obligatorias fijas del pénsum no pueden estar además como electivas (así quedaron algunas al reubicarlas): se sueltan
    // para que la obligatoria vuelva a tomar su nota por el código.
    var codObl = {};
    prog.items.forEach(function (it) { if (it.kind === 'mat' && /obligatori/i.test(it.area || '')) codObl[normCode(it.cod)] = true; });
    for (var oi = e.optativas.length - 1; oi >= 0; oi--) if (codObl[keyCod(e.optativas[oi].reg)] && !(e.optativas[oi].cod || e.optativas[oi].nombre)) e.optativas.splice(oi, 1);
    var bloquesIds = {}, bloqueElec = null;
    prog.items.forEach(function (it) { if (it.kind === 'bloque') { bloquesIds[it.id] = true; if (!bloqueElec || /electiv/i.test(it.label || '')) bloqueElec = bloqueElec && /electiv/i.test(bloqueElec.label || '') ? bloqueElec : it; } });
    if (bloqueElec) e.optativas.forEach(function (o) { if (!bloquesIds[o.bloque]) o.bloque = bloqueElec.id; });
    var optPorBloque = {};
    e.optativas.forEach(function (o) { (optPorBloque[o.bloque] = optPorBloque[o.bloque] || []).push(o); });

    prog.items.forEach(function (it) {
      if (it.kind === 'mat' || it.kind === 'slot') {
        var ed = edValida(e.ediciones[it.id], it.cod, prog);
        var credEf = (ed.cred != null && ed.cred !== '') ? Number(ed.cred) : it.cred;
        var reg = null, origen = '', via = '';
        if (e.vinculos[it.id] && porClave[e.vinculos[it.id]] && !usados[keyCod(e.vinculos[it.id])]) {
          reg = porClave[e.vinculos[it.id]]; origen = 'manual';
          var lm = porCodigo[normCode(reg.cod)];
          reg = ultimo(lm) || reg; // si repitió esa materia, vale la última
        } else if (it.kind === 'mat' && labRegs[normCode(it.cod)]) {
          reg = labRegs[normCode(it.cod)]; origen = 'laboratorio';
        } else if (it.kind === 'mat' && /^(ingl[eé]s( por niveles)?|idiomas)$/i.test(String(it.nombre || '').trim()) && mejorIdioma()) {
          // como en la plantilla Excel: la fila de idiomas toma, entre todas las materias de Inglés/Idiomas cursadas, la de mayor nota
          reg = mejorIdioma(); origen = 'idioma';
        } else if (it.kind === 'mat') {
          var cand = [];
          if (ed.cod) cand.push({ c: normCode(ed.cod), o: 'codigo-editado' });
          cand.push({ c: normCode(it.cod), o: 'codigo' });
          var eq = sinEq[normCode(it.cod)] ? null : prog.equivalencias[normCode(it.cod)];
          if (eq) eq.alts.forEach(function (a, i) { cand.push({ c: normCode(a.cod), o: 'equiv' + (i + 1) }); });
          var rec = !sinEq[normCode(it.cod)] && !(e.sinRec || {})[normCode(it.cod)] && String(e.creado || '') < EQUIV_REC_HASTA ? (equivRec[e.programaId] || {})[normCode(it.cod)] : null;   // las equivalencias recordadas solo siguen en los balances creados antes del corte; los nuevos no las traen (autora, 06/12/2026)
          if (rec && rec.cod) cand.push({ c: normCode(rec.cod), o: 'equiv-rec' });
          for (var i = 0; i < cand.length && !reg; i++) {
            if (reservados[cand[i].c]) continue;
            var lista = porCodigo[cand[i].c];
            if (lista && lista.length) {
              if (esRepetible(it) && repetidaSinPerdidas(lista)) reg = ordenCronologico(lista).filter(function (r) { return !asignadas[r.key]; })[0] || ultimo(lista);   // cada fila toma una de las repetidas
              else reg = ultimo(lista);
              origen = cand[i].o;
            }
          }
        }
        var linea = {
          id: it.id, kind: it.kind, area: it.area, codVig: ed.codVig != null ? ed.codVig : (it.cod || ''), nombreVig: tildar(it.nombre, extraTilde(prog)), cred: credEf, credEditable: credEditable(prog, it.cod),
          estado: 'falta', cod: ed.cod || '', nombre: '', nota: null, hab: null, periodo: '',
          origen: origen, regKey: reg ? reg.key : '', editado: !!ed.cod, editadoVig: !!(ed.codVig || ed.cred != null), nombreTruncado: false
        };
        if (reg) {
          usados[normCode(reg.cod)] = true; regsUsados[reg.key] = true;
          (porCodigo[normCode(reg.cod)] || []).forEach(function (r) { regsUsados[r.key] = true; });
          var sinCredito = !(credEf > 0);
          var ok = sinCredito ? conNota(reg) : aprobada(reg, minimo);
          linea.estado = ok ? 'ok' : 'perdida'; linea.credVisto = reg.crd > 0 ? reg.crd : null;
          linea.nota = reg.def; linea.hab = reg.hab > 0 ? reg.hab : null; linea.periodo = reg.periodo; if (reg.dipl) linea.dipl = true; linea.progOrigen = reg.prog || ''; var ov = (e.homOrigen && e.homOrigen[reg.key]) || null; if (ov && delCicloCiencias(e.programaId, reg.prog)) ov = null;   /* lo que viene del SMA de Ciencias Navales es una asignatura normal, no homologada (autora, 06/12/2026) */ linea.homOverride = !!ov; linea.tipoMan = reg.tipo || (ov ? 'homologada' : undefined); linea.desde = reg.desde || (ov && ov.desde) || ''; linea.motivoMan = reg.motivo || (ov && ov.motivo) || ''; linea.nombreMan = reg.nombre || ''; linea.noIdent = !!reg.noIdent; linea.midMan = reg.mid || '';
          if (origen === 'laboratorio') { linea.cod = it.cod; var eqL = prog.equivalencias[normCode(it.cod)]; linea.nombre = linea.nombre || (eqL && eqL.nombre ? tildar(eqL.nombre, extraTilde(prog)) : it.nombre); }
          if (!linea.cod) linea.cod = reg.cod;
          if (!linea.nombre) {
            if (normCode(reg.cod) === normCode(it.cod)) {
              // como en la plantilla Excel: el nombre cursado sale de la lista de Equivalencia (con sus tildes); si no está ahí, el del pénsum
              var eqn = prog.equivalencias[normCode(it.cod)];
              linea.nombre = eqn && eqn.nombre ? tildar(eqn.nombre, extraTilde(prog)) : it.nombre;
            }
            else {
              linea.nombre = nombreCompleto(prog, reg.cod, reg.nombre);
            }
          }
          linea.nombreTruncado = truncado(linea.nombre);
          if (linea.nombreTruncado && ed.nombre) { linea.nombre = ed.nombre; linea.nombreTruncado = false; linea.nombreEditado = true; linea.editado = true; }   // los nombres vienen del pénsum y del SMA; solo se completa uno cortado por el SMA
        }
        if (!reg && linea.estado === 'falta' && e.dipAct && e.dipAct[it.id]) { linea.estado = 'ok'; linea.actDipl = true; linea.origen = 'dipl-act'; linea.nombre = 'Diplomado de Actualización'; }   // actualizada por el Diplomado: suma sus créditos y no tiene nota, así que no entra en el promedio (autora, 06/12/2026)
        if (linea.estado === 'falta') faltantes.push(linea);   // la cursada y no aprobada ('perdida') se incluye en el balance con su nota y no lo deja incompleto
        lineas.push(linea);
        if (reg && esRepetible(it) && !/ingl[eé]s|idiomas/i.test(normTexto(it.nombre))) {   // en la fila de Inglés/Idiomas va solo el último nivel (autora, 03/12/2026)
          var cR = normCode(reg.cod), lR = porCodigo[cR] || [];
          asignadas[reg.key] = true;
          if (it.cod) filasPorCod[normCode(it.cod)] = (filasPorCod[normCode(it.cod)] || 1) - 1;
          if (repetidaSinPerdidas(lR) && !(filasPorCod[cR] > 0)) {     // ya no quedan filas del pénsum con ese código: se muestran las demás repetidas
            ordenCronologico(lR).filter(function (r) { return !asignadas[r.key]; }).forEach(function (r2, n2) {
              asignadas[r2.key] = true;
              var cl = {}; Object.keys(linea).forEach(function (k) { cl[k] = linea[k]; });
              cl.id = it.id + '#r' + (n2 + 2); cl.origen = 'repetida'; cl.regKey = r2.key; cl.editado = false; cl.editadoVig = false;
              cl.cod = r2.cod; cl.nombre = nombreCompleto(prog, r2.cod, r2.nombre); cl.nombreTruncado = truncado(cl.nombre);
              cl.nota = r2.def; cl.hab = r2.hab > 0 ? r2.hab : null; cl.periodo = r2.periodo; cl.estado = 'ok'; cl.codVig = ''; cl.nombreVig = '';
              lineas.push(cl);
            });
          }
        }
        /* Materia que no es electiva ni Inglés, con el mismo código dos veces y ambas aprobadas: la otra también se muestra, marcada como repetida, porque a veces no es repetición sino un código mal asignado y el Jefe debe poder verlo y corregirlo (autora, 09/12/2026) */
        else if (reg && !esRepetible(it)) {
          var lR2 = porCodigo[normCode(reg.cod)] || [];
          if (repetidaSinPerdidas(lR2) && repAprobadas() < 2) {   // si varias materias salen repetidas a la vez, es un semestre cursado de nuevo: solo vale el último y no se muestran (autora, 09/12/2026)
            asignadas[reg.key] = true;
            ordenCronologico(lR2).filter(function (r) { return !asignadas[r.key] && !semestreRepetido(r, reg); }).forEach(function (r2, n2) {   // un semestre cursado dos veces (2.1A y 2.1B) es repetición del semestre: solo vale el último, no se muestran las repetidas (autora, 09/12/2026)
              asignadas[r2.key] = true;
              var cl = {}; Object.keys(linea).forEach(function (k) { cl[k] = linea[k]; });
              cl.id = it.id + '#r' + (n2 + 2); cl.origen = 'repetida'; cl.regKey = r2.key; cl.editado = false; cl.editadoVig = false;
              cl.cod = r2.cod; cl.nombre = nombreCompleto(prog, r2.cod, r2.nombre); cl.nombreTruncado = truncado(cl.nombre);
              cl.nota = r2.def; cl.hab = r2.hab > 0 ? r2.hab : null; cl.periodo = r2.periodo; cl.estado = 'ok'; cl.codVig = ''; cl.nombreVig = '';
              lineas.push(cl);
            });
          }
        }
      } else if (it.kind === 'bloque') {
        var sel = optPorBloque[it.id] || [];
        var credSel = 0, filas = [];
        sel.forEach(function (o) {
          var r = porClave[o.reg];
          if (!r) return;
          regsUsados[r.key] = true; usados[normCode(r.cod)] = true;
          var cat = prog.catalogo[normCode(r.cod)];
          var cred = cat && cat.cred > 0 ? cat.cred : r.crd;
          var okOpt = aprobada(r, minimo);
          var nombre = nombreCompleto(prog, r.cod, r.nombre), nomEd = false, oE = o._e && o.nombre ? { nombre: o.nombre } : {};
          if (truncado(nombre) && oE.nombre) { nombre = oE.nombre; nomEd = true; }
          credSel += okOpt ? cred : 0;
          filas.push({
            id: it.id + ':' + r.key, kind: 'opt', bloque: it.id, area: it.area, codVig: '', nombreVig: '', cred: cred,
            estado: okOpt ? 'ok' : 'perdida', cod: r.cod, nombre: nombre,
            nota: r.def, dipl: !!r.dipl, tipoMan: r.tipo || ((e.homOrigen || {})[r.key] && !delCicloCiencias(e.programaId, r.prog) ? 'homologada' : undefined), desde: r.desde || (delCicloCiencias(e.programaId, r.prog) ? '' : ((e.homOrigen || {})[r.key] || {}).desde) || '', motivoMan: r.motivo || (delCicloCiencias(e.programaId, r.prog) ? '' : ((e.homOrigen || {})[r.key] || {}).motivo) || '', homOverride: !!(e.homOrigen || {})[r.key] && !delCicloCiencias(e.programaId, r.prog), noIdent: !!r.noIdent, midMan: r.mid || '', hab: r.hab > 0 ? r.hab : null, periodo: r.periodo, origen: 'optativa', regKey: r.key, progSMA: r.prog || '',
            nombreTruncado: truncado(nombre), nombreEditado: nomEd, editado: !!nomEd
          });
        });
        /* Electivas I, II, III…: siempre de menor a mayor número romano; las que no terminan en número romano conservan su lugar (autora, 05/12/2026) */
        (function () {
          var ROM = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10 };
          var rom = function (f) { var m = /\b(I|II|III|IV|V|VI|VII|VIII|IX|X)\s*$/i.exec(String(f.nombre || '').trim()); return m ? ROM[m[1].toUpperCase()] : 0; };
          var pos = [], con = [];
          filas.forEach(function (f, i) { if (rom(f)) { pos.push(i); con.push(f); } });
          con.sort(function (x, y) { return rom(x) - rom(y); });
          pos.forEach(function (i, k) { filas[i] = con[k]; });
        })();
        var satisfecho = credSel >= it.req && it.req > 0 ? true : (it.req === 0 ? filas.length > 0 : false);
        bloques.push({ id: it.id, label: it.label, area: it.area, req: it.req, sel: credSel, ok: satisfecho });
        filas.forEach(function (f, i) { f.etiqueta = i === 0 ? it.label : ''; lineas.push(f); });
        // Una línea lista para agregar por cada electiva que falta: créditos exigidos ÷ créditos de cada electiva (si la plantilla no lo dice, 1; Oceanografía Física, 2)
        var ranuras = it.n > 0 ? it.n : (it.req > 0 && it.cred > 0 ? Math.ceil(it.req / it.cred) : (e.programaId === 'oceanografia-fisica' ? 2 : 1));
        var ranurasExcel = ranuras;   // electivas que trae la plantilla de Excel: cuentan en el número oficial de asignaturas
        var elegido = e.ranuras && e.ranuras[it.id] != null ? Number(e.ranuras[it.id]) : null;   // el jefe de programa decide cuántas electivas pone
        if (elegido != null) ranuras = Math.max(elegido, filas.length);
        bloques[bloques.length - 1].ranuras = ranuras; bloques[bloques.length - 1].ranurasExcel = ranurasExcel;
        var tope = elegido != null ? ranuras : Math.max(ranuras, satisfecho ? filas.length : filas.length + 1);   // las electivas que trae el Excel salen siempre (autora, 02/12/2026)   // si faltan créditos y ya se usaron todas las líneas, queda una más para agregar
        for (var v = filas.length; v < tope; v++) {
          lineas.push({ id: it.id + ':vacia' + (v ? v : ''), kind: 'optvacia', bloque: it.id, ranura: v + 1, ranuras: ranuras, credRanura: it.cred || 0, area: it.area, codVig: '', nombreVig: it.label, cred: 0, estado: 'falta', cod: '', nombre: '', nota: null, hab: null, periodo: '', origen: '', regKey: '' });
        }
        if (!satisfecho) faltantes.push({ id: it.id, kind: 'bloque', nombreVig: it.label });
      }
    });

    // Laboratorio sin cursar aparte (Oceanografía Física): sus créditos se suman a la materia teórica, que pasa a llamarse "… y laboratorio"
    lineas.forEach(function (lab) {
      if (lab.kind !== 'mat' || lab.estado !== 'falta' || !PAR_LAB[normCode(lab.codVig)] || !(lab.cred > 0)) return;
      var padre = lineas.filter(function (x) { return x.kind === 'mat' && normCode(x.codVig) === PAR_LAB[normCode(lab.codVig)]; })[0];
      if (!padre || padre.estado === 'falta') return;
      var ed = edValida(e.ediciones[padre.id], padre.codVig, prog);
      if (ed.cred == null || ed.cred === '') padre.cred = (padre.cred || 0) + lab.cred;
      if (padre.nombre && !/laboratorio\s*$/i.test(padre.nombre)) padre.nombre = padre.nombre + ' y laboratorio';
      lab.estado = 'ok'; lab.absorbida = true; lab.cred = 0;
      var q = faltantes.indexOf(lab); if (q >= 0) faltantes.splice(q, 1);
    });

    // asignaturas del SMA que no entraron: candidatas para equivalencias u optativas (la más reciente de cada código)
    var sinUsar = [], vistoCod = {}, optCod = {};
    e.optativas.forEach(function (o) { var c = keyCod(o.reg); if (c) optCod[c] = true; });
    registros.slice().sort(function (a, b) { return compararPeriodo(b.periodo, a.periodo) || b.item - a.item; }).forEach(function (r) {
      if (regsUsados[r.key]) return;
      var c = normCode(r.cod);
      if (usados[c] && !optCod[c]) return;      // un código ya usado como electiva sigue ofreciendo sus otros registros (cursada dos veces)
      if (vistoCod[c] && !optCod[c]) return;
      vistoCod[c] = true; sinUsar.push(r);
    });

    // totales
    var total = 0, suma = 0, aprobadas = 0, filasPensum = 0, ptos = 0, credOptContados = {}, totalBruto = 0, paresProm = [];
    lineas.forEach(function (l) {
      if (l.absorbida) return;
      if (l.kind === 'mat' || l.kind === 'slot' || l.kind === 'opt') {
        filasPensum++;
        if (l.estado === 'ok' || l.estado === 'perdida') {
          var tope = Infinity;   // electivas de más (para completar créditos) no suben el número de asignaturas por encima de las del pénsum (autora, 05/12/2026)
          if (l.kind === 'opt') { var bq = bloques.filter(function (x) { return x.id === l.bloque; })[0]; if (bq && bq.ranurasExcel) tope = bq.ranurasExcel; }
          if (l.kind !== 'opt') aprobadas++; else { credOptContados['n:' + l.bloque] = (credOptContados['n:' + l.bloque] || 0) + 1; if (credOptContados['n:' + l.bloque] <= tope) aprobadas++; }
        }
      }   // las electivas/optativas elegidas cuentan como asignaturas
      if (l.estado === 'ok') totalBruto += l.cred || 0;   // suma real, sin tope: sirve para avisar cuando se pasa de los créditos del programa
      if (l.estado === 'ok') {   // créditos aprobados: solo las aprobadas; las electivas solo hasta los créditos que exige su bloque
        if (l.kind === 'opt') { var bo = bloques.filter(function (b) { return b.id === l.bloque; })[0], ya = credOptContados[l.bloque] || 0, cuenta = bo && bo.req > 0 ? Math.max(0, Math.min(l.cred, bo.req - ya)) : l.cred; credOptContados[l.bloque] = ya + cuenta; total += cuenta; }
        else total += l.cred;
      }
      if ((l.estado === 'ok' || l.estado === 'perdida') && l.cred > 0 && l.nota != null) { suma += l.cred * l.nota; ptos += l.cred; paresProm.push({ cred: l.cred, nota: l.nota }); }   // el promedio incluye también las no aprobadas
    });
    // Oceanografía Física: siempre 60 asignaturas (58 del pénsum + 2 electivas), aunque las electivas aún no estén elegidas
    if (e.programaId === 'oceanografia-fisica') {
      var nOpt = lineas.filter(function (l) { return l.kind === 'opt'; }).length;
      if (nOpt < 2) filasPensum += 2 - nOpt;
    }
    // Créditos del programa (pénsum + los que exigen los bloques de electivas) y cuántos van cargados y aprobados: 58 / 60
    var credPrograma = 0, credCargados = 0;
    lineas.forEach(function (l) {
      if (l.absorbida || l.origen === 'repetida' || (l.kind !== 'mat' && l.kind !== 'slot')) return;
      credPrograma += l.cred || 0; if (l.estado === 'ok') credCargados += l.cred || 0;
    });
    bloques.forEach(function (b) { credPrograma += b.req || 0; credCargados += Math.min(b.sel || 0, b.req || 0); });
    // El total de créditos del programa es el de la fila TOTAL CRÉDITOS del Excel del balance (autora, 01/12/2026); si el jefe cambia créditos de una fila, se ajusta la diferencia
    var credTol = Number((prog.meta && prog.meta.creditosExtra) || 0);
    if (prog.totalCreditosExcel > 0) {
      var delta = 0;
      prog.items.forEach(function (it) { var ed = edValida(e.ediciones[it.id], it.cod, prog); if ((it.kind === 'mat' || it.kind === 'slot') && ed && ed.cred != null && ed.cred !== '') delta += Number(ed.cred) - (it.cred || 0); });
      credPrograma = prog.totalCreditosExcel + delta;
      credCargados = Math.min(credCargados, credPrograma);
      // el total del balance es la suma de los créditos, aunque pase los del programa (autora, 03/12/2026)
    }
    var promedio = promedioPonderado(paresProm);   // redondeo exacto a 3 decimales, como el Excel (SUMPRODUCT de créditos × NOTA / suma de créditos; la habilitación no entra)
    /* Notas automáticas del balance: salen siempre en el recuadro OBSERVACIONES del PDF (autora, 02/12/2026) */
    var notasAuto = [], gExt = [], gIrr = [], gCred = [], cr = function (n) { return n + (n === 1 ? ' crédito' : ' créditos'); };
    var discBase = lineas.filter(function (l) { return !l.absorbida && !l.dipl && l.credVisto > 0 && l.cred > 0 && l.credVisto < l.cred && !l.editadoVig && (/^(manual|equiv|codigo-editado)/.test(l.origen) || l.tipoMan === 'homologada'); });
    /* Lo que el SMA trae del Curso Básico (programa «Curso Básico…» en la historia pegada al inicio) también es una homologación desde el Curso Básico (autora, 06/12/2026) */
    lineas.forEach(function (l) { if (l.desde && /^(cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima)/i.test(l.desde)) l.desde = 'Cursos de Comando'; });   /* los balances guardados con el nombre anterior se ven con el nuevo (autora, 07/12/2026) */
    lineas.forEach(function (l) { if (!l.absorbida && !l.dipl && l.tipoMan === undefined && /curso\s+b[aá]sico/i.test(l.progOrigen || l.progSMA || '')) { l.tipoMan = 'homologada'; l.desde = l.desde || 'Curso Básico de Comando'; } });
    var esCB = function (l) { return /curso\s+b[aá]sico|cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima/i.test(l.desde || '') || RE_CURSO_BASICO.test(l.nombre || ''); };   // el Curso Básico y los Cursos de Comando son cursos de extensión: se tratan igual (autora, 06/12/2026)
    var cbNom = function (l) { return /cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima/i.test(l.desde || '') ? 'Cursos de Comando' : 'Curso Básico'; };
    var cb = lineas.filter(function (l) { return !l.absorbida && !l.dipl && l.tipoMan !== undefined && l.tipoMan !== 'dirigida' && esCB(l); });   // del Curso Básico: por «Homologada desde» o, si se agregó sin ese dato, por el nombre «Curso Básico de Comando»
    var dp = lineas.filter(function (l) { return !l.absorbida && l.dipl && l.estado !== 'falta'; });
    var nomL = function (l) { return (l.codVig ? l.codVig + ' ' : '') + (l.nombreVig || l.nombre || l.cod); };
    var nm = function (l) { return l.nombreVig || l.nombre || l.cod; };
    var nmCr = function (l) { var c = l.credVisto; return (l.nombre || l.nombreVig || l.cod) + (c > 0 ? ': ' + c + (c === 1 ? ' crédito' : ' créditos') + (l.cred > c ? ' frente a los ' + l.cred + ' del plan' : '') : ''); };   // con menos créditos: la materia cursada (no la del plan) con los créditos cursados y los del plan (autora, 06/12/2026)
    var toks = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && !/^(del|las|los|para|con|por|una|uno)$/.test(w); }); };
    var parecidos = function (a, b2) { var x = toks(a), y = toks(b2); if (!x.length || !y.length) return true; var com = x.filter(function (w) { return y.indexOf(w) >= 0; }).length; return com / (x.length + y.length - com) >= 0.5 || com / Math.min(x.length, y.length) >= 0.8; };   // «se parece en su texto»
    var cursadoDe = function (l) { return l.tipoMan === 'homologada' ? (l.nombreMan || '') : (l.origen === 'manual' ? (l.nombre || '') : ''); };
    var distinto = [];   // «denominación no similar» ya no es observación del balance (autora, 05/12/2026); solo va en el resumen al Decano (06/12/2026)
    var homo = lineas.filter(function (l) { return !l.absorbida && !l.dipl && l.tipoMan === 'homologada' || cb.indexOf(l) >= 0; });
    var fuera = lineas.filter(function (l) { return !l.absorbida && l.tipoMan === 'manual' && !l.dipl && cb.indexOf(l) < 0; });   // agregadas a mano, fuera del SMA
    var esCC = function () { return false; };   // el Curso Comando es una especialización: se puede homologar a una maestría y no va en observaciones (autora, 05/12/2026)
    var homoOk = homo.filter(function (l) { return !esCC(l); });
    var hd = homoOk.concat(dp.filter(function (l) { return homo.indexOf(l) < 0; }));
    /* Origen de cada asignatura: una frase por origen (autora, 05/12/2026, opción A). El resumen genérico es solo para el Decano. */
    var origen = function (l) { var d = String(esCB(l) ? cbNom(l) : (l.desde || '')).trim(); if (!d) return ''; return RE_EXTERNOS.test(d) ? 'programas externos a la ENAP' : /curso\s+b[aá]sico/i.test(d) ? 'el Curso Básico' : /cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima/i.test(d) ? 'los Cursos de Comando' : /^especializaci[oó]n$/i.test(d) ? 'una especialización' : /^otra\s+maestr[ií]a$/i.test(d) ? 'otra maestría' : /^ccp$/i.test(d) ? 'el CCP' : /^(diplomado|curso)\b/i.test(d) ? 'el ' + d : 'el programa de ' + d; };
    /* Grado académico: pregrado 1, especialización 2, maestría 3. El Curso Comando equivale a una especialización. «Menos créditos» y «grado inferior» solo aplican si el origen es de un grado inferior al del programa (previos, p. ej. Especialización → Maestría en Gestión Logística) (autora, 05/12/2026) */
    var rangoDe = function (t) { t = String(t || ''); return /maestr/i.test(t) ? 3 : /especializ|cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima/i.test(t) ? 2 : 1; };
    var rangoDest = rangoDe(prog && prog.meta && prog.meta.nombre);
    var rangoOrigen = function (l) { var d = String(esCB(l) ? cbNom(l) : (l.desde || '')).trim(); return !d || /curso\s+b[aá]sico|cursos?\s+(?:de\s+)?comando|especializaci[oó]n\s+en\s+pol[ií]tica\s+y\s+estrategia\s+mar[ií]tima/i.test(d) || RE_EXTERNOS.test(d) ? 0 : rangoDe(d); };   // sin origen o Curso Básico: no se afirma grado
    var inferior = function (l) { var r = rangoOrigen(l); return r > 0 && r < rangoDest; };
    var disc = discBase;   // con menos créditos que el plan: siempre va en observaciones, sin importar el nivel (autora, 05/12/2026)
    var porOrigen = function (ls) { var g = [], ix = {}; ls.forEach(function (l) { var o = origen(l); if (ix[o] == null) { ix[o] = g.length; g.push({ o: o, ls: [] }); } g[ix[o]].ls.push(l); }); return g; };
    var frase = function (ls, sing, plu, extra, o) { return 'El balance contiene ' + (ls.length === 1 ? sing : plu) + extra + (o ? ', desde ' + o : '') + ' (' + ls.map(nm).join(', ') + ').'; };
    /* Materias cuyos créditos en el SMA no coinciden con el plan (hoy MOF114): ya no se editan, el dato sale en OBSERVACIONES (autora, 05/12/2026) */
    (prog && prog.meta && prog.meta.creditosAvisar || []).forEach(function (c) {
      var l = lineas.filter(function (x) { return !x.absorbida && normCode(x.codVig || x.cod) === normCode(c) && x.estado !== 'falta' && x.credVisto > 0 && x.cred > 0 && x.credVisto !== x.cred; })[0];
      if (l) gCred.push('La asignatura ' + nm(l) + ' (' + (l.codVig || l.cod) + ') tiene ' + cr(l.credVisto) + ' en el SMA y se cuenta con ' + cr(l.cred) + ', los del plan de estudios.');
    });
    /* Homologación irregular: de pregrado, diplomado o curso a una especialización o maestría no está prevista, pero los Jefes de Programa la hacen: queda dicho que la aprobó el Jefe de Programa (autora, 05/12/2026) */
    var irregular = function (l) { return !esCC(l) && (esCB(l) || (rangoDest >= 2 && (l.dipl || rangoOrigen(l) === 1))); };   // Curso Básico de Comando: nunca es normal; de pregrado, diplomado o curso a posgrado tampoco
    var irrFrase = function (ls, o) { var des = rangoDest >= 2 ? 'posgrado' : 'pregrado'; return (ls.length === 1 ? 'Se homologó una asignatura' : 'Se homologaron ' + ls.length + ' asignaturas') + ' desde ' + o + ' a un programa de ' + des + ' (' + ls.map(nm).join(', ') + ').'; };   // sin decir «no procede»: solo el hecho (autora, 05/12/2026)   // Curso Básico: no se homologa a pregrado ni a posgrado; pregrado, diplomados y cursos: no a posgrado (autora, 05/12/2026)
    var homoIrr = homoOk.filter(irregular), homoReg = homoOk.filter(function (l) { return !irregular(l); });
    /* Homologadas: solo se dice cuántas son (y cuántas vienen de programas externos a la ENAP); en el PDF cada una lleva un asterisco antes del pénsum cursado. Ya no se nombran por origen ni se avisa si el nombre es distinto (autora, 05/12/2026) */
    /* Una materia del SMA vinculada a mano a otra fila es homologada solo si se cursó en OTRO programa; si el SMA dice que es el mismo programa (cambió de código, no de programa) es cursada normal, aunque el nombre sea igual o distinto. Sin dato de programa se usa el nombre (autora, 05/12/2026) */
    var mismoNombre = function (l) {
      var pd = normTexto(prog && prog.nombre), po = normTexto(l.progOrigen);
      var sinDe = function (t) { return t.replace(/\b(en|de|del|la|el)\b/g, ' ').replace(/\s+/g, ' ').trim(); };   // «Maestría en Gestión Logística» = «MAESTRIA GESTION LOGISTICA»
      if (pd && po) {
        pd = sinDe(pd); po = sinDe(po); if (pd === po || pd.indexOf(po) >= 0 || po.indexOf(pd) >= 0) return true;
        var tk = function (t) { return t.split(' ').filter(function (w) { return w && !/^\d+$/.test(w) && !/^(cohorte|sem|semestre|gestion|programa)$/.test(w); }); };   /* «MAESTRIA LOGISTICA 16 COHORTE» = «Maestría en Gestión Logística»: se comparan las palabras que identifican el programa (autora, 07/12/2026) */
        var ta = tk(pd), tb = tk(po); return ta.length > 0 && tb.length > 0 && (ta.every(function (w) { return tb.indexOf(w) >= 0; }) || tb.every(function (w) { return ta.indexOf(w) >= 0; }));
      }
      var a = normTexto(l.nombreVig), c = normTexto(l.nombre); return !!a && !!c && (a === c || (l.nombreTruncado && (a.indexOf(c.replace(/ ?\.\.\.$/, '')) === 0 || c.indexOf(a) === 0)));
    };
    /* CCP (Administración, Administración Marítima, Ingeniería Electrónica, Ingeniería Naval y Oceanografía Física): las materias que vienen de Ciencias no son homologación (autora, 05/12/2026) */
    var CCP_IDS = ['administracion', 'administracion-maritima', 'ing-electronica', 'ing-naval', 'oceanografia-fisica'];
    var ccpCiencias = function (l) { return l.tipoMan !== 'homologada' && CCP_IDS.indexOf(e.programaId) >= 0 && /CIENCIAS/.test(normTexto(l.progOrigen || l.desde)); };   // lo agregado como «Homologación» siempre lleva asterisco, también desde Ciencias Navales (autora, 06/12/2026)
    /* Maestría en Gestión Logística: toda materia que el estudiante vio en la Especialización en (Gestión) Logística es homologada, también la que cruza directo por código (autora, 05/12/2026) */
    var desdeEsp = function (l) { return false && e.programaId === 'mae-logistica' && l.tipoMan === undefined && ['codigo', 'equiv1', 'equiv2', 'optativa', 'nombre', 'repetida', 'manual'].indexOf(l.origen) >= 0 && /ESPECIALIZACION.*LOGISTICA|^ESP\b.*LOG/.test(normTexto(l.progOrigen || l.progSMA)); };
    /* Ciencias Navales y los CCP son ciclos propedéuticos: lo que se cruza con «Equivalencia» desde un programa del otro ciclo es equivalencia, no homologación (autora, 08/12/2026) */
    var enCicloCN = function (l) { return PROG_SIN_HOMOL.indexOf(e.programaId) >= 0 && l.tipoMan === undefined && l.origen === 'manual' && /INGENIERIA|ADMINISTRACION|OCEANOGRAFIA/.test(normTexto(l.progOrigen || '')); };
    var hom = lineas.filter(function (l) { return !l.absorbida && !l.dipl && !ccpCiencias(l) && !enCicloCN(l) && (l.tipoMan === 'homologada' || cb.indexOf(l) >= 0 || desdeEsp(l) || (l.tipoMan === undefined && l.origen === 'manual' && !mismoNombre(l))); });
    var suf = lineas.filter(function (l) { return !l.absorbida && l.tipoMan === 'suficiencia'; });
    /* La regla de 7,500 solo aplica cuando la homologada viene de otro programa. De la Especialización en Logística (a la Maestría en Gestión Logística) y de Ciencias (a los CCP) con menos de 7,500 el balance sigue sin problema: la nota sale en rojo y no se escribe nada en las observaciones (autora, 06/12/2026). */
    var cicloPrevio = function (l) { return sinMinimoHom(e.programaId, l.progOrigen || l.desde || ''); };
    hom.forEach(function (l) { l.hom = true; l.ext = !!origenExterno(l.desde); if (l.nota != null && l.nota < 7.5) { if (cicloPrevio(l)) l.propBaja = true; else l.homBaja = true; } if (l.noIdent) l.homBaja = true; });   /* menos de 7,500 en una homologada nunca bloquea: queda pendiente y se dice en observaciones (autora, 07/12/2026) */   // homologada con menos de 7,5: no es válida; sale en rojo y el balance queda sin promedio (autora, 06/12/2026)
    var homBajaL = hom.filter(function (l) { return l.homBaja; }), homBaja = homBajaL.map(nm), bajas = homBajaL.filter(function (l) { return !l.noIdent; }), bajasInf = hom.filter(function (l) { return l.propBaja && !l.homBaja; }), sinId = homBajaL.filter(function (l) { return l.noIdent; }), plural = function (n, a, b) { return n === 1 ? a : b; };
    var bloqBaja = String(e.creado || '') >= HOM_BAJA_BLOQUEA_DESDE, noAprob = bajas.filter(function (l) { return l.nota != null && l.nota < minimo; }), bajasBloq = bajas.filter(function (l) { return noAprob.indexOf(l) < 0; }), bloqHom = sinId.concat(bloqBaja ? bajasBloq : []);   // homologada con una asignatura no aprobada: pasa, pero se dice en las observaciones (autora, 09/12/2026)
    bloqHom.forEach(function (l) { l.bloqBaja = true; });
    var pendTipoL = PROG_ORIGEN_OBLIGATORIO.indexOf(e.programaId) >= 0 ? hom.filter(function (l) { return !String(l.desde || '').trim() && l.tipoMan === undefined && !esCB(l) && !desdeEsp(l) && !l.homBaja; }) : [];
    var uniVacia = function (l) { var r = String(l.desde || '').replace(/^[^:]*:\s*/, '').split(' - '); return !(r.length > 1 && r.slice(1).join(' - ').trim()); };
    var pendUniL = hom.filter(function (l) { return !l.homBaja && ((RE_EXTERNOS.test(l.desde || '') && uniVacia(l)) || (l.sinNotas && !sinMinimoHom(e.programaId, l.desde))); });   // de otra universidad sin decir cuál: por completar
    pendUniL.forEach(function (l) { l.pendTipo = true; });
    pendTipoL.forEach(function (l) { l.pendTipo = true; });   // sin decir de dónde viene: queda como pendiente de la fila (autora, 06/12/2026)
    // de otra universidad sin decir cuál: el balance queda «Por completar» (no se descarga), pero no es «no válido» (autora, 06/12/2026)
    var obsRoja = (homBajaL.length || pendTipoL.length) ? [
      noAprob.length ? (plural(noAprob.length, 'La asignatura homologada ', 'Las asignaturas homologadas ') + noAprob.map(function (l) { return nm(l) + ' (nota ' + fmtNota(l.nota) + ')'; }).join(', ') + plural(noAprob.length, ' no está aprobada.', ' no están aprobadas.')) : '',
      bajasBloq.length ? (plural(bajasBloq.length, 'La asignatura homologada ', 'Las asignaturas homologadas ') + bajasBloq.map(function (l) { return nm(l) + ' (nota ' + fmtNota(l.nota) + ')'; }).join(', ') + plural(bajasBloq.length, ' no cumple', ' no cumplen') + ' con la calificación mínima de 7,500 exigida para homologar según el reglamento académico.') : '',
      sinId.length ? ('No se pudo identificar la homologación de ' + plural(sinId.length, 'la asignatura ', 'las asignaturas ') + sinId.map(nm).join(', ') + ': ' + plural(sinId.length, 'no aparece', 'no aparecen') + ' en las notas del programa de origen y ' + plural(sinId.length, 'no es', 'no son') + ' de un programa externo.') : '',
      pendTipoL.length ? ('No está definido el origen de la homologación ' + plural(pendTipoL.length, 'de la asignatura ', 'de las asignaturas ') + pendTipoL.map(nm).join(', ') + ' (de dónde viene y, si es de otra universidad, cuál), que debe actualizarse.') : ''
      ].filter(Boolean).join(' ') : '';  suf.forEach(function (l) { l.suf = true; }); fuera.forEach(function (l) { if (!l.hom && !l.suf) l.fuera = true; });
    lineas.forEach(function (l) { if (!l.absorbida && !l.dipl && l.tipoMan === 'dirigida' && !l.hom && !l.suf) l.dirigida = true; });   // asignatura dirigida: se marca con # en el PDF y no entra en observaciones (autora, 05/12/2026)
    /* Las homologadas con menos créditos, del Curso Básico, de nivel inferior o de institución externa se dicen una sola vez, en el resumen, con la asignatura entre paréntesis (autora, 06/12/2026) */
    /* Con menos créditos pero SIN marca de homologada (equivalencia o código editado): no se dice «homologó», para que las observaciones cuadren con el pie del PDF (*) (autora, 05/12/2026) */
    var discEq = disc.filter(function (l) { return !l.hom; });
    if (discEq.length) gCred.push((discEq.length === 1 ? 'Se registró una asignatura por equivalencia' : 'Se registraron ' + discEq.length + ' asignaturas por equivalencia') + ' con un número de créditos inferior al establecido en el plan de estudios vigente (' + discEq.map(nmCr).join(', ') + ').');
    var homExt = hom.filter(function (l) { return origenExterno(l.desde); });
    /* Orden de las observaciones (autora, 05/12/2026): primero las homologadas de programas externos (si las hay), después las de programas inferiores o diplomados, después los créditos inferiores; al final, que el Jefe aprobó los ajustes */
    /* Homologadas: si no hay novedades no se dice nada (el asterisco del PDF basta). Si las hay (menos créditos, nivel inferior, Curso Básico o el mismo programa / Ciencias Navales), la primera frase dice cuántas de las homologadas tienen cada una (autora, 06/12/2026) */
    var esMismoProg = function (l) { var dn = normTexto(l.desde || ''); return l.tipoMan === 'homologada' && (dn === normTexto(prog && prog.nombre) || /^CIENCIAS NAVALES/.test(dn)); };
    var nCred = hom.filter(function (l) { return disc.indexOf(l) >= 0; }).length, nCB = hom.filter(function (l) { return cb.indexOf(l) >= 0; }).length, nInf = homoIrr.filter(function (l) { return cb.indexOf(l) < 0; }).length, nMis = hom.filter(esMismoProg).length;
    var uno = hom.length === 1, nov = [];
    var parte = function (n, sing, plu) { return uno ? sing : n + ' ' + (n === 1 ? sing : plu); };
    var pr = function (ls, f) { return ' (' + ls.map(f).join('; ') + ')'; };
    var prY = function (ls) { var n = ls.map(nm); return ' (' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n[0]) + ')'; };
    var lCred = hom.filter(function (l) { return disc.indexOf(l) >= 0; }), lInf = homoIrr.filter(function (l) { return cb.indexOf(l) < 0; }), lCB = hom.filter(function (l) { return cb.indexOf(l) >= 0; });
    if (nCred) nov.push(parte(nCred, 'tiene menos créditos que el plan de estudios', 'tienen menos créditos que el plan de estudios') + pr(lCred, nmCr));
    var dest = rangoDest >= 2 ? 'posgrado' : 'pregrado';
    if (nInf) nov.push(parte(nInf, 'proviene de un nivel inferior', 'provienen de un nivel inferior') + pr(lInf, function (l) { return nm(l) + (origen(l) ? ', desde ' + origen(l) : ''); }));
    [['Curso Básico', 'del Curso Básico'], ['Cursos de Comando', 'de los Cursos de Comando']].forEach(function (c) {
      var ls = lCB.filter(function (l) { return cbNom(l) === c[0]; });
      if (ls.length) nov.push(parte(ls.length, 'proviene ' + c[1], 'provienen ' + c[1]) + ' a un programa de ' + dest + prY(ls));
    });
    /* De otra universidad: se dice cuál (la que escribió el Jefe), con las asignaturas entre paréntesis (autora, 06/12/2026) */
    var uniDe = function (l) { var r = String(l.desde || '').replace(/^[^:]*:\s*/, '').split(' - '); return (r.length > 1 ? r.slice(1).join(' - ') : '').trim(); };
    var artUni = function (u) { return !u ? 'otra universidad' : (/^(universidad|escuela|instituci[oó]n|corporaci[oó]n|fundaci[oó]n|academia)/i.test(u) ? 'la ' : /^(instituto|polit[eé]cnico|colegio|centro)/i.test(u) ? 'el ' : '') + u; };
    var gU = [], ixU = {}; homExt.forEach(function (l) { var u = uniDe(l), k = normTexto(u); if (ixU[k] == null) { ixU[k] = gU.length; gU.push({ u: u, ls: [] }); } gU[ixU[k]].ls.push(l); });
    gU.forEach(function (g) { nov.push(parte(g.ls.length, 'proviene de ' + artUni(g.u), 'provienen de ' + artUni(g.u)) + prY(g.ls)); });
    /* Las del mismo programa o de Ciencias Navales ya no se cuentan en el resumen: cada una tiene su frase con la razón del Jefe (autora, 06/12/2026) */
    if (nov.length) gExt.push((uno ? 'La asignatura homologada ' : 'De las ' + hom.length + ' asignaturas homologadas, ') + (nov.length > 1 ? nov.slice(0, -1).join(', ') + ' y ' + nov[nov.length - 1] : nov[0]) + '.');
    /* Homologadas, exámenes de suficiencia y asignaturas por fuera del SMA ya no van en observaciones: se marcan en el PDF (*, **, +). Solo se observa lo que no se puede dejar pasar (autora, 05/12/2026) */
    if (distinto.length) gIrr.push('El balance contiene ' + (distinto.length === 1 ? 'una asignatura homologada cuya denominación no es similar a la de la asignatura del plan de estudios' : 'asignaturas homologadas cuyas denominaciones no son similares a las de las asignaturas del plan de estudios') + ' (' + distinto.map(function (l) { return l.nombreVig + ', homologada por «' + cursadoDe(l) + '»'; }).join('; ') + ').');
    /* El Diplomado de Actualización no es una homologación: valida las asignaturas que el estudiante no vio (autora, 05/12/2026) */
    var actD = lineas.filter(function (l) { return !l.absorbida && l.actDipl; });
    if (actD.length) { var crAct = actD.reduce(function (a, l) { return a + (l.cred || 0); }, 0); gIrr.push(actD.length === 1 ? 'Una asignatura fue actualizada por el Diplomado de Actualización (' + nm(actD[0]) + '; ' + crAct + (crAct === 1 ? ' crédito' : ' créditos') + '). Sus créditos suman al total y no entra en el promedio ponderado.' : actD.length + ' asignaturas fueron actualizadas por el Diplomado de Actualización (' + actD.map(nm).join(', ') + '; ' + crAct + ' créditos). Sus créditos suman al total y no entran en el promedio ponderado.'); }
    if (dp.length) gIrr.push('El balance contiene ' + (dp.length === 1 ? 'una asignatura validada con el Diplomado de Actualización, por no haber sido cursada por el estudiante' : 'asignaturas validadas con el Diplomado de Actualización, por no haber sido cursadas por el estudiante') + ' (' + dp.map(nm).join(', ') + ').');
    if (dp.length) gIrr.push('El Diplomado de Actualización se aprobó con nota ' + String(dp[0].nota.toFixed(3)).replace('.', ',') + (dp[0].periodo ? ' en el periodo ' + dp[0].periodo : '') + (e.actaDipl && e.actaDipl.numero ? ', acta ' + e.actaDipl.numero : '') + (e.actaDipl && e.actaDipl.fecha ? ' del ' + String(e.actaDipl.fecha).split('-').reverse().join('/') : '') + '.');   // se conserva la nota y el acta que ya salían
    /* Homologada desde el mismo programa o desde Ciencias Navales: se incluye a mano y el balance dice por qué, antes de la constancia del Jefe (autora, 06/12/2026) */
    lineas.forEach(function (l) {
      if (l.absorbida || l.dipl || l.tipoMan !== 'homologada' || !String(l.motivoMan || '').trim()) return;
      var dn = normTexto(l.desde || ''), mismo = !!(prog && prog.nombre) && dn === normTexto(prog.nombre), cn = /^CIENCIAS NAVALES/.test(dn);
      if (!mismo && !cn) return;
      var mot = String(l.motivoMan).replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, ''); mot = mot.charAt(0).toLowerCase() + mot.slice(1);   // el motivo va tal como lo escribe el Jefe, sin «porque», con «; motivo:» antes y la primera letra en minúscula (autora, 06/12/2026)
      notasAuto.push('La asignatura ' + l.cod + ' ' + nm(l) + ' se incluyó manualmente en el balance, homologada desde ' + (mismo ? 'el mismo programa' : l.desde) + '; motivo: ' + mot + '.');
    });
    /* Una asignatura está repetida cuando su código cursado sale más de una vez en el balance, o cuando se homologa desde el mismo programa y su nombre es el mismo de otra fila (autora, 06/12/2026). Solo cuentan las filas que aparecen en el balance, no lo que sobra del SMA. */
    var vis = lineas.filter(function (l) { return !l.absorbida && !l.dipl && (l.cod || l.nombre); }), dicha = {};
    var repInv = [];   // asignatura repetida: el balance no es válido hasta corregirlo (autora, 06/12/2026)
    var repKeys = [];   // repetidas aún sin la garantía del Jefe de Programa
    /* Idiomas y las materias en serie (Materia 1, Materia 2 / I, II, III) no cuentan como repetidas (autora, 06/12/2026) */
    var enSerie = function (nombre) { var n = String(nombre || '').replace(/[\s.]+$/, '').trim(); return /^(idiomas?|ingl[eé]s)\b/i.test(n) || /(^|\s)(\d{1,2}|i{1,3}|iv|v|vi{1,3}|ix|x)$/i.test(n); };
    var decirRep = function (cod, nombre, n, permitida) {
      var k = normCode(cod) + '|' + normTexto(nombre); if (dicha[k]) return; dicha[k] = true; if (enSerie(nombre)) return;
      var gar = !permitida && !!(e.repGar && e.repGar[k]);   // el Jefe garantizó que validó contenidos, intensidad y 80 % (autora, 06/12/2026)
      if (!permitida && !gar) { repInv.push(nombre); repKeys.push(k); }
      var jus = gar ? String((e.repGar[k] || {}).motivo || '').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '') : ''; if (jus) jus = jus.charAt(0).toLowerCase() + jus.slice(1);
      notasAuto.push('La asignatura ' + (cod ? cod + ' ' : '') + nombre + ' se encuentra ' + (n === 2 ? 'dos veces' : n + ' veces') + ' en el balance' + (gar ? '; el Jefe de Programa garantiza que validó los contenidos, la intensidad horaria y que corresponde al 80 % de la asignatura' + (jus ? '; justificación: ' + jus : '') + '.' : '.'));
    };
    var porCod = {};
    vis.forEach(function (l) { var k = normCode(l.cod || ''); if (k) (porCod[k] = porCod[k] || []).push(l); });
    Object.keys(porCod).forEach(function (k) {
      var g = porCod[k]; if (g.length < 2 || !g.some(function (l) { return l.tipoMan !== undefined; })) return;
      var l0 = g.filter(function (l) { return l.tipoMan !== undefined; })[0] || g[0];
      var soloExt = g.every(function (l) { return l.tipoMan === 'homologada' && origenExterno(l.desde); });   // de otra universidad sí puede homologarse varias veces (autora, 06/12/2026): se dice, pero no invalida
      decirRep(k, l0.nombre || nm(l0), g.length, soloExt);   // se dice la asignatura cursada, no la del plan (p. ej. «AM801 Aseguramiento de la Calidad», no «Contratación Estatal»)
    });
    vis.filter(esMismoProg).forEach(function (l) {
      var n0 = normTexto(l.nombre || nm(l)); if (!n0) return;
      var otros = vis.filter(function (x) { return x !== l && normTexto(x.nombre || nm(x)) === n0; });
      if (otros.length) decirRep(l.cod, l.nombre || nm(l), otros.length + 1);
    });
    Array.prototype.unshift.apply(notasAuto, gExt);   // el resumen de homologadas va primero (autora, 06/12/2026)
    Array.prototype.push.apply(notasAuto, gIrr.concat(gCred));
    var reqs = e.requisitos || {}, termObs = periodoTerminacion(todos), mv = /(\d{4})\D+([12])/.exec(termObs || '');
    var vencidoObs = false;
    if (mv) { var yv = +mv[1], finv = mv[2] === '1' ? new Date(yv, 5, 30) : new Date(yv, 11, 31); vencidoObs = new Date() > new Date(finv.getFullYear() + 3, finv.getMonth(), finv.getDate(), 23, 59, 59); }
    var da = e.diplomadoAct, detDipl = da ? ' (periodo ' + da.periodo + (da.acta ? ', acta de cierre ' + da.acta : '') + ')' : '';   // periodo, acta y nota (solo Navales e Infantería) del Diplomado (autora, 06/12/2026)
    if (vencidoObs && reqs.pago && reqs.cumple) {   // vencido pero con todo confirmado: queda dicho en observaciones (autora, 04/12/2026)
      notasAuto.push('Este es un balance previo, con una vigencia de 3 años. El estudiante ' + (reqs.diplomado ? 'realizó el Diplomado de Actualización' + detDipl + ' y ' : '') + 'cumplió los requisitos de grado.');
    } else if (reqs.diplomado) notasAuto.push('El estudiante realizó el Diplomado de Actualización' + detDipl + '.');
    /* El Jefe de Programa responde por todo el balance: la constancia sale en todos los balances, nuevos y ya creados, aunque no tengan ajustes (autora, 05/12/2026) */
    /* Entre programas propedéuticos no se exige el 7,5: basta con haber ganado la materia, y no se dice nada en las observaciones (autora, 09/12/2026) */
    notasAuto.push('El balance académico, junto con el plan de estudio y todas las observaciones aquí plasmadas, fueron revisadas y validadas por el Jefe de Programa.');   // también en los ya creados: las observaciones se calculan al abrir o descargar
    /* cierre: siempre al final de las observaciones automáticas (autora, 05/12/2026) */
    /* Ninguna asignatura sale en mayúscula sostenida, venga del pénsum, del catálogo o del SMA: se pasa a Title Case (autora, 06/12/2026, p. ej. «Logística Aplicada») */
    var enTitulo = function (x) { if (x && typeof x.nombre === 'string' && x.nombre.replace(/[^A-Za-zÁÉÍÓÚÜÑ]/g, '').length >= 3 && !x.nombreTruncado) x.nombre = tituloAsig(x.nombre); if (x && typeof x.nombreVig === 'string' && x.nombreVig.replace(/[^A-Za-zÁÉÍÓÚÜÑ]/g, '').length >= 3) x.nombreVig = tituloAsig(x.nombreVig); };   // siempre (no solo en mayúscula sostenida), con siglas y conectores (autora, 09/12/2026)
    lineas.forEach(enTitulo); faltantes.forEach(enTitulo); sinUsar.forEach(enTitulo);
    var avisosNombre = lineas.filter(function (l) { return l.nombreTruncado; }).length;   // con puntos suspensivos: el jefe debe completarlos
    lineas.forEach(function (l) { if (!l.absorbida && repKeys.indexOf(normCode(l.cod) + '|' + normTexto(l.nombre)) >= 0) l.repSin = true; });   // repetida sin la garantía del Jefe: pendiente de la fila
    return {
      lineas: lineas, bloques: bloques, sinUsar: sinUsar, minimo: minimo,
      totalCreditos: totalBruto, creditosBrutos: totalBruto, creditosTolerancia: credTol, creditosPrograma: credPrograma, creditosCargados: credCargados, promedio: (bloqHom.length || repInv.length || pendTipoL.length) ? null : promedio, homBaja: bloqHom.map(nm),   /* homologada con nota baja: se deja y se dice en observaciones, ya no bloquea; solo bloquea la que no se pudo identificar (autora, 09/12/2026) */ homBajaObs: bajas.map(nm), repetidas: repInv, repetidasClaves: repKeys, sinTipo: pendTipoL.map(nm), sinUni: pendUniL.map(nm), propBaja: bajasInf.map(nm), invalido: !!(bloqHom.length || repInv.length || pendTipoL.length), obsRoja: (homBaja.length || repInv.length || pendTipoL.length) ? [obsRoja].concat(notasAuto.filter(function (t) { return / se encuentra (dos|\d+) veces en el balance\.$/.test(t); }), ((bloqHom.length || repInv.length || pendTipoL.length) ? ['Por eso este balance está por corregir y no se calcula el promedio ponderado.'] : [])).filter(Boolean).join(' ') : '', periodoTerm: periodoTerminacion(todos), periodosAnulados: periodosAnulados, duplicadosFisica: duplicadosFisica,
      cruzadas: aprobadas, totalFilas: filasPensum, totalOficial: lineas.filter(function (l) { return !l.absorbida && (l.kind === 'mat' || l.kind === 'slot'); }).length + bloques.reduce(function (a, b) { return a + (b.ranurasExcel || 0); }, 0), faltantes: faltantes, avisosNombre: avisosNombre,
      completo: !bloqHom.length && !repInv.length && !pendTipoL.length && !pendUniL.length && faltantes.length === 0 && avisosNombre === 0 && filasPensum > 0 && registros.length > 0,
      registros: registros, sma: sma, notasAuto: notasAuto,
      homol: { distintoDec: hom.filter(function (l) { return l.nombre && l.nombreVig && !nombresParecidos(l.nombre, l.nombreVig); }).map(function (l) { return (l.nombreVig || l.cod) + ' (cursó «' + String(l.nombre).replace(/\.{3}$/, '') + '»)'; }), menos: disc.map(function (l) { return l.nombreVig || l.nombre || l.cod; }), menosDet: disc.map(function (l) { return (l.nombreVig || l.nombre || l.cod) + ' con ' + l.credVisto + (l.credVisto === 1 ? ' crédito' : ' créditos') + ' frente a ' + l.cred + (l.cred === 1 ? ' crédito que tiene' : ' créditos que tiene') + ' el plan de estudio'; }), hom: hom.map(nm), externas: homExt.map(nm), suf: suf.map(nm), desde: [], dipl: dp.map(nm), fuera: fuera.map(nm), irreg: homoIrr.map(nm), distinto: distinto.map(nm) }   // para el resumen del Decano
    };
  }

  return {
    normCode: normCode, normTexto: normTexto, titulo: titulo, tituloAsig: tituloAsig, fmtNota: fmtNota, fmtFecha: fmtFecha,
    promedioPonderado: promedioPonderado, parseSMA: parseSMA, unirSMA: unirSMA, periodoTerminacion: periodoTerminacion, periodoActual: periodoActual, compararPeriodo: compararPeriodo,
    verificarEstudiante: verificarEstudiante, limpiarNombre: limpiarNombre, setProgramasEnap: setProgramasEnap, origenExterno: origenExterno, nombresParecidos: nombresParecidos, nuevoEstado: nuevoEstado, registrar: registrar,
    tildar: tildar, tildarNombre: tildarNombre, agregarNotas: agregarNotas, filasCursoBasico: filasCursoBasico, MSG_CURSO_BASICO: MSG_CURSO_BASICO, editarCursado: editarCursado, aplicarEquivalencia: aplicarEquivalencia, quienTomo: quienTomo, codigoTomado: codigoTomado,
    quitarEquivalencia: quitarEquivalencia, decidirFisica: decidirFisica, agregarOptativa: agregarOptativa, fijarNombres: fijarNombres, fijarEquivalencias: fijarEquivalencias, fijarRanuras: fijarRanuras, quitarOptativa: quitarOptativa,
    sinMinimoHom: sinMinimoHom, garantizarRepetidas: garantizarRepetidas, rehacerHomologaciones: rehacerHomologaciones, agregarManual: agregarManual, reemplazarManual: reemplazarManual, normDesde: normDesde, definirOrigenHom: definirOrigenHom, registrarDiplomadoAct: registrarDiplomadoAct, marcarDiplomadoAct: marcarDiplomadoAct, quitarDiplomadoAct: quitarDiplomadoAct, vigenciaDiplomado: vigenciaDiplomado, diplomadoConNota: diplomadoConNota, quitarManual: quitarManual, quitarRegistro: quitarRegistro, marcarNoIdentificada: marcarNoIdentificada, editarOptativa: editarOptativa, huella: huella, codigoValidacion: codigoValidacion, estadoFirmas: estadoFirmas, separarHistorias: separarHistorias, estudianteDeSMA: estudianteDeSMA, editarObservaciones: editarObservaciones, editarActaDipl: editarActaDipl, editarRequisito: editarRequisito, MAX_OBSERVACIONES: MAX_OBSERVACIONES, calcular: calcular,
    minimoAprobacion: minimoAprobacion, hash: hash, fichaNombre: fichaNombre, nombresParecidos: nombresParecidos
  };
});
