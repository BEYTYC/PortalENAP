/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/**
 * Balance Académico · ENAP — Google Apps Script (aplicación web independiente)
 *
 * Guardado: SIEMPRE en OneDrive (Microsoft Graph, credenciales de aplicación).
 * Identidad: aplicación independiente (sin Portal); el acceso lo controla el despliegue de Apps Script y,
 *            si se quiere, la propiedad USUARIOS_PERMITIDOS.
 * Plantillas: los Excel Balance_*.xlsm se leen del Portal (…/balances/) o, si no, de OneDrive.
 *
 * Propiedades de la secuencia de comandos (Configuración del proyecto): ver LEEME.md.
 * Ejecute `configurar()` una vez para verificar la conexión con OneDrive.
 */

var APP = 'Balance Académico · ENAP';
var GRAPH = 'https://graph.microsoft.com/v1.0';
var DOMINIO = 'enap.edu.co';
var CARPETA_DEFECTO = 'Balances Académicos ENAP';
var CLAVE_BALANCE = /^balance:[a-z0-9\-]+:\d{1,20}$/;
var ARCHIVO_PLANTILLA = /^Balance_[A-Za-z0-9_]+\.(xlsm|xltm|xlsx)$/;

/* ───────── entrada ───────── */

function doGet(e) {
  var t = HtmlService.createTemplateFromFile('Index');
  t.params = JSON.stringify((e && e.parameter) || {});
  return t.evaluate()
    .setTitle(APP)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);   // se incrusta en el Portal
}

/* ───────── configuración ───────── */

function prop_(k, defecto) {
  var v = PropertiesService.getScriptProperties().getProperty(k);
  return (v === null || v === '') ? (defecto === undefined ? '' : defecto) : v;
}
function requerida_(k) {
  var v = prop_(k);
  if (!v) throw new Error('Falta la propiedad ' + k + ' en la configuración del script (ver LEEME.md).');
  return v;
}

/** Ejecutar una vez desde el editor: comprueba credenciales, OneDrive y carpeta de balances. */
function configurar() {
  var t = tokenApp_();
  var d = graph_('get', rutaDrive_() + '?$select=id,name,webUrl', null, t);
  asegurarCarpeta_(t);
  Logger.log('OneDrive conectado: ' + (d.webUrl || d.name) + '\nCarpeta de balances: ' + carpetaBalances_() +
    '\nAcceso: cualquier cuenta @enap.edu.co (login del Portal). Administradores: ' + admins_().join(', ') +
    '\nPlantillas: ' + (prop_('PORTAL_URL') ? prop_('PORTAL_URL').replace(/\/+$/, '') + '/balances/' : 'OneDrive ' + carpetaPlantillas_()));
}

function carpetaBalances_() { return prop_('ONEDRIVE_CARPETA', CARPETA_DEFECTO).replace(/^\/+|\/+$/g, ''); }
function carpetaPlantillas_() { return prop_('ONEDRIVE_PLANTILLAS', carpetaBalances_() + '/Plantillas').replace(/^\/+|\/+$/g, ''); }

/** OneDrive donde se guarda: de una persona (ONEDRIVE_USUARIO) o una biblioteca (GRAPH_DRIVE_ID). */
function rutaDrive_() {
  var id = prop_('GRAPH_DRIVE_ID');
  if (id) return '/drives/' + encodeURIComponent(id);
  return '/users/' + encodeURIComponent(requerida_('ONEDRIVE_USUARIO')) + '/drive';
}
function rutaItem_(ruta) {
  return rutaDrive_() + '/root:/' + ruta.split('/').map(encodeURIComponent).join('/');
}

/* ───────── Microsoft Graph ───────── */

function tokenApp_() {
  var cache = CacheService.getScriptCache(), c = cache.get('graph_app_token');
  if (c) return c;
  var r = UrlFetchApp.fetch('https://login.microsoftonline.com/' + requerida_('GRAPH_TENANT_ID') + '/oauth2/v2.0/token', {
    method: 'post', muteHttpExceptions: true,
    payload: { client_id: requerida_('GRAPH_CLIENT_ID'), client_secret: requerida_('GRAPH_CLIENT_SECRET'),
               scope: 'https://graph.microsoft.com/.default', grant_type: 'client_credentials' }
  });
  if (r.getResponseCode() !== 200) throw new Error('No se pudo autenticar con Microsoft Graph (' + r.getResponseCode() + ').');
  var d = JSON.parse(r.getContentText());
  cache.put('graph_app_token', d.access_token, Math.max(60, Math.min(d.expires_in - 120, 21000)));
  return d.access_token;
}

/** Llamada JSON a Graph. `cuerpo` es objeto (JSON) o ya texto con `tipo`. */
function graph_(metodo, ruta, cuerpo, token, opciones) {
  opciones = opciones || {};
  var o = { method: metodo, muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + token } };
  if (cuerpo !== null && cuerpo !== undefined) {
    o.payload = typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo);
    o.contentType = opciones.tipo || 'application/json';
  }
  var r, c, intento = 0;
  while (true) {                                 // reintenta fallas de red pasajeras (“Dirección no disponible”) y 429/5xx
    try { r = UrlFetchApp.fetch(GRAPH + ruta, o); c = r.getResponseCode(); }
    catch (err) { if (++intento >= 5) throw err; Utilities.sleep(700 * intento); continue; }
    if ((c === 429 || c >= 500) && ++intento < 5) { Utilities.sleep(900 * intento); continue; }
    break;
  }
  if (opciones.crudo && c < 300) return r;
  if (c === 404 && opciones.noExiste) return null;
  if (c >= 300) throw new Error('OneDrive respondió ' + c + ': ' + String(r.getContentText()).slice(0, 180));
  var t = r.getContentText();
  return t ? JSON.parse(t) : {};
}

function asegurarCarpeta_(token) {
  var partes = carpetaBalances_().split('/'), acumulado = '';
  partes.forEach(function (p) {
    var padre = acumulado ? rutaItem_(acumulado) + ':/children' : rutaDrive_() + '/root/children';
    acumulado = acumulado ? acumulado + '/' + p : p;
    var ya = graph_('get', rutaItem_(acumulado), null, token, { noExiste: true });
    if (!ya) graph_('post', padre, { name: p, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }, token);
  });
}

/* ───────── identidad y roles ───────── */

function sha_(t) {
  return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t)).slice(0, 40);
}

/** Identidad y acceso.
 *  El Portal ENAP entrega el token de Microsoft de quien inició sesión; aquí se verifica con Microsoft Graph (/me).
 *  Entra cualquier cuenta @enap.edu.co (jefes de programa y decanos). Cada usuario solo ve sus balances; los
 *  administradores (propiedad CORREO_PERMITIDO) ven todos. La implementación debe ser de acceso “Cualquier persona”,
 *  pero sin un token válido de una cuenta @enap.edu.co el servidor rechaza todas las acciones.
 *  El argumento `tokenUsuario` es ese token de Microsoft. */
function requiereClave() { return false; }
function admins_() { return String(prop_('CORREO_PERMITIDO', 'jestadisticaplen@enap.edu.co,sea@enap.edu.co,sac@enap.edu.co')).toLowerCase().split(/[,;\s]+/).filter(Boolean); }
var MODULO = 'Generación de Balances Académicos';
/** Roles, módulos y facultad de la cuenta en el Portal (lista de permisos de SharePoint), con el mismo token del login. */
function accesoPortal_(correo, token) {
  var r;
  try { r = UrlFetchApp.fetch(portalUrl_() + 'api/roles', { method: 'post', contentType: 'application/json', payload: JSON.stringify({ correo: correo, accessToken: token }), muteHttpExceptions: true }); }
  catch (e) { throw new Error('No se pudo verificar su acceso en el Portal. Intente de nuevo.'); }
  if (r.getResponseCode() === 403) return { roles: [], modulos: [], facultad: '' };
  if (r.getResponseCode() !== 200) throw new Error('No se pudo verificar su acceso en el Portal (' + r.getResponseCode() + '). Intente de nuevo.');
  var d = JSON.parse(r.getContentText());
  return { roles: d.roles || [], modulos: d.modulos || [], facultad: String(d.facultad || '') };
}
function sesionDe_(tokenUsuario) {
  var token = String(tokenUsuario || '');
  if (!token) throw new Error('Este usuario no tiene acceso a este módulo. Ábralo desde el Portal ENAP.');
  var cache = CacheService.getScriptCache(), k = 'ms3_' + sha_(token), c = cache.get(k), u = null;
  if (c) { try { u = JSON.parse(c); } catch (e) { u = null; } }
  if (!u) {
    var r;
    try { r = UrlFetchApp.fetch('https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName,displayName', { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true }); }
    catch (e) { throw new Error('No se pudo verificar la sesión de Microsoft. Intente de nuevo.'); }
    if (r.getResponseCode() === 401) throw new Error('La sesión de Microsoft venció. Recargue el Portal.');
    if (r.getResponseCode() !== 200) throw new Error('No se pudo verificar la sesión de Microsoft (' + r.getResponseCode() + ').');
    var m = JSON.parse(r.getContentText());
    u = { c: String(m.mail || m.userPrincipalName || '').trim().toLowerCase(), n: String(m.displayName || '').replace(/\s+/g, ' ').trim() };
    if (u.c.slice(-DOMINIO.length - 1) !== '@' + DOMINIO) throw new Error('Este usuario no tiene acceso a este módulo.');
    var p = accesoPortal_(u.c, token);
    u.f = p.facultad;
    u.a = admins_().indexOf(u.c) >= 0 || p.roles.indexOf('ADMIN') >= 0;
    u.o = u.a || u.c === 'posfam@enap.edu.co' || !!p.facultad || p.modulos.indexOf(MODULO) >= 0;   // posfam@ (Posgrados, Facultad de Administración) entra siempre      // entra si está asignada a una facultad, es administradora o se le concedió el módulo
    cache.put(k, JSON.stringify(u), 300);
  }
  return { email: u.c, nombre: u.n || u.c, facultad: u.f || '', roles: u.o ? ['jefe'] : [], acceso: !!u.o, admin: !!u.a, prueba: false };
}

function exigir_(token, permitidos) {
  var s = sesionDe_(token);
  if (!s.acceso) throw new Error('Su cuenta no está asignada a ninguna facultad, por eso no tiene acceso a este módulo. Solicítelo desde el Portal.');
  if (!s.roles.some(function (r) { return permitidos.indexOf(r) >= 0; })) throw new Error('Su cuenta no tiene permiso para esta acción.');
  return s;
}

/** Nombre del Decano de Facultad: es el mismo para todos los balances, se guarda en el servidor. */
function obtenerDecano(token) {
  exigir_(token, ['jefe']);
  return prop_('DECANO_NOMBRE', '');
}
function guardarDecano(token, nombre) {
  exigir_(token, ['jefe']);
  var n = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  PropertiesService.getScriptProperties().setProperty('DECANO_NOMBRE', n);
  return n;
}

/** La pantalla lo llama al abrir. */
function infoSesion(token) { return sesionDe_(token); }

/* ───────── plantillas Excel ───────── */

/** Identifica el programa por las palabras del nombre (sin tildes, mayúsculas, guiones, “BALANCE”, “PARA”, “DE”, “EN” ni extensión). */
function claveArchivo_(nombre) {
  var base = String(nombre).replace(/\.[A-Za-z0-9]+$/, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  var vacias = { BALANCE: 1, PARA: 1, DE: 1, DEL: 1, EN: 1, LA: 1, Y: 1 };
  return base.split(' ').filter(function (w) { return w && !vacias[w]; }).sort().join(' ');
}

/** Excel del programa en base64 (la pantalla lo lee con SheetJS). Los Excel siguen siendo la fuente de verdad. */
function plantilla(token, archivo) {
  exigir_(token, ['jefe']);
  if (!ARCHIVO_PLANTILLA.test(String(archivo))) throw new Error('Nombre de plantilla no válido.');
  var base = prop_('PORTAL_URL').replace(/\/+$/, '');
  var r, motivoPortal = '';
  if (base) {
    var url = base + '/balances/' + encodeURIComponent(archivo);
    try {
      r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
      if (r.getResponseCode() === 200) return Utilities.base64Encode(r.getContent());
      motivoPortal = 'El Portal respondió ' + r.getResponseCode() + ' en ' + url;
    } catch (e) {
      motivoPortal = 'No se pudo conectar con ' + url + ' (' + e.message + ')';
    }
  }
  try {
    var t = tokenApp_();
    r = graph_('get', rutaItem_(carpetaPlantillas_() + '/' + archivo) + ':/content', null, t, { crudo: true });
    return Utilities.base64Encode(r.getContent());
  } catch (e2) {
    var t2 = null, vistos = '';
    try {
      t2 = tokenApp_();
      var hijos = graph_('get', rutaItem_(carpetaPlantillas_()) + ':/children?$select=name,id', null, t2, { noExiste: true });
      if (hijos && hijos.value) {
        var buscado = claveArchivo_(archivo);
        for (var i = 0; i < hijos.value.length; i++) {      // mismo programa aunque el nombre del archivo se escriba distinto
          if (claveArchivo_(hijos.value[i].name) === buscado) {
            return Utilities.base64Encode(graph_('get', rutaDrive_() + '/items/' + hijos.value[i].id + '/content', null, t2, { crudo: true }).getContent());
          }
        }
        vistos = 'La carpeta existe y contiene ' + hijos.value.length + ' archivo(s): ' +
          hijos.value.slice(0, 20).map(function (x) { return x.name; }).join(', ') + '.';
      } else {
        var raiz = graph_('get', rutaDrive_() + '/root/children?$select=name&$top=50', null, t2, { noExiste: true });
        vistos = 'La carpeta “' + carpetaPlantillas_() + '” NO existe en el OneDrive de ' + (prop_('ONEDRIVE_USUARIO') || prop_('GRAPH_DRIVE_ID')) +
          '. En la raíz de ese OneDrive hay: ' + (raiz && raiz.value ? raiz.value.map(function (x) { return x.name; }).join(', ') : '(no se pudo listar)') + '.';
      }
    } catch (e3) { vistos = 'No se pudo explorar OneDrive: ' + e3.message; }
    throw new Error('No se pudo leer ' + archivo + '. ' +
      (motivoPortal ? motivoPortal + '. ' : 'PORTAL_URL no está configurada. ') +
      'En OneDrive (' + carpetaPlantillas_() + ') tampoco: ' + e2.message + ' ' + vistos);
  }
}

/* ───────── balances en OneDrive ───────── */

function nombreArchivo_(key) { return key.replace(/:/g, '_') + '.json'; }
function validarClave_(key) { if (!CLAVE_BALANCE.test(String(key))) throw new Error('Identificador de balance no válido.'); }
function rutaBalance_(key) { return carpetaBalances_() + '/' + nombreArchivo_(key); }
function rutaIndice_() { return carpetaBalances_() + '/_indice.json'; }

function leerIndice_(t) {
  var r = graph_('get', rutaItem_(rutaIndice_()) + ':/content', null, t, { crudo: true, noExiste: true });
  if (!r) return {};
  try { return JSON.parse(r.getContentText()) || {}; } catch (e) { return {}; }
}
function escribirIndice_(idx, t) {
  graph_('put', rutaItem_(rutaIndice_()) + ':/content', JSON.stringify(idx), t, { tipo: 'application/json' });
}

/** Un balance lo ve quien lo generó, el administrador y el Decano al que se envió a firma. */
function puedeVer_(s, res) { return !!res && (s.admin || res.por === s.email || (res.dec && res.dec.correo === s.email)); }
function puedeEditar_(s, res) { return !res || s.admin || res.por === s.email; }

/** Crea o reemplaza el balance. Las imágenes de firma nunca se guardan. */
function guardarBalance(token, key, json, resumen) {
  var s = exigir_(token, ['jefe']);
  validarClave_(key);
  var obj = JSON.parse(json); delete obj.firmasImg; delete obj.firmasDim;
  var contenido = JSON.stringify(obj);
  if (contenido.length > 3.5 * 1024 * 1024) throw new Error('El balance es demasiado grande para guardarlo.');
  var res = JSON.parse(resumen || '{}'); res.key = key; res.actualizado = new Date().toISOString();
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var t = tokenApp_();
    asegurarCarpeta_(t);
    var idx = leerIndice_(t), ant = idx[key];
    if (!puedeEditar_(s, ant)) throw new Error('Este balance lo generó otro usuario (' + (ant.por || '') + '); no se puede modificar.');
    res.por = ant && ant.por ? ant.por : s.email;
    var firmado = !!(obj.firmas && obj.firmas.jefe);
    if (ant && ant.dec && firmado) res.dec = ant.dec;        // si se reabre el balance, se anula también el envío al Decano
    if (!firmado && obj.firmas) obj.firmas.decano = null;
    if (firmado && ant && ant.dec && ant.dec.estado === 'firmado' && !(obj.firmas.decano)) {   // el navegador pudo cargar el balance antes de la firma del Decano: se conserva
      var viejo = graph_('get', rutaItem_(rutaBalance_(key)) + ':/content', null, t, { crudo: true, noExiste: true });
      try { var vo = viejo ? JSON.parse(viejo.getContentText()) : null; if (vo && vo.firmas && vo.firmas.decano && vo.firmas.jefe && vo.firmas.jefe.huella === obj.firmas.jefe.huella) obj.firmas.decano = vo.firmas.decano; } catch (e) {}
    }
    graph_('put', rutaItem_(rutaBalance_(key)) + ':/content', JSON.stringify(obj), t, { tipo: 'application/json' });
    idx[key] = res; escribirIndice_(idx, t);
  } finally { lock.releaseLock(); }
  return true;
}

function cargarBalance(token, key) {
  var s = sesionDe_(token);
  validarClave_(key);
  var idx = leerIndice_(tokenApp_());
  if (!puedeVer_(s, idx[key])) throw new Error('No se encontró el balance.');
  var r = graph_('get', rutaItem_(rutaBalance_(key)) + ':/content', null, tokenApp_(), { crudo: true, noExiste: true });
  if (!r) throw new Error('No se encontró el balance en OneDrive.');
  return r.getContentText();
}

/** Balances propios (o todos, si es administrador). */
function listarBalances(token) {
  var s = exigir_(token, ['jefe']);
  var idx = leerIndice_(tokenApp_());
  return Object.keys(idx).map(function (k) { return idx[k]; })
    .filter(function (e) { return s.admin || e.por === s.email; })
    .sort(function (a, b) { return String(b.actualizado).localeCompare(String(a.actualizado)); }).slice(0, 300);
}

/* ───── Firma del Decano por correo ───── */

function correoValido_(c) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c || '').trim()); }
function esc_(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function nombreEst_(e) { var x = e.estudiante || {}; return String((x.apellidos || '') + ' ' + (x.nombres || '')).replace(/\s+/g, ' ').trim().toUpperCase(); }
function remitente_() { return prop_('CORREO_REMITENTE', 'certificaciones@enap.edu.co'); }
function portalUrl_() { return (prop_('PORTAL_URL', 'https://enap.vercel.app') || '').replace(/\/+$/, '') + '/'; }

/** Correo con el aspecto del Portal, enviado desde el buzón de Certificaciones. Devuelve '' si salió bien, o el motivo. */
function enviarCorreo_(para, asunto, titulo, parrafos, lista) {
  try {
    var li = (lista || []).map(function (x) { return '<li style="margin:2px 0">' + esc_(x) + '</li>'; }).join('');
    var cuerpo = '<div style="font-family:Aptos Display,Segoe UI,Arial,sans-serif;color:#13294b;max-width:560px;margin:0 auto;border:1px solid #d4dbe7;border-radius:10px;overflow:hidden">' +
      '<div style="background:#12294A;color:#fff;padding:16px 22px;border-bottom:3px solid #B8892B"><div style="font-size:12px;opacity:.8">Portal de Servicios Digitales Estadística</div><div style="font-size:18px;font-weight:600">' + esc_(titulo) + '</div></div>' +
      '<div style="padding:20px 22px;font-size:14px;line-height:1.5">' + parrafos.map(function (p) { return '<p style="margin:0 0 12px">' + p + '</p>'; }).join('') +
      (li ? '<ul style="margin:0 0 14px;padding-left:20px">' + li + '</ul>' : '') +
      '<p style="margin:16px 0 0"><a href="' + portalUrl_() + '" style="background:#12294A;color:#fff;text-decoration:none;padding:9px 18px;border-radius:8px;display:inline-block">Ir al Portal ENAP</a></p></div>' +
      '<div style="background:#f3f5f9;padding:10px 22px;font-size:11.5px;color:#4a5a78">Escuela Naval de Cadetes «Almirante Padilla» · Oficina de Estadística. Mensaje automático; no responda a este correo.</div></div>';
    graph_('post', '/users/' + encodeURIComponent(remitente_()) + '/sendMail',
      { message: { subject: asunto, body: { contentType: 'HTML', content: cuerpo }, toRecipients: [{ emailAddress: { address: para } }] }, saveToSentItems: true }, tokenApp_());
    return '';
  } catch (e) { return String(e.message || e).slice(0, 160); }
}

/** El Jefe de Programa envía balances firmados al Decano; le llega un correo con la ruta para firmarlos en el Portal. */
function enviarADecano(token, keys, correoDecano, nombreDecano) {
  var s = exigir_(token, ['jefe']);
  correoDecano = String(correoDecano || '').trim().toLowerCase();
  if (!correoValido_(correoDecano)) throw new Error('Escriba un correo válido para el Decano.');
  var nom = String(nombreDecano || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 80);
  keys = (keys || []).slice(0, 60); keys.forEach(validarClave_);
  var enviados = [], omitidos = [];
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var t = tokenApp_(), idx = leerIndice_(t);
    keys.forEach(function (k) {
      var e = idx[k];
      if (!e || !puedeEditar_(s, e)) return;
      var nombre = nombreEst_(e);
      if (e.fase !== 'firmado') { omitidos.push(nombre + ' (aún no está firmado por el Jefe de Programa)'); return; }
      if (e.dec && e.dec.estado === 'firmado') { omitidos.push(nombre + ' (ya lo firmó el Decano)'); return; }
      e.dec = { estado: 'pendiente', correo: correoDecano, nombre: nom, enviado: new Date().toISOString() };
      enviados.push(nombre);
    });
    if (enviados.length) escribirIndice_(idx, t);
  } finally { lock.releaseLock(); }
  var aviso = '';
  if (enviados.length) {
    aviso = enviarCorreo_(correoDecano, 'Balances académicos para su firma (' + enviados.length + ')', 'Balances académicos para su firma',
      ['Estimado Decano' + (nom ? ' ' + esc_(nom) : '') + ': el Jefe de Programa <b>' + esc_(s.nombre) + '</b> le envió ' + (enviados.length === 1 ? 'un balance académico' : enviados.length + ' balances académicos') + ' para su firma digital.',
       'Para firmarlos, ingrese al Portal con su cuenta institucional y abra <b>Facultades › Generación de Balances Académicos</b>. Allí encontrará los balances pendientes.'], enviados);
  }
  return { enviados: enviados.length, omitidos: omitidos, avisoCorreo: aviso };
}

/** Balances que esperan la firma de la cuenta que inició sesión (el Decano). */
function pendientesDecano(token) {
  var s = sesionDe_(token);
  var idx = leerIndice_(tokenApp_());
  return Object.keys(idx).map(function (k) { return idx[k]; })
    .filter(function (e) { return e.dec && e.dec.estado === 'pendiente' && e.dec.correo === s.email; })
    .sort(function (a, b) { return String(a.dec.enviado).localeCompare(String(b.dec.enviado)); });
}

/** El Decano firma. Queda su firma digital (nombre de su cuenta, fecha y hora) y se avisa por correo al Jefe de Programa. */
function firmarDecano(token, keys) {
  var s = sesionDe_(token);
  keys = (keys || []).slice(0, 60); keys.forEach(validarClave_);
  var firmados = [], porJefe = {};
  var lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    var t = tokenApp_(), idx = leerIndice_(t);
    keys.forEach(function (k) {
      var e = idx[k];
      if (!e || !e.dec || e.dec.estado !== 'pendiente' || e.dec.correo !== s.email) return;
      var r = graph_('get', rutaItem_(rutaBalance_(k)) + ':/content', null, t, { crudo: true, noExiste: true });
      if (!r) return;
      var obj = JSON.parse(r.getContentText());
      if (!obj.firmas || !obj.firmas.jefe) return;
      var ahora = new Date().toISOString();
      obj.firmas.decano = { nombre: e.dec.nombre || s.nombre.toUpperCase(), cargo: 'Decano de Facultad', correo: s.email, fecha: ahora, huella: obj.firmas.jefe.huella };
      if (obj.bitacora && obj.bitacora.push) obj.bitacora.push({ t: ahora, quien: s.email, accion: 'firmó como Decano', detalle: '' });
      graph_('put', rutaItem_(rutaBalance_(k)) + ':/content', JSON.stringify(obj), t, { tipo: 'application/json' });
      e.dec = { estado: 'firmado', correo: s.email, nombre: s.nombre.toUpperCase(), enviado: e.dec.enviado, firmado: ahora };
      e.actualizado = ahora;
      firmados.push(nombreEst_(e));
      (porJefe[e.por] = porJefe[e.por] || []).push(nombreEst_(e));
    });
    if (firmados.length) escribirIndice_(idx, t);
  } finally { lock.releaseLock(); }
  var avisos = [];
  Object.keys(porJefe).forEach(function (jefe) {
    var m = enviarCorreo_(jefe, 'El Decano firmó ' + (porJefe[jefe].length === 1 ? 'un balance académico' : porJefe[jefe].length + ' balances académicos'), 'Balances firmados por el Decano',
      ['El Decano <b>' + esc_(s.nombre) + '</b> firmó ' + (porJefe[jefe].length === 1 ? 'el siguiente balance académico' : 'los siguientes balances académicos') + '. Ya puede descargarlos con ambas firmas en el módulo <b>Generación de Balances Académicos</b>.'], porJefe[jefe]);
    if (m) avisos.push(jefe + ': ' + m);
  });
  return { firmados: firmados.length, avisoCorreo: avisos.join(' · ') };
}

/* ───── Reformas de pénsum (versiones del pénsum creadas por el Jefe de Programa) ───── */
function rutaPensums_() { return carpetaBalances_() + '/_pensums.json'; }
function leerPensums_(t) {
  var r = graph_('get', rutaItem_(rutaPensums_()) + ':/content', null, t, { crudo: true, noExiste: true });
  if (!r) return {};
  try { return JSON.parse(r.getContentText()) || {}; } catch (e) { return {}; }
}
function listarPensums(token) {
  exigir_(token, ['jefe']);
  var o = leerPensums_(tokenApp_());
  return Object.keys(o).map(function (k) { return o[k]; });
}
function limpiarPensum_(p) {
  var txt = function (v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 200); };
  var num = function (v) { var n = Number(v); return isFinite(n) && n >= 0 ? n : 0; };
  if (!/^[a-z0-9-]{3,80}$/.test(String(p.id))) throw new Error('Identificador de pénsum no válido.');
  if (!txt(p.programaId, 60) || !txt(p.nombre, 80)) throw new Error('Faltan el programa o el nombre de la reforma.');
  if (!Array.isArray(p.items) || !p.items.length || p.items.length > 250) throw new Error('El pénsum debe tener entre 1 y 250 filas.');
  return {
    id: String(p.id), programaId: txt(p.programaId, 60), nombre: txt(p.nombre, 80),
    items: p.items.map(function (it) {
      var k = it.kind === 'bloque' ? 'bloque' : (it.kind === 'slot' ? 'slot' : 'mat');
      var o = { kind: k, id: txt(it.id, 60), area: txt(it.area, 120) };
      if (k === 'bloque') { o.label = txt(it.label, 160); o.req = num(it.req); }
      else { o.cod = k === 'mat' ? txt(it.cod, 30) : ''; o.nombre = txt(it.nombre, 200); o.cred = num(it.cred); }
      return o;
    })
  };
}
function guardarPensum(token, json) {
  var s = exigir_(token, ['jefe']);
  var p = limpiarPensum_(JSON.parse(json));
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var t = tokenApp_();
    asegurarCarpeta_(t);
    var o = leerPensums_(t);
    p.actualizado = new Date().toISOString(); p.por = s.email || s.nombre || '';
    if (o[p.id] && o[p.id].creado) p.creado = o[p.id].creado; else p.creado = p.actualizado;
    o[p.id] = p;
    graph_('put', rutaItem_(rutaPensums_()) + ':/content', JSON.stringify(o), t, { tipo: 'application/json' });
  } finally { lock.releaseLock(); }
  return p;
}
function eliminarPensum(token, id) {
  exigir_(token, ['jefe']);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var t = tokenApp_(), o = leerPensums_(t);
    delete o[String(id)];
    graph_('put', rutaItem_(rutaPensums_()) + ':/content', JSON.stringify(o), t, { tipo: 'application/json' });
  } finally { lock.releaseLock(); }
  return true;
}

/** Solo el Jefe de Programa elimina. */
function eliminarBalance(token, key) {
  var s = exigir_(token, ['jefe']);
  validarClave_(key);
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var t = tokenApp_();
    var ant = leerIndice_(t)[key];
    if (ant && !puedeEditar_(s, ant)) throw new Error('Este balance lo generó otro usuario; no se puede eliminar.');
    graph_('delete', rutaItem_(rutaBalance_(key)), null, t, { noExiste: true });
    var idx = leerIndice_(t); delete idx[key]; escribirIndice_(idx, t);
  } finally { lock.releaseLock(); }
  return true;
}
