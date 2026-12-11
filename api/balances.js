/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/**
 * api/balances.js — servidor del módulo "Generación de Balances Académicos".
 *
 * El PDF se genera en el navegador (balances/); aquí se guardan los balances, los pénsums de reforma,
 * el nombre del Decano y se envían los correos de la firma del Decano.
 * Datos (OneDrive de programacion.ditic@, carpeta "Balances Académicos", al lado de "Promedios Académicos"; nunca en el repo):
 *   <año>/<año-periodo>/<programa>/<APELLIDOS NOMBRES - documento>/balance.json   un balance por estudiante y programa
 *   <año>/<año-periodo>/<programa>/<estudiante>/cedula.json   su cédula (texto leído e imágenes) para el certificado de promedio
 *   (los balances anteriores, guardados sueltos en la carpeta "Balances Académicos ENAP", se pasan a esta estructura solos)
 *   _indice.json                          resumen de cada balance (fase, quién lo generó, estado de la firma del Decano)
 *   _pensums.json                         reformas de pénsum
 *   _ajustes.json                         nombre del Decano
 *   firma_<huella-del-correo>.json        imagen de la firma de cada Jefe de Programa y del Decano, con su ubicación en el PDF
 * Quién entra (verificado aquí con el token de Microsoft, no solo en pantalla): cuenta @enap.edu.co que sea administradora,
 *   posfam@, tenga una facultad en la lista de permisos del Portal o tenga concedido el módulo.
 * Cada jefe ve solo sus balances; los administradores ven todos; el Decano ve los que le enviaron.
 * Variables opcionales en Vercel: BALANCES_ONEDRIVE_USUARIO, BALANCES_DRIVE_ID, BALANCES_CARPETA, BALANCES_CORREOS_ADMIN, CORREO_REMITENTE, PORTAL_URL.
 */

const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');
const roles = require('./roles.js');

const GRAPH = 'https://graph.microsoft.com/v1.0';
const DOMINIO = 'enap.edu.co';
const MODULO = 'Generación de Balances Académicos';
const CLAVE_BALANCE = /^balance:[a-z0-9\-]+:\d{1,20}$/;
const USUARIO = process.env.BALANCES_ONEDRIVE_USUARIO || process.env.ONEDRIVE_USUARIO || 'programacion.ditic@enap.edu.co';
const CARPETA_ANTERIOR = (process.env.BALANCES_CARPETA || process.env.ONEDRIVE_CARPETA || 'Balances Académicos ENAP').replace(/^\/+|\/+$/g, '');
const CARPETA_NUEVA = 'Balances Académicos';
/* Modo de pruebas (solo administradoras, decisión de la autora 04/12/2026): cada petición lleva su contexto. En pruebas los balances viven en la subcarpeta
   _PRUEBAS (los documentos reales no se tocan; las imágenes de firma se comparten) y todos los correos llegan a la administradora que está probando. */
const CTX = new AsyncLocalStorage();
const enPruebas = () => !!(CTX.getStore() && CTX.getStore().prueba);
const rutaDe = (nombre) => (enPruebas() && !/^(firma_|_cuentas)/.test(nombre) ? CARPETA + '/_PRUEBAS' : CARPETA) + '/' + nombre;
let CARPETA = CARPETA_ANTERIOR;   /* se resuelve en prepararCarpeta(): junto a "Promedios Académicos" */
const REMITENTE = process.env.CORREO_REMITENTE || 'certificaciones@enap.edu.co';
const PORTAL_URL = (process.env.PORTAL_URL || 'https://enap.vercel.app').replace(/\/+$/, '') + '/';
const ADMINS = String(process.env.BALANCES_CORREOS_ADMIN || 'jestadisticaplen@enap.edu.co,sea@enap.edu.co,sac@enap.edu.co,certificaciones@enap.edu.co,coordcc@enap.edu.co,jcley@enap.edu.co').toLowerCase().split(/[,;\s]+/).filter(Boolean);
/* Cuentas de los Jefes de Programa y su facultad (decisión de la autora, 01/12/2026): entran siempre al módulo y ven los programas de su facultad. */
const FACULTAD_DE_CUENTA = {
  'posfam@enap.edu.co': 'Administración',
  'cpadm@enap.edu.co': 'Administración',
  'jpfof@enap.edu.co': 'Oceanografía',
  'maestriaoceanografia@enap.edu.co': 'Oceanografía',
  'maestriaingnaval@enap.edu.co': 'Ingeniería',
  'jdiv.electronica@enap.edu.co': 'Ingeniería',
  'jdivmecanica@enap.edu.co': 'Ingeniería',
  'jpcn@enap.edu.co': 'Marina Mercante',
  'cpmim@enap.edu.co': 'Infantería de Marina',
  'jpfim@enap.edu.co': 'Infantería de Marina',
  'cadoctoradocm@enap.edu.co': 'Ciencias Navales',
  'jpcna@enap.edu.co': 'Ciencias Navales',
  'jcley@enap.edu.co': 'Ciencias Navales'
};
const SIEMPRE = Object.keys(FACULTAD_DE_CUENTA);

/* Programa(s) que lleva cada cuenta (decisión de la autora, 04/12/2026): quien aparece aquí ve y trabaja SOLO los balances de esos programas, no los de toda la facultad.
   Una cuenta que no esté en esta lista sigue viendo los programas de su facultad. */
const PROGRAMAS_DE_CUENTA = {
  'posfam@enap.edu.co': ['esp-logistica', 'mae-logistica'],
  'cpadm@enap.edu.co': ['administracion', 'administracion-maritima'],
  'jpfof@enap.edu.co': ['oceanografia-fisica'],
  'maestriaoceanografia@enap.edu.co': ['mae-oceanografia'],
  'maestriaingnaval@enap.edu.co': ['mae-ing-naval'],
  'jdiv.electronica@enap.edu.co': ['ing-electronica'],
  'jdivmecanica@enap.edu.co': ['ing-naval'],
  'jpcn@enap.edu.co': ['cn-puente'],
  'mauro.herrera@enap.edu.co': ['cn-maquinas'],
  'cpmim@enap.edu.co': ['cn-infanteria'],
  'jpfim@enap.edu.co': ['cn-infanteria'],
  'jpcna@enap.edu.co': ['cn-navales'],
  'jcley@enap.edu.co': ['cn-navales'],
  'cadoctoradocm@enap.edu.co': ['cn-navales']
};

/* Cuentas editables desde el botón «Configuración» (solo la administradora): _cuentas.json = { cuentas: { correo: { facultad, programas } }, quitadas: [correos] }.
   Lo que se guarda ahí manda sobre la lista de arriba; sin archivo, rige la lista del código. */
let CUENTAS_CFG = { cuentas: {}, quitadas: [] };
function cuentasEfectivas() {
  const ef = {};
  Object.keys(FACULTAD_DE_CUENTA).forEach((c) => { ef[c] = { facultad: FACULTAD_DE_CUENTA[c], programas: (PROGRAMAS_DE_CUENTA[c] || []).slice(), siempre: true }; });
  Object.keys(PROGRAMAS_DE_CUENTA).forEach((c) => { if (!ef[c]) ef[c] = { facultad: '', programas: PROGRAMAS_DE_CUENTA[c].slice(), siempre: false }; });
  (CUENTAS_CFG.quitadas || []).forEach((c) => { delete ef[c]; });
  Object.keys(CUENTAS_CFG.cuentas || {}).forEach((c) => { const x = CUENTAS_CFG.cuentas[c] || {}; ef[c] = { facultad: x.facultad || '', programas: Array.isArray(x.programas) ? x.programas.slice() : [], siempre: true }; });
  return ef;
}
/* Programas de cada facultad (ids de balances/programas.js). Cada Jefe de Programa ve y trabaja los balances de los programas de su facultad (la que tiene en la lista de permisos del Portal). */
const PROGRAMAS_FACULTAD = {
  'administracion': ['administracion', 'administracion-maritima', 'esp-logistica', 'mae-logistica'],
  'oceanografia': ['oceanografia-fisica', 'mae-oceanografia'],
  'ingenieria': ['ing-naval', 'ing-electronica', 'mae-ing-naval'],
  'marina mercante': ['cn-puente', 'cn-maquinas'],
  'infanteria de marina': ['cn-infanteria'],
  'ciencias navales': ['cn-navales']
};
const normFac = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const programasDeFacultad = (f) => { const k = normFac(f); const e = Object.keys(PROGRAMAS_FACULTAD).find((x) => k === x || k.indexOf(x) >= 0); return e ? PROGRAMAS_FACULTAD[e] : []; };

function error(m, s) { const e = new Error(m); e.status = s || 500; return e; }
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ahora = () => new Date().toISOString();

/* ------------------------------ Graph ------------------------------ */
const driveBase = () => (process.env.BALANCES_DRIVE_ID ? `/drives/${encodeURIComponent(process.env.BALANCES_DRIVE_ID)}` : `/users/${encodeURIComponent(USUARIO)}/drive`);
const rutaItem = (r) => `${driveBase()}/root:/${r.split('/').map(encodeURIComponent).join('/')}`;
let TOKEN = null, TOKEN_HASTA = 0;
async function tokenApp() {
  if (!TOKEN || Date.now() > TOKEN_HASTA) { TOKEN = await roles.getAppAccessToken(); TOKEN_HASTA = Date.now() + 30 * 60 * 1000; }
  return TOKEN;
}
async function g(url, op) {
  op = op || {};
  const headers = Object.assign({ Authorization: `Bearer ${await tokenApp()}` }, op.headers || {});
  let body = op.body;
  if (body && typeof body === 'object' && !Buffer.isBuffer(body)) { body = JSON.stringify(body); headers['Content-Type'] = 'application/json'; }
  for (let i = 0; i < 4; i++) {
    let r;
    try { r = await fetch(url.startsWith('http') ? url : GRAPH + url, { method: op.method || 'GET', headers, body }); }
    catch (e) { if (i === 3) throw error('No se pudo conectar con OneDrive. Intente de nuevo.', 502); await new Promise((ok) => setTimeout(ok, 700 * (i + 1))); continue; }
    if ((r.status === 429 || r.status >= 500) && i < 3) { await new Promise((ok) => setTimeout(ok, 900 * (i + 1))); continue; }
    return r;
  }
}

/* La carpeta "Balances Académicos" va en el mismo lugar que "Promedios Académicos" (la carpeta que contiene "Concesiones Especiales" o "Titulación").
   Si todavía existe la carpeta anterior ("Balances Académicos ENAP"), se renombra y se mueve ahí sin copiar nada. */
let CARPETA_LISTA = false, PADRE = null;
async function carpetaPadre() {
  if (PADRE !== null) return PADRE;
  if (process.env.BALANCES_ONEDRIVE_RUTA) return (PADRE = process.env.BALANCES_ONEDRIVE_RUTA.replace(/^\/+|\/+$/g, ''));
  const sinT = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  for (const q of ['Promedios Académicos', 'Concesiones Especiales', 'Titulación', 'Titulacion']) {
    const r = await g(`${driveBase()}/root/search(q='${encodeURIComponent(q)}')?$select=name,folder,parentReference&$top=50`);
    if (!r.ok) continue;
    const it = ((await r.json()).value || []).find((x) => x.folder && sinT(x.name) === sinT(q));
    if (it) { const pr = (it.parentReference && it.parentReference.path) || ''; return (PADRE = decodeURIComponent(pr.replace(/^.*?root:/, '')).replace(/^\/+|\/+$/g, '')); }
  }
  return (PADRE = '');
}
async function prepararCarpeta() {
  if (CARPETA_LISTA) return;
  if (process.env.BALANCES_CARPETA) { CARPETA_LISTA = true; return; }   /* ruta fijada a mano en Vercel: se respeta */
  const padre = await carpetaPadre(), nueva = [padre, CARPETA_NUEVA].filter(Boolean).join('/');
  const existe = async (r) => (await g(rutaItem(r))).ok;
  if (!(await existe(nueva))) {
    const viejas = [CARPETA_ANTERIOR, [padre, CARPETA_ANTERIOR].filter(Boolean).join('/')].filter((v, i, a) => a.indexOf(v) === i);
    let vieja = null; for (const v of viejas) { if (await existe(v)) { vieja = v; break; } }
    if (vieja) {
      const cuerpo = { name: CARPETA_NUEVA };
      let destino = [vieja.split('/').slice(0, -1).join('/'), CARPETA_NUEVA].filter(Boolean).join('/');   /* sin mover: solo cambia el nombre */
      if (padre) { const pm = await g(rutaItem(padre)); if (pm.ok) { cuerpo.parentReference = { id: (await pm.json()).id }; destino = nueva; } }
      const r = await g(rutaItem(vieja), { method: 'PATCH', body: cuerpo });
      if (!r.ok && !(await existe(destino))) { console.error('Balances: no se pudo renombrar la carpeta anterior (' + r.status + '); se sigue usando ' + vieja); CARPETA = vieja; CARPETA_LISTA = true; return; }
      CARPETA = destino; CARPETA_LISTA = true; return;
    }
  }
  CARPETA = nueva; CARPETA_LISTA = true;
}

async function asegurarCarpeta() {
  let acum = '';
  for (const p of (CARPETA + (enPruebas() ? '/_PRUEBAS' : '')).split('/')) {
    const padre = acum ? rutaItem(acum) + ':/children' : driveBase() + '/root/children';
    acum = acum ? acum + '/' + p : p;
    const ya = await g(rutaItem(acum));
    if (ya.status === 404) {
      const c = await g(padre, { method: 'POST', body: { name: p, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' } });
      if (!c.ok && c.status !== 409) throw error(`No se pudo crear la carpeta de balances (${c.status}).`, 502);
    } else if (!ya.ok) throw error(`OneDrive respondió ${ya.status}.`, 502);
  }
}

/* Lee un JSON con su eTag (null si no existe). */
/* Copia en memoria de los archivos compartidos («_indice.json», ajustes…): se vuelve a descargar su contenido solo si su eTag cambió, así que nunca se ve un dato viejo. Antes cada apertura bajaba el índice completo, que crece con cada balance. */
const CACHE_JSON = new Map();
async function leerJson(nombre) {
  const ruta = rutaItem(rutaDe(nombre));
  const m = await g(ruta);
  if (m.status === 404) return { valor: null, eTag: null };
  if (!m.ok) throw error(`No se pudo leer ${nombre} (${m.status}).`, 502);
  const meta = await m.json();
  const guardable = /^_/.test(nombre) && !!meta.eTag, en = guardable ? CACHE_JSON.get(ruta) : null;
  let texto;
  if (en && en.eTag === meta.eTag) texto = en.texto;
  else {
    const c = await g(ruta + ':/content');
    if (c.status === 404) return { valor: null, eTag: null };
    if (!c.ok) throw error(`No se pudo leer ${nombre} (${c.status}).`, 502);
    texto = await c.text();
    if (guardable && texto.length < 6 * 1024 * 1024) { if (CACHE_JSON.size > 40) CACHE_JSON.clear(); CACHE_JSON.set(ruta, { eTag: meta.eTag, texto }); }
  }
  let valor = null; try { valor = JSON.parse(texto); } catch (e) { valor = null; }
  return { valor, eTag: meta.eTag };
}
async function escribirJson(nombre, v, eTag) {
  const headers = { 'Content-Type': 'application/json' };
  if (eTag) headers['If-Match'] = eTag;
  const r = await g(rutaItem(rutaDe(nombre)) + ':/content', { method: 'PUT', body: Buffer.from(JSON.stringify(v)), headers });
  if (r.status === 412) { const e = error('Otro usuario modificó los datos al mismo tiempo.', 409); e.conflicto = true; throw e; }
  if (!r.ok) throw require('./_almacenamiento.js').falloGuardar(nombre, r.status, await r.text());
}
/* Lee-modifica-escribe con control de versión: reintenta si otro proceso escribió en medio. */
async function mutar(nombre, porDefecto, fn) {
  for (let i = 0; i < 6; i++) {
    const { valor, eTag } = await leerJson(nombre);
    const v = valor == null ? porDefecto() : valor;
    const salida = await fn(v);
    try { await escribirJson(nombre, v, eTag); return salida; }
    catch (e) { if (!e.conflicto || i === 5) throw e; await new Promise((ok) => setTimeout(ok, 350 * (i + 1))); }
  }
}
async function borrarArchivo(nombre) {
  const r = await g(rutaItem(rutaDe(nombre)), { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw error(`No se pudo borrar ${nombre} (${r.status}).`, 502);
}

/* ------------------------------ Identidad y acceso ------------------------------ */
const SESIONES = new Map();   /* sha(token) → { u, hasta } */
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');

async function sesionDe(token) {
  token = String(token || '');
  if (!token) throw error('Este usuario no tiene acceso a este módulo. Ábralo desde el Portal ENAP.', 401);
  const k = sha(token), c = SESIONES.get(k);
  if (c && c.hasta > Date.now()) return c.u;
  const r = await fetch(`${GRAPH}/me?$select=mail,userPrincipalName,displayName`, { headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  if (!r) throw error('No se pudo verificar la sesión de Microsoft. Intente de nuevo.', 502);
  if (r.status === 401) throw error('La sesión de Microsoft venció. Recargue el Portal.', 401);
  if (!r.ok) throw error(`No se pudo verificar la sesión de Microsoft (${r.status}).`, 502);
  const m = await r.json();
  const email = String(m.mail || m.userPrincipalName || '').trim().toLowerCase();
  const nombre = String(m.displayName || '').replace(/\s+/g, ' ').trim();
  if (!email.endsWith('@' + DOMINIO)) throw error('Este usuario no tiene acceso a este módulo.', 403);
  /* roles, módulos concedidos y facultad: lista de permisos del Portal (SharePoint). Si no se puede leer, los administradores entran igual. */
  let rls = [], facultad = '', modulos = [], fallo = null;
  for (let i = 0; i < 2; i++) {   /* un fallo momentáneo de SharePoint no debe sacar a nadie: se reintenta una vez (pocas veces, para no alargar la carga) */
    try {
      const t = await tokenApp();
      const sid = await roles.resolveSiteId(t), lid = await roles.resolveListId(t, sid), filas = await roles.leerFilas(t, sid, lid);
      rls = roles.rolesActivosPara(filas, email) || [];
      facultad = String(roles.facultadActivaPara(filas, email) || '');
      fallo = null; break;
    } catch (e) { fallo = e; if (i < 1) await new Promise((ok) => setTimeout(ok, 400)); }
  }
  try { modulos = await require('./accesos-modulos.js').modulosDe(email); } catch (_) { /* sin módulos extra */ }
  await cargarCuentasCfg();
  const cta = cuentasEfectivas()[email], siempre = !!(cta && cta.siempre);
  const admin = ADMINS.includes(email) || rls.includes('ADMIN');
  /* Si la lista de permisos no se pudo leer, la sesión sigue (el Decano solo necesita su identidad para firmar lo que le enviaron), pero sin acceso de Jefe: eso lo corta `exigir`. */
  const noVerificado = !!fallo && !admin && !siempre && !modulos.includes(MODULO);
  const acceso = true;   /* abierto a toda cuenta institucional @enap.edu.co (autora, 08/12/2026); cada quien ve solo los programas de su facultad o de su cuenta */
  const programas = admin ? null : (cta && cta.programas && cta.programas.length ? cta.programas : programasDeFacultad(facultad || (cta && cta.facultad) || ''));
  const u = { email, nombre: nombre || email, facultad, programas, roles: acceso ? ['jefe'] : [], acceso, admin, prueba: false, noVerificado, concedido: modulos.includes(MODULO) || siempre };
  if (!admin && acceso && nombre) await registrarJefe(email, nombre);
  SESIONES.set(k, { u, hasta: Date.now() + (fallo ? 5 * 1000 : 5 * 60 * 1000) });
  if (SESIONES.size > 200) for (const [kk, v] of SESIONES) if (v.hasta < Date.now()) SESIONES.delete(kk);
  return u;
}
/* Nombre de cada Jefe de Programa (lo que sale en Microsoft al entrar al módulo): se guarda en _jefes.json para que lo que genera la administradora salga a nombre del Jefe del programa y nunca al de ella (autora, 06/12/2026) */
const JEFES_VISTOS = {};
async function registrarJefe(email, nombre) {
  if (!email || !nombre || JEFES_VISTOS[email] === nombre) return;
  try { await mutar('_jefes.json', () => ({}), (o) => { if (!o[email] || o[email].nombre !== nombre) o[email] = { nombre, fecha: new Date().toISOString() }; }); JEFES_VISTOS[email] = nombre; } catch (_) { /* sin escritura: se intenta en la próxima sesión */ }
}
/* programaId → { nombre, correo } del Jefe de Programa (registrado) que lleva ese programa; si hay varios, el primero que ya entró al módulo */
function jefesPorPrograma(reg, ef) {
  const out = {};
  Object.keys(ef || {}).sort().forEach((c) => {
    const r = reg && reg[c]; if (!r || !r.nombre) return;
    const ps = ef[c].programas && ef[c].programas.length ? ef[c].programas : programasDeFacultad(ef[c].facultad);
    ps.forEach((p) => { if (!out[p]) out[p] = { nombre: r.nombre, correo: c }; });
  });
  return out;
}
const ERR_PERMISOS = 'No se pudo verificar su facultad en la lista de permisos del Portal. Intente de nuevo en un momento.';
async function exigir(token) {
  const s = await sesionDe(token);
  if (s.noVerificado) throw error(ERR_PERMISOS, 502);
  if (!s.acceso) throw error('Su cuenta no está asignada a ninguna facultad, por eso no tiene acceso a este módulo. Solicítelo desde el Portal.', 403);
  return s;
}
const delPrograma = (s, res) => !!(res && s.programas && s.programas.indexOf(res.programaId) >= 0);   /* es de un programa de su facultad */
/* Cada Jefe de Programa ve y trabaja solo los balances que él generó (decisión de la autora, 01/12/2026); la administradora ve todos. */
/* Lo que crea la administradora es del dueño del programa (autora, 04/12/2026): los Jefes de Programa de ese programa lo ven y lo editan. */
const deAdmin = (res) => !!res && (!!res.deAdmin || ADMINS.includes(String(res.por || '').toLowerCase()));
const delJefe = (s, res) => deAdmin(res) && delPrograma(s, res);
/* A quién avisar cuando el Decano firma: a quien generó el balance y, si lo generó la administradora, también a los Jefes de Programa del programa (autora, 04/12/2026). */
const destinatariosJefe = (e) => {
  const l = [String(e.por || '').toLowerCase()].filter(Boolean);
  if (deAdmin(e)) { const ef = cuentasEfectivas(); Object.keys(ef).forEach((c) => { const ps = ef[c].programas.length ? ef[c].programas : programasDeFacultad(ef[c].facultad); if (ps.indexOf(e.programaId) >= 0 && l.indexOf(c) < 0) l.push(c); }); }
  return l;
};
const puedeVer = (s, res) => !!res && (s.admin || res.por === s.email || delJefe(s, res) || (res.dec && res.dec.correo === s.email));
/* Un balance firmado solo admite que se complete el nombre de una asignatura (cortado por el SMA): lo demás debe quedar idéntico; las firmas se conservan con la huella nueva. */
const ordenado = (v) => Array.isArray(v) ? v.map(ordenado) : (v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => { o[k] = ordenado(v[k]); return o; }, {}) : v);
function sinNombres(o) {
  const c = JSON.parse(JSON.stringify(o || {}));
  delete c.bitacora; delete c.info; delete c.actualizado;
  ['jefe', 'decano'].forEach((k) => { if (c.firmas && c.firmas[k]) delete c.firmas[k].huella; });
  Object.keys(c.ediciones || {}).forEach((k) => { const x = c.ediciones[k]; if (x && typeof x === 'object') { delete x.nombre; delete x.nombreVig; if (!Object.keys(x).length) delete c.ediciones[k]; } });
  (c.optativas || []).forEach((x) => { if (x) { delete x.nombre; delete x._e; } });
  return JSON.stringify(ordenado(c));
}
const soloNombres = (antes, nuevo) => !antes || sinNombres(antes) === sinNombres(nuevo);
const puedeEditar = (s, res) => !res || s.admin || res.por === s.email || delJefe(s, res);
const validarClave = (k) => { if (!CLAVE_BALANCE.test(String(k))) throw error('Identificador de balance no válido.', 400); };
const nombreArchivo = (k) => k.replace(/:/g, '_') + '.json';
const archivoCedula = (k) => 'cedula_' + k.replace(/^balance:/, '').replace(/:/g, '_') + '.json';   /* nombre anterior (sueltos en la carpeta) */
const NOMBRES_PROGRAMA = { 'administracion': 'Administración', 'administracion-maritima': 'Administración Marítima', 'cn-maquinas': 'Ciencias Náuticas para Oficiales Mercantes de Máquinas', 'cn-puente': 'Ciencias Náuticas para Oficiales Mercantes de Puente', 'cn-infanteria': 'Ciencias Navales para Oficiales de Infantería de Marina', 'cn-navales': 'Ciencias Navales para Oficiales Navales', 'esp-logistica': 'Especialización en Logística', 'ing-electronica': 'Ingeniería Electrónica', 'ing-naval': 'Ingeniería Naval', 'mae-logistica': 'Maestría en Gestión Logística', 'mae-ing-naval': 'Maestría en Ingeniería Naval', 'mae-oceanografia': 'Maestría en Oceanografía', 'oceanografia-fisica': 'Oceanografía Física' };
const nombreCarpeta = (t) => String(t || '').replace(/[\\/:*?"<>|#%~&{}]/g, '').replace(/\s+/g, ' ').trim().replace(/\.+$/, '');
/* Carpeta del estudiante: <año>/<año-periodo>/<programa>/<APELLIDOS NOMBRES - documento> (periodo 1: ene–jul; hora de Colombia). Se fija al guardar por primera vez. */
function rutaEstudiante(key, res, fecha) {
  const d = new Date(new Date(fecha || Date.now()).getTime() - 5 * 3600 * 1000), anio = d.getUTCFullYear(), per = d.getUTCMonth() < 7 ? 1 : 2;
  const prog = nombreCarpeta(NOMBRES_PROGRAMA[res.programaId] || res.programaId) || 'Sin programa';
  const est = nombreCarpeta(nombreEst(res)), doc = String(key).split(':')[2];
  return `${anio}/${anio}-${per}/${prog}/${est ? est + ' - ' : ''}${doc}`;
}
const archivoBalanceDe = (key, res) => (res && res.ruta ? `${res.ruta}/balance.json` : nombreArchivo(key));
const archivoCedulaDe = (key, res) => (res && res.ruta ? `${res.ruta}/cedula.json` : archivoCedula(key));
/* Pasa un balance (y su cédula) de la carpeta suelta a la del estudiante. Devuelve la ruta nueva o '' si no había nada que mover. */
async function moverAEstudiante(key, res) {
  if (!res || res.ruta) return res && res.ruta || '';
  const ruta = rutaEstudiante(key, res, res.creado || res.actualizado);
  const { valor: b } = await leerJson(nombreArchivo(key));
  if (!b) return '';
  await escribirJson(`${ruta}/balance.json`, b);
  const { valor: c } = await leerJson(archivoCedula(key));
  if (c) await escribirJson(`${ruta}/cedula.json`, c);
  await borrarArchivo(nombreArchivo(key)); if (c) await borrarArchivo(archivoCedula(key));
  res.ruta = ruta;
  return ruta;
}
const correoValido = (c) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c || '').trim());
const nombreEst = (e) => { const x = e.estudiante || {}; return String((x.apellidos || '') + ' ' + (x.nombres || '')).replace(/\s+/g, ' ').trim().toUpperCase(); };

/* ------------------------------ Correo ------------------------------ */
/** Correo con el aspecto del Portal, desde Certificaciones. Devuelve '' si salió bien, o el motivo. */
async function enviarCorreo(para, asunto, titulo, parrafos, lista, extraHtml, boton, cc) {
  try {
    if (enPruebas()) {   /* modo de pruebas: nada sale a terceros; llega a quien está probando */
      const quien = (CTX.getStore() || {}).correo || para;
      parrafos = ['<b>MODO DE PRUEBAS.</b> Este correo iba dirigido a ' + String(para).replace(/[<>&]/g, '') + '; llegó a su cuenta porque está probando.'].concat(parrafos);
      asunto = '[PRUEBA] ' + asunto; para = quien;
    }
    const { correoPortal, P } = require('./_correo-portal.js');
    const cuerpo = correoPortal({ modulo: 'Generación de Balances Académicos', titulo, saludo: false, cuerpo: parrafos.map((p) => P(p)).join(''), lista, extra: extraHtml, boton: { texto: (boton && boton.texto) || 'Ingrese al Portal', url: (boton && boton.url) || PORTAL_URL }, pre: asunto });
    const r = await g(`/users/${encodeURIComponent(REMITENTE)}/sendMail`, { method: 'POST', body: { message: { subject: asunto, body: { contentType: 'HTML', content: cuerpo }, toRecipients: [{ emailAddress: { address: para } }], ccRecipients: (enPruebas() ? [] : (cc || [])).map((c) => ({ emailAddress: { address: c } })) }, saveToSentItems: true } });
    if (!r.ok) return `correo ${r.status}: ${(await r.text()).slice(0, 120)}`;
    return '';
  } catch (e) { return String(e.message || e).slice(0, 160); }
}

/* ------------------------------ Acciones ------------------------------ */
const A = {};

A.infoSesion = async (s) => {
  /* Con la lista de permisos caída solo pasa quien tiene balances pendientes de firma como Decano; los demás reciben el aviso de reintentar. */
  if (s.noVerificado) {
    let hay = false;
    try { const { valor } = await leerJson('_indice.json'); hay = Object.keys(valor || {}).some((k) => { const e = valor[k]; return e && e.dec && e.dec.estado === 'pendiente' && e.dec.correo === s.email; }); } catch (_) { /* sin lectura */ }
    if (!hay) throw error(ERR_PERMISOS, 502);
  }
  if (!s.admin) return s;
  let jefes = {}; try { const { valor } = await leerJson('_jefes.json'); jefes = jefesPorPrograma(valor || {}, cuentasEfectivas()); } catch (_) { /* sin registro todavía */ }
  return Object.assign({}, s, { cuentas: FACULTAD_DE_CUENTA, jefes });
};

/* ───── Configuración de cuentas (solo la administradora): correos, facultades y programas de cada Jefe de Programa ───── */
const FACULTADES = [['Administración', 'administracion'], ['Ciencias Navales', 'ciencias navales'], ['Infantería de Marina', 'infanteria de marina'], ['Ingeniería', 'ingenieria'], ['Marina Mercante', 'marina mercante'], ['Oceanografía', 'oceanografia']];
async function cargarCuentasCfg() {
  try { await prepararCarpeta(); const { valor } = await leerJson('_cuentas.json'); CUENTAS_CFG = valor && typeof valor === 'object' ? { cuentas: valor.cuentas || {}, quitadas: valor.quitadas || [] } : { cuentas: {}, quitadas: [] }; } catch (_) { /* sin lectura: rige lo último conocido o la lista del código */ }
}
A.leerCuentas = async (s) => {
  if (!s.admin) throw error('Solo la administradora puede ver la configuración de cuentas.', 403);
  await cargarCuentasCfg();
  const ef = cuentasEfectivas();
  /* El nombre de cada persona viene del sistema: es el que Microsoft devuelve cuando entra al módulo (se guarda en _jefes.json); quien aún no ha entrado queda sin nombre (autora, 06/12/2026) */
  let reg = {}; try { const { valor } = await leerJson('_jefes.json'); reg = valor || {}; } catch (_) { /* sin registro todavía */ }
  const nombreDe = (c) => String((reg[c] && reg[c].nombre) || JEFES_VISTOS[c] || '').replace(/\s+/g, ' ').trim();
  return {
    cuentas: Object.keys(ef).sort().map((c) => ({ email: c, nombre: nombreDe(c), facultad: ef[c].facultad, programas: ef[c].programas, acceso: ef[c].siempre })),
    facultades: FACULTADES.map((f) => ({ nombre: f[0], programas: PROGRAMAS_FACULTAD[f[1]] || [] })),
    administradoras: ADMINS
  };
};
A.guardarCuentas = async (s, json) => {
  if (!s.admin) throw error('Solo la administradora puede cambiar la configuración de cuentas.', 403);
  if (enPruebas()) throw error('Salga del modo de pruebas para cambiar las cuentas: este cambio sí es real.', 400);
  let lista; try { lista = JSON.parse(json); } catch (_) { lista = null; }
  if (!Array.isArray(lista) || lista.length > 200) throw error('La lista de cuentas no es válida.', 400);
  const cuentas = {}, vistos = new Set();
  lista.forEach((x) => {
    const c = String((x && x.email) || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) || !c.endsWith('@' + DOMINIO)) throw error(`El correo «${c || '(vacío)'}» no es institucional válido (@${DOMINIO}).`, 400);
    if (vistos.has(c)) throw error(`El correo ${c} está repetido.`, 400);
    vistos.add(c);
    const fac = FACULTADES.find((f) => f[0] === String((x && x.facultad) || ''));
    if (!fac) throw error(`Elija la facultad de ${c}.`, 400);
    const validos = PROGRAMAS_FACULTAD[fac[1]] || [];
    const progs = (Array.isArray(x.programas) ? x.programas : []).filter((p) => validos.indexOf(p) >= 0);
    cuentas[c] = { facultad: fac[0], programas: progs };
  });
  const base = Object.keys(cuentasEfectivasBase());
  const quitadas = base.filter((c) => !vistos.has(c));
  await asegurarCarpeta();
  await escribirJson('_cuentas.json', { cuentas, quitadas, actualizado: ahora(), por: s.email });
  CUENTAS_CFG = { cuentas, quitadas };
  SESIONES.clear();
  return true;
};
function cuentasEfectivasBase() {
  const guardada = CUENTAS_CFG; CUENTAS_CFG = { cuentas: {}, quitadas: [] };
  try { return cuentasEfectivas(); } finally { CUENTAS_CFG = guardada; }
}

A.obtenerDecano = async (s) => { const { valor } = await leerJson('_ajustes.json'); return (valor && valor.decano) || ''; };
A.guardarDecano = async (s, nombre) => {
  const n = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  await asegurarCarpeta();
  await mutar('_ajustes.json', () => ({}), (o) => { o.decano = n; });
  return n;
};

/* Tamaño y posición de las firmas por programa: lo fija la administradora y vale para todos los balances de ese programa (autora, 05/12/2026) */
A.ajusteFirmas = async (s) => { const { valor } = await leerJson('_ajustes.json'); return (valor && valor.firmasProg) || {}; };
A.guardarAjusteFirmas = async (s, programaId, rol, aj) => {
  if (!s.admin) throw error('Solo la administradora puede ajustar las firmas.', 403);
  const pid = String(programaId || '');
  if (!/^[a-z0-9-]{2,60}$/.test(pid)) throw error('Programa no válido.', 400);
  if (rol !== 'jefe' && rol !== 'decano') throw error('Firma no válida.', 400);
  const lim = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : 0));
  const limpio = aj ? { dx: Math.round(lim(aj.dx, -250, 250) * 100) / 100, dy: Math.round(lim(aj.dy, -80, 80) * 100) / 100, k: Math.round(lim(aj.k || 1, 0.4, 2.5) * 1000) / 1000 } : null;
  await asegurarCarpeta();
  await mutar('_ajustes.json', () => ({}), (o) => {
    o.firmasProg = o.firmasProg || {};
    if (limpio) { o.firmasProg[pid] = o.firmasProg[pid] || {}; o.firmasProg[pid][rol] = limpio; }
    else if (o.firmasProg[pid]) { delete o.firmasProg[pid][rol]; if (!Object.keys(o.firmasProg[pid]).length) delete o.firmasProg[pid]; }
  });
  return limpio;
};

/* Registro público del código del QR (verificación): el QR solo se muestra al Jefe cuando el Decano ya firmó (autora, 05/12/2026); aquí se registran los balances firmados por el Decano que quedaron sin código */
async function registrarCodigos(lista) {
  const cods = [];
  lista.forEach((x) => { try { const o = x.obj; if (!o || !o.firmas || !o.firmas.jefe) return; cods.push({ codigo: require('../balances/motor.js').codigoValidacion(o), key: x.key, nombre: x.nombre, cedula: String((o.estudiante || {}).documento || ''), programaId: o.programaId || x.programaId || '', jefe: { nombre: o.firmas.jefe.nombre || '', cargo: o.firmas.jefe.cargo || '', fecha: o.firmas.jefe.fecha || '' }, decano: o.firmas.decano ? { nombre: o.firmas.decano.nombre || '', cargo: o.firmas.decano.cargo || '', fecha: o.firmas.decano.fecha || '' } : null, huella: o.firmas.jefe.huella || '' }); } catch (_) { /* sin código */ } });
  if (!cods.length) return;
  await mutar('_validaciones.json', () => ({}), (reg) => { cods.forEach((n) => { const c = n.codigo; delete n.codigo; if (reg[c] && reg[c].key !== n.key) return; if (reg[c] && reg[c].decano && !n.decano) n.decano = reg[c].decano; reg[c] = n; }); }).catch(() => {});
}

A.guardarBalance = async (s, key, json, resumen) => {
  validarClave(key);
  const obj = JSON.parse(json); delete obj.firmasImg; delete obj.firmasDim;
  if (obj.obsReq && obj.firmas && obj.firmas.jefe && obj.info && obj.info.obsPend) throw error('Este balance tiene observaciones sin aprobar; apruébelas antes de firmar.', 409);
  const contenido = JSON.stringify(obj);
  if (contenido.length > 3.5 * 1024 * 1024) throw error('El balance es demasiado grande para guardarlo.', 413);
  const res = JSON.parse(resumen || '{}'); res.key = key; res.actualizado = ahora();
  await asegurarCarpeta();
  /* El índice se actualiza con control de versión; el balance se escribe dentro de la misma sección crítica. */
  await mutar('_indice.json', () => ({}), async (idx) => {
    const ant = idx[key];
    if (!puedeEditar(s, ant)) throw error(`Este balance lo generó otro usuario (${ant.por || ''}); no se puede modificar.`, 403);
    if (!ant && !s.admin && !s.concedido && !(s.programas && s.programas.length)) throw error('Para generar balances debe ser Jefe de Programa. Solicite acceso a la Oficina de Estadística desde el Portal.', 403);   /* entrar es libre; generar, solo Jefes de Programa (autora, 09/12/2026) */
    if (!ant && !s.admin && s.programas && s.programas.length && res.programaId && s.programas.indexOf(res.programaId) < 0) throw error('Su cuenta no lleva ese programa; no puede crear balances de él.', 403);
    if (ant && ant.dec && ant.fase !== 'firmado' && ant.fase !== 'cerrado_jefe') delete ant.dec;   /* la firma del Jefe ya no era vigente: el envío o la firma del Decano que quedaron en el índice no cuentan y no impiden volver a firmar (autora, 08/12/2026) */
    res.por = ant && ant.por ? ant.por : s.email;
    res.deAdmin = ant ? (ant.deAdmin || deAdmin(ant)) : !!s.admin;
    res.creado = (ant && (ant.creado || ant.actualizado)) || res.actualizado;
    if (ant && ant.ruta) res.ruta = ant.ruta;
    else if (ant) { const mv = await moverAEstudiante(key, Object.assign({}, ant, { programaId: ant.programaId || res.programaId, estudiante: ant.estudiante || res.estudiante })); res.ruta = mv || rutaEstudiante(key, res, res.creado); if (mv) ant.ruta = mv; }
    else res.ruta = rutaEstudiante(key, res, res.creado);
    const firmado = !!(obj.firmas && obj.firmas.jefe);
    if (firmado && s.admin && !enPruebas()) {   /* la administradora no firma documentos reales: solo en modo de pruebas (autora, 06/12/2026). Se permite guardar si la firma del Jefe ya estaba puesta (mismo instante). */
      let previa = null;
      if (ant) { const { valor: vp } = await leerJson(archivoBalanceDe(key, ant)); previa = vp && vp.firmas && vp.firmas.jefe; }
      if (!previa || previa.fecha !== obj.firmas.jefe.fecha) throw error('La administradora no puede firmar documentos reales. Para ensayar firmas use el modo de pruebas; la firma real la pone el Jefe de Programa desde su cuenta.', 403);
    }
    if (ant && ant.ced) res.ced = ant.ced;       /* cédula cargada y promedio emitido los maneja el servidor */
    if (ant && ant.prom) res.prom = ant.prom;
    if (ant && ant.dec && firmado) res.dec = ant.dec;   /* si se reabre el balance, se anula también el envío al Decano */
    if (ant && (ant.fase === 'firmado' || (ant.dec && ant.dec.estado === 'firmado'))) {   /* ya firmado por el Jefe (o el Decano): no se puede reabrir, editar ni volver a firmar */
      const { valor: vf } = await leerJson(archivoBalanceDe(key, ant));
      const hf = vf && vf.firmas && vf.firmas.jefe && vf.firmas.jefe.huella;
      if (!s.admin && ant.completo !== false && (!firmado || (hf && obj.firmas.jefe.huella !== hf && !soloNombres(vf, obj)))) throw error(ant.dec && ant.dec.estado === 'firmado' ? 'Este balance ya fue firmado por el Decano; no se puede reabrir ni volver a firmar.' : 'Este balance ya está firmado por el Jefe de Programa; no se puede reabrir ni volver a firmar.', 403);
    }
    if (!firmado && obj.firmas) obj.firmas.decano = null;
    if (firmado && ant && ant.dec && ant.dec.estado === 'firmado' && !obj.firmas.decano) {   /* el navegador pudo cargar el balance antes de la firma del Decano: se conserva */
      const { valor: vo } = await leerJson(archivoBalanceDe(key, ant));
      if (vo && vo.firmas && vo.firmas.decano && vo.firmas.jefe && vo.firmas.jefe.huella === obj.firmas.jefe.huella) obj.firmas.decano = vo.firmas.decano;
    }
    await escribirJson(archivoBalanceDe(key, res), obj);
    idx[key] = res;
  });
  return true;
};

/* Modo de pruebas (autora, 05/12/2026): copia balances REALES a la carpeta de pruebas para ensayar sobre casos reales. Solo administradoras y solo dentro del modo de pruebas.
   Los reales no se modifican; las copias quedan sin firmas y sin envío al Decano, y no se copian la cédula ni el promedio emitido. Se hace por lotes (los ya copiados se saltan). */
A.copiarRealesAPruebas = async (s, lote) => {
  if (!s.admin || !enPruebas()) throw error('Esta acción solo está disponible para administradoras en el modo de pruebas.', 403);
  const n = Math.max(1, Math.min(10, parseInt(lote, 10) || 8));
  const { valor: idxP } = await leerJson('_indice.json'); const yaP = idxP || {};
  const reales = await CTX.run({ prueba: false, correo: s.email }, async () => {
    const { valor } = await leerJson('_indice.json'); const idx = valor || {};
    const faltan = Object.keys(idx).filter((k) => CLAVE_BALANCE.test(k) && !yaP[k]);
    const lotes = [];
    for (const k of faltan.slice(0, n)) {
      let { valor: obj } = await leerJson(archivoBalanceDe(k, idx[k]));
      if (!obj && idx[k].ruta) obj = (await leerJson(nombreArchivo(k))).valor;
      if (obj) lotes.push({ key: k, obj, res: idx[k] }); else lotes.push({ key: k, obj: null });
    }
    return { lotes, quedan: Math.max(0, faltan.length - n) };
  });
  let copiados = 0, omitidos = 0;
  for (const it of reales.lotes) {
    if (!it.obj) { omitidos++; continue; }
    const obj = JSON.parse(JSON.stringify(it.obj)); delete obj.firmasImg; delete obj.firmasDim; obj.firmas = { jefe: null }; obj.obsReq = true; delete obj.obsAprob;   /* las copias de prueba siguen la regla nueva: hay que aprobar las observaciones */
    const r = it.res, res = { v: r.v, key: it.key, programaId: r.programaId, pensumId: r.pensumId || '', estudiante: r.estudiante, fase: 'borrador', firmadoJefe: '', completo: r.completo, pendientes: r.pendientes, nombresPend: r.nombresPend || 0, motivo: r.motivo || '' };
    try { await A.guardarBalance(s, it.key, JSON.stringify(obj), JSON.stringify(res)); copiados++; } catch (e) { console.error('copiarReales', it.key, e.message); omitidos++; }
  }
  return { copiados, omitidos, quedan: reales.quedan };
};

A.cargarBalance = async (s, key) => {
  validarClave(key);
  const { valor: idx } = await leerJson('_indice.json');
  if (!puedeVer(s, (idx || {})[key])) throw error('No se encontró el balance.', 404);
  let { valor } = await leerJson(archivoBalanceDe(key, idx[key]));
  if (!valor && idx[key].ruta) valor = (await leerJson(nombreArchivo(key))).valor;
  if (!valor) throw error('No se encontró el balance en OneDrive.', 404);
  return JSON.stringify(valor);
};

/* Periodo en que se creó el balance (el de su carpeta: periodo 1 ene–jul, 2 ago–dic; hora de Colombia), p. ej. «2026-2». */
const periodoDeBalance = (e) => {
  const m = /^(\d{4})\/(\d{4}-[12])\//.exec(String((e && e.ruta) || ''));
  if (m) return m[2];
  const d = new Date(new Date((e && (e.creado || e.actualizado)) || Date.now()).getTime() - 5 * 3600 * 1000);
  return d.getUTCFullYear() + '-' + (d.getUTCMonth() < 7 ? 1 : 2);
};
/* Sin periodo: los 300 más recientes de todos los periodos (como antes). Con un periodo («2026-2»): todos los de ese periodo (hasta 1000). */
A.listarBalances = async (s, periodo) => {
  const { valor } = await leerJson('_indice.json'); const idx = valor || {};
  /* Balances firmados por el Decano que no quedaron en el registro: se registran poco a poco (hasta 12 por consulta) para que su QR se pueda verificar */
  try {
    const regV = (await leerJson('_validaciones.json')).valor || {}, yaKeys = new Set(Object.keys(regV).map((c) => regV[c] && regV[c].key));
    const falta = Object.keys(idx).filter((k) => idx[k] && idx[k].firmadoJefe && idx[k].dec && idx[k].dec.estado === 'firmado' && !yaKeys.has(k)).slice(0, 12), lote = [];
    for (const k of falta) { const e = idx[k]; const { valor: o } = await leerJson(archivoBalanceDe(k, e)); if (o) lote.push({ key: k, obj: o, nombre: nombreEst(e), programaId: e.programaId }); }
    await registrarCodigos(lote);
  } catch (_) { /* la lista se entrega igual */ }
  const per = /^\d{4}-[12]$/.test(String(periodo || '')) ? String(periodo) : '';
  return Object.keys(idx).map((k) => idx[k]).filter((e) => (s.admin || e.por === s.email || delJefe(s, e)) && (!per || periodoDeBalance(e) === per))
    .sort((a, b) => String(b.actualizado).localeCompare(String(a.actualizado))).slice(0, per ? 1000 : 300)
    .map((e) => Object.assign({}, e, { periodo: periodoDeBalance(e) }));
};

A.eliminarBalance = async (s, key) => {
  validarClave(key);
  let previo = null;
  await mutar('_indice.json', () => ({}), async (idx) => {
    const ant = idx[key];
    if (ant && !puedeEditar(s, ant)) throw error('Este balance lo generó otro usuario; no se puede eliminar.', 403);
    if (ant && ant.ruta) await borrarArchivo(ant.ruta);    /* borra la carpeta del estudiante con todo lo que tiene */
    await borrarArchivo(nombreArchivo(key));
    await borrarArchivo(archivoCedula(key));
    previo = ant ? JSON.parse(JSON.stringify(ant)) : null;
    delete idx[key];
  });
  /* El balance eliminado deja de ser auténtico: su QR pasa a decir ANULADO (el código se conserva en el registro público) y se avisa por correo a quien lo generó. */
  let tuvoQr = false;
  await mutar('_validaciones.json', () => ({}), (reg) => { Object.keys(reg).forEach((c) => { if (reg[c] && reg[c].key === key) { reg[c].anulado = true; reg[c].anuladoEn = new Date().toISOString(); tuvoQr = true; } }); }).catch(() => {});
  if (previo && tuvoQr) {
    try {
      const para = [...new Set([previo.por].concat(destinatariosJefe(previo)).filter((c) => c && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c) && c.toLowerCase() !== String(s.email).toLowerCase()))];
      const dec = (await A.decanos(s).catch(() => ({})))[facultadDeProg(previo.programaId)] || {};   /* con copia al Decano de la facultad */
      const copia = [...new Set([dec.titular, dec.encargado].map((x) => x && String(x.correo || '').trim().toLowerCase()).filter((c) => c && correoValido(c)))].filter((c) => !para.includes(c));
      for (const c of para) await enviarCorreo(c, 'Balance anulado: debe generarse nuevamente', 'Balance anulado', [`El balance académico de <b>${String(nombreEst(previo)).replace(/[<>&]/g, '')}</b> fue <b style="color:#b3261e">anulado</b>, por lo tanto ya no tiene validez.`, 'Genérelo de nuevo en el Portal.'], null, null, null, copia);
    } catch (_) { /* el balance ya quedó anulado; el aviso no es crítico */ }
  }
  return true;
};

/* Quita las firmas de Jefe puestas con la cuenta de la administradora (por error): deja el balance sin firmar, como antes de firmarlo. Solo administradora, en modo real.
   Con `aplicar` falso solo cuenta y lista; con verdadero quita (autora, 06/12/2026). */
A.quitarFirmasAdmin = async (s, aplicar) => {
  if (!s.admin || enPruebas()) throw error('Esta acción solo la puede hacer una administradora, fuera del modo de pruebas.', 403);
  const mia = (f) => !!f && String(f.correo || '').toLowerCase() === String(s.email || '').toLowerCase();
  const { valor } = await leerJson('_indice.json'); const idx = valor || {};
  const cand = Object.keys(idx).filter((k) => CLAVE_BALANCE.test(k) && idx[k] && idx[k].fase === 'firmado');
  const mios = [], saltados = [];
  /* se leen en paralelo y en grupos: leerlos uno por uno tardaba más que el límite de la función */
  for (let i = 0; i < cand.length; i += 10) {
    await Promise.all(cand.slice(i, i + 10).map(async (k) => {
      const e = idx[k]; const { valor: obj } = await leerJson(archivoBalanceDe(k, e));
      if (!obj || !obj.firmas || !mia(obj.firmas.jefe)) return;
      const nombre = (e.estudiante && (e.estudiante.nombre || e.estudiante.apellidos && (e.estudiante.apellidos + ' ' + (e.estudiante.nombres || '')))) || k;
      if (e.dec && e.dec.estado === 'firmado') saltados.push(`${nombre} (ya lo firmó el Decano)`); else mios.push({ k, nombre: String(nombre).trim() });
    }));
  }
  if (!aplicar) return { aplicado: false, cantidad: mios.length, nombres: mios.slice(0, 60).map((m) => m.nombre), saltados };
  /* se quitan por tandas de 10 (el navegador repite hasta que no queden) */
  const tanda = mios.slice(0, 10); let quitados = 0;
  await mutar('_indice.json', () => ({}), async (ix) => {
    for (const { k } of tanda) {
      const e = ix[k]; if (!e || e.fase !== 'firmado') continue;
      const { valor: obj } = await leerJson(archivoBalanceDe(k, e));
      if (!obj || !obj.firmas || !mia(obj.firmas.jefe)) continue;
      obj.firmas.jefe = null; obj.firmas.decano = null;
      await escribirJson(archivoBalanceDe(k, e), obj);
      e.fase = 'borrador'; e.firmadoJefe = ''; delete e.dec; e.actualizado = ahora(); quitados++;
    }
  });
  return { aplicado: true, quitados, quedan: Math.max(0, mios.length - tanda.length), saltados };
};

/* ───── Firma del Decano por correo ───── */
/* Lista de estudiantes del correo al Decano: agrupada por programa, con los nombres en mayúscula inicial (autora, 04/12/2026). */
const listaPorPrograma = (grupos) => {
  const { titulo } = require('../balances/motor.js'), por = {};
  (grupos || []).forEach((g) => { (por[g.prog] = por[g.prog] || []).push(titulo(g.nombre)); });
  return Object.keys(por).sort((a, b) => a.localeCompare(b, 'es')).map((p) =>
    `<p style="margin:14px 0 4px;font-size:14.5px;color:#0b3d66;font-weight:600">${esc(p)} (${por[p].length})</p><ul style="font-size:14.5px;color:#334155;margin:0 0 6px;padding-left:22px">` +
    por[p].sort((a, b) => a.localeCompare(b, 'es')).map((n) => `<li style="margin:2px 0">${esc(n)}</li>`).join('') + '</ul>').join('');
};
/* Decano de cada facultad (autora, 06/12/2026): un Decano siempre está asociado a su correo y el balance no se puede enviar a otro. El Decano encargado (E) es otra persona, con su propio correo.
   Se guarda en _ajustes.json → decanos[facultad] = { titular: {grado, nombre, correo}, encargado: {...} }. Se registra solo la primera vez que se envía; después solo la administradora lo cambia. En pruebas se puede enviar a cualquiera. */
const facultadDeProg = (id) => { try { return require('../balances/programas.js').facultadDe(id) || ''; } catch (e) { return ''; } };
A.decanos = async (s) => { const { valor } = await leerJson('_ajustes.json'); return (valor && valor.decanos) || {}; };
A.guardarDecanoFac = async (s, facultad, rol, d) => {
  if (!s.admin) throw error('Solo la administradora puede cambiar los datos del Decano.', 403);
  const fac = String(facultad || '').trim().slice(0, 60), r = rol === 'encargado' ? 'encargado' : 'titular';
  const correo = String((d && d.correo) || '').trim().toLowerCase();
  if (!fac) throw error('Falta la facultad.', 400);
  if (!correoValido(correo)) throw error('Escriba un correo válido para el Decano.', 400);
  const dato = { grado: String((d && d.grado) || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 12), nombre: String((d && d.nombre) || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 80), correo };
  if (!dato.nombre) throw error('Escriba el nombre del Decano.', 400);
  await asegurarCarpeta();
  await mutar('_ajustes.json', () => ({}), (o) => { o.decanos = o.decanos || {}; o.decanos[fac] = o.decanos[fac] || {}; o.decanos[fac][r] = dato; });
  return dato;
};
A.enviarADecano = async (s, keys, correoDecano, nombreDecano, encargado, gradoDecano) => {
  correoDecano = String(correoDecano || '').trim().toLowerCase();
  if (!correoValido(correoDecano)) throw error('Escriba un correo válido para el Decano.', 400);
  if (enPruebas()) correoDecano = s.email;   /* en pruebas la administradora hace de Decano: ve el balance pendiente y lo firma con su cuenta */
  const nom = String(nombreDecano || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 80);
  const gradoD = String(gradoDecano || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 12), nombreSolo = gradoD && nom.indexOf(gradoD + ' ') === 0 ? nom.slice(gradoD.length + 1) : nom;
  keys = (keys || []).slice(0, 60); keys.forEach(validarClave);
  const enviados = [], omitidos = [], enviadosKeys = [], grupos = [], nuevos = {};
  const registro = enPruebas() ? {} : await A.decanos(s);
  await mutar('_indice.json', () => ({}), (idx) => {
    enviados.length = 0; omitidos.length = 0; enviadosKeys.length = 0; Object.keys(nuevos).forEach((k) => delete nuevos[k]); grupos.length = 0;   /* si hay que reintentar por una escritura simultánea, se vuelve a calcular */
    keys.forEach((k) => {
      const e = idx[k];
      if (!e || !puedeEditar(s, e)) return;
      const nombre = nombreEst(e);
      if (e.fase !== 'firmado') { omitidos.push(`${nombre} (aún no está firmado por el Jefe de Programa)`); return; }
      if (e.dec && e.dec.estado === 'firmado') { omitidos.push(`${nombre} (ya lo firmó el Decano)`); return; }
      let nomE = nom, encE = encargado === true;
      if (!enPruebas()) {
        const fac = facultadDeProg(e.programaId), reg = registro[fac] || {};
        if (reg.titular || reg.encargado) {   /* ya hay Decano registrado: solo se envía a su correo */
          const reg1 = reg.titular && reg.titular.correo === correoDecano ? reg.titular : (reg.encargado && reg.encargado.correo === correoDecano ? reg.encargado : null);
          if (!reg1 && s.admin) { nomE = nom; nuevos[fac] = nuevos[fac] || {}; nuevos[fac][encE ? 'encargado' : 'titular'] = { grado: gradoD, nombre: nombreSolo, correo: correoDecano, forzar: true }; }   /* la administradora puede registrar o cambiar al Decano o al encargado al enviar */
          else if (!reg1) { omitidos.push(`${nombre} (el correo ${correoDecano} no es el del Decano registrado de la Facultad de ${fac}; solo la administradora puede cambiarlo)`); return; }
          if (reg1) { encE = reg1 === reg.encargado; nomE = String(((reg1.grado ? reg1.grado + ' ' : '') + reg1.nombre)).replace(/\s+/g, ' ').trim().toUpperCase(); }
        } else if (fac) { nuevos[fac] = nuevos[fac] || {}; nuevos[fac][encE ? 'encargado' : 'titular'] = { grado: gradoD, nombre: nombreSolo, correo: correoDecano }; }
      }
      e.dec = { estado: 'pendiente', correo: correoDecano, nombre: nomE, enviado: ahora() };
      if (encE) e.dec.encargado = true;   /* Decano encargado (E): el cargo del balance sale con «(E)» */
      enviados.push(nombre); enviadosKeys.push(k); grupos.push({ prog: NOMBRES_PROGRAMA[e.programaId] || e.programaId || 'Sin programa', nombre });
    });
  });
  if (Object.keys(nuevos).length) await mutar('_ajustes.json', () => ({}), (o) => { o.decanos = o.decanos || {}; Object.keys(nuevos).forEach((f) => { o.decanos[f] = o.decanos[f] || {}; Object.keys(nuevos[f]).forEach((r) => { var n = nuevos[f][r]; if (n.forzar || !o.decanos[f][r]) { o.decanos[f][r] = { grado: n.grado, nombre: n.nombre, correo: n.correo }; } }); }); });   /* la primera vez se recuerdan los datos del Decano */
  let aviso = '';
  if (enviados.length) {
    const extra = listaPorPrograma(grupos);
    aviso = await enviarCorreo(correoDecano, `Balances académicos para su firma (${enviados.length})`, 'Balances académicos para su firma',
      [`Ha recibido ${enviados.length === 1 ? 'un balance académico' : enviados.length + ' balances académicos'} para su firma electrónica, ${enviados.length === 1 ? 'enviado' : 'enviados'} por el Jefe de Programa <b>${esc(await conGrado(s.email, s.nombre))}</b>.`,
       'Para revisarlos y firmarlos, pulse el botón <b>Firmar Balances Académicos</b>: ingresa con su cuenta institucional y llega directo a los balances.'], [], extra, { texto: 'Firmar Balances Académicos', url: PORTAL_URL + 'firmar-balances' + (enPruebas() ? '?prueba=1' : '') });
  }
  return { enviados: enviados.length, omitidos, avisoCorreo: aviso };
};

/* Marca o quita «(E)» (Decano encargado) en balances ya enviados al Decano y aún sin firmar, sin volver a enviar el correo. */
A.marcarEncargado = async (s, keys, encargado) => {
  keys = (keys || []).slice(0, 60); keys.forEach(validarClave);
  let marcados = 0; const omitidos = [];
  await mutar('_indice.json', () => ({}), async (idx) => {
    marcados = 0; omitidos.length = 0;
    for (const k of keys) {
      const e = idx[k];
      if (!e || !puedeEditar(s, e)) continue;
      const nombre = nombreEst(e);
      const firmado = !!(e.dec && e.dec.estado === 'firmado');
      if (!e.dec || (e.dec.estado !== 'pendiente' && !firmado)) { omitidos.push(`${nombre} (no se ha enviado al Decano)`); continue; }
      if (firmado) {   /* ya firmado por el Decano: solo la administradora corrige el cargo; la firma, la fecha y la huella no cambian */
        if (!s.admin) { omitidos.push(`${nombre} (ya lo firmó el Decano; solo la administradora puede cambiar su cargo)`); continue; }
        const { valor: obj } = await leerJson(archivoBalanceDe(k, e));
        if (!obj || !obj.firmas || !obj.firmas.decano) { omitidos.push(`${nombre} (no se encontró la firma del Decano)`); continue; }
        obj.firmas.decano.encargado = encargado === true;
        obj.firmas.decano.cargo = encargado === true ? 'Decano de Facultad (E)' : 'Decano de Facultad';
        if (Array.isArray(obj.bitacora)) obj.bitacora.push({ t: ahora(), quien: s.email, accion: encargado === true ? 'marcó al Decano como encargado (E)' : 'quitó la marca de Decano encargado (E)', detalle: '' });
        await escribirJson(archivoBalanceDe(k, e), obj);
      }
      if (encargado === true) e.dec.encargado = true; else delete e.dec.encargado;
      marcados++;
    }
  });
  return { marcados, omitidos };
};

/* Solo administradoras: cuántos balances tiene pendientes para firmar como Decano en cada modo (normal y pruebas), para abrir el modo correcto cuando el enlace del correo llega sin él. */
A.pistaDecano = async (s) => {
  if (!s.admin) return { real: 0, prueba: 0 };
  const contar = async (prueba) => CTX.run({ prueba, correo: s.email }, async () => {
    try { const { valor } = await leerJson('_indice.json'); return Object.keys(valor || {}).filter((k) => { const e = valor[k]; return e && e.dec && e.dec.estado === 'pendiente' && e.dec.correo === s.email; }).length; } catch (e) { return 0; }
  });
  return { real: await contar(false), prueba: await contar(true) };
};

A.pendientesDecano = async (s) => {
  const { valor } = await leerJson('_indice.json'); const idx = valor || {};
  return Object.keys(idx).map((k) => idx[k]).filter((e) => e.dec && e.dec.estado === 'pendiente' && e.dec.correo === s.email)
    .sort((a, b) => String(a.dec.enviado).localeCompare(String(b.dec.enviado)));
};

/** El Decano firma: queda su firma electrónica (nombre de su cuenta, fecha y hora) y se avisa por correo al Jefe de Programa. */
A.firmarDecano = async (s, keys, opts) => {
  if (s.admin && !enPruebas()) throw error('La administradora no puede firmar documentos reales como Decano. Para ensayar use el modo de pruebas.', 403);   /* autora, 06/12/2026 */
  keys = keys || [];
  const parcial = !!(opts && opts.parcial);   /* tramo intermedio de una tanda: firma pero no envía el correo; lo envía el último tramo (con todo lo firmado) */
  if (keys.length > 40) throw error('El Decano firma como máximo 40 balances por tanda. Elija 40 o menos y firme los demás en la siguiente tanda.', 400);
  keys.forEach(validarClave);
  if (!datosFirma((await leerJson(archivoFirma(s.email))).valor)) throw error('Cargue la imagen de su firma (botón «Mi firma») antes de firmar los balances.', 400);
  const firmados = [], porJefe = {}, nombresDec = new Set(), nuevosCodigos = [];
  await mutar('_indice.json', () => ({}), async (idx) => {
    nombresDec.clear(); firmados.length = 0; nuevosCodigos.length = 0; Object.keys(porJefe).forEach((j) => delete porJefe[j]);
    for (const k of keys) {
      const e = idx[k];
      if (!e || !e.dec || e.dec.estado !== 'pendiente' || e.dec.correo !== s.email) continue;
      const { valor: obj } = await leerJson(archivoBalanceDe(k, e));
      if (!obj || !obj.firmas || !obj.firmas.jefe) continue;
      const f = ahora();
      const nomDec = e.dec.nombre || await conGrado(s.email, s.nombre);
      const imgDec = datosFirma((await leerJson(archivoFirma(s.email))).valor, 'decano');   /* copia de su firma: el balance firmado no cambia si luego la actualiza o la quita */
      obj.firmas.decano = { nombre: nomDec, cargo: e.dec.encargado ? 'Decano de Facultad (E)' : 'Decano de Facultad', encargado: !!e.dec.encargado, correo: s.email, fecha: f, huella: obj.firmas.jefe.huella, img: imgDec };
      if (Array.isArray(obj.bitacora)) obj.bitacora.push({ t: f, quien: s.email, accion: 'firmó como Decano', detalle: '' });
      await escribirJson(archivoBalanceDe(k, e), obj);
      e.dec = { estado: 'firmado', correo: s.email, nombre: nomDec, enviado: e.dec.enviado, firmado: f };
      if (parcial) e.dec.avisoPend = true;
      e.actualizado = f;
      try { const cod = require('../balances/motor.js').codigoValidacion(obj); nuevosCodigos.push({ codigo: cod, key: k, nombre: nombreEst(e), cedula: String((obj.estudiante || {}).documento || ''), programaId: obj.programaId || e.programaId || '', jefe: { nombre: obj.firmas.jefe.nombre || '', cargo: obj.firmas.jefe.cargo || '', fecha: obj.firmas.jefe.fecha || '' }, decano: { nombre: nomDec, cargo: obj.firmas.decano.cargo, fecha: f }, huella: obj.firmas.jefe.huella || '' }); } catch (_) { /* sin código: el balance queda firmado igual */ }
      firmados.push(nombreEst(e));
      if (!parcial) { destinatariosJefe(e).forEach((j) => { (porJefe[j] = porJefe[j] || []).push(nombreEst(e)); }); nombresDec.add(nomDec); }
    }
    if (!parcial) {   /* también los firmados en tramos anteriores cuyo aviso quedó pendiente */
      for (const k of Object.keys(idx)) {
        const e = idx[k];
        if (!e || !e.dec || !e.dec.avisoPend || e.dec.correo !== s.email || e.dec.estado !== 'firmado') continue;
        delete e.dec.avisoPend;
        destinatariosJefe(e).forEach((j) => { (porJefe[j] = porJefe[j] || []).push(nombreEst(e)); }); nombresDec.add(e.dec.nombre || s.nombre);
      }
    }
  });
  if (nuevosCodigos.length) await mutar('_validaciones.json', () => ({}), (reg) => { nuevosCodigos.forEach((n) => { const c = n.codigo; delete n.codigo; if (reg[c] && reg[c].key !== n.key) return; reg[c] = n; }); }).catch(() => {});   /* registro público para verificar el QR */
  const avisos = [];
  for (const jefe of Object.keys(porJefe)) {
    const n = porJefe[jefe].length;
    const m = await enviarCorreo(jefe, `El Decano firmó ${n === 1 ? 'un balance académico' : n + ' balances académicos'}`, 'Balances firmados por el Decano',
      [`El Decano <b>${esc([...nombresDec][0] || await conGrado(s.email, s.nombre))}</b> firmó ${n === 1 ? 'el siguiente balance académico' : 'los siguientes balances académicos'}. Ya puede descargarlos con ambas firmas en el módulo <b>Generación de Balances Académicos</b>.`], porJefe[jefe], '', { texto: 'Abrir los balances firmados', url: PORTAL_URL + 'ver-balances' });
    if (m) avisos.push(`${jefe}: ${m}`);
  }
  return { firmados: firmados.length, avisoCorreo: avisos.join(' · ') };
};


/* ───── Firma (imagen) de cada persona: la carga y la ubica ella misma; sale en el PDF sobre su línea de firma ───── */
const archivoFirma = (email) => 'firma_' + crypto.createHash('sha256').update(String(email).toLowerCase()).digest('hex').slice(0, 24) + '.json';
const limpiarPos = (p) => {
  const n = (v, a, b, d) => { v = Number(v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  p = p && typeof p === 'object' ? p : {};
  return { dx: n(p.dx, -140, 140, 0), dy: n(p.dy, -90, 60, 0), k: n(p.k, 0.2, 3, 1) };
};
const limpiarGrado = (g) => String(g || '').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ.\/ ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 12);
/* Cada firma tiene su propia ubicación por rol: `pos` para la del Jefe y `posDec` para la del Decano, así mover una no mueve la otra aunque sea la misma persona (autora, 09/12/2026). Con rol 'decano' devuelve `pos` ya con la del Decano. */
const datosFirma = (v, rol) => (v && v.uri ? { uri: v.uri, w: v.w, h: v.h, pos: limpiarPos(rol === 'decano' ? v.posDec : v.pos), posDec: limpiarPos(v.posDec), grado: limpiarGrado(v.grado) } : null);
/** “CN NOMBRE APELLIDO”: el grado que la persona registró en «Mi firma» va siempre antes del nombre. */
const conGrado = async (email, nombre) => {
  const nom = String(nombre || '').replace(/\s+/g, ' ').trim().toUpperCase();
  const g = email ? limpiarGrado(((await leerJson(archivoFirma(email))).valor || {}).grado) : '';
  return (g && nom.indexOf(g + ' ') !== 0 ? g + ' ' : '') + nom;
};
A.miFirma = async (s) => datosFirma((await leerJson(archivoFirma(s.email))).valor);
A.guardarFirma = async (s, uri, w, h, pos, grado) => {
  uri = String(uri || '');
  if (!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(uri)) throw error('La firma debe ser una imagen PNG o JPG.', 400);
  if (uri.length > 1500 * 1024) throw error('La imagen de la firma es demasiado pesada. Use una más pequeña.', 413);
  w = Math.round(Number(w)); h = Math.round(Number(h));
  if (!(w > 0 && h > 0 && w <= 4000 && h <= 4000)) throw error('Dimensiones de la firma no válidas.', 400);
  grado = limpiarGrado(grado);
  /* el grado es opcional: si el nombre ya trae el grado desde el ingreso, puede quedar vacío (autora, 04/12/2026) */
  await asegurarCarpeta();
  const antes = (await leerJson(archivoFirma(s.email))).valor || {};
  const v = { email: s.email, uri, w, h, pos: limpiarPos(pos), posDec: antes.posDec, grado, actualizado: ahora() };
  if (pos && pos.rol === 'decano') { v.pos = antes.pos; v.posDec = limpiarPos(pos); }   // la ubicación se guardó desde la vista del Decano: solo cambia la del Decano
  await escribirJson(archivoFirma(s.email), v);
  return datosFirma(v);
};
A.borrarFirma = async (s) => { await borrarArchivo(archivoFirma(s.email)); return true; };
/** Firmas de quienes firmaron (o firmarán) un balance, para armar el PDF; solo quien puede ver ese balance. */
A.firmasDe = async (s, key) => {
  validarClave(key);
  const { valor: idx } = await leerJson('_indice.json'); const res = (idx || {})[key];
  if (!puedeVer(s, res)) throw error('No se encontró el balance.', 404);
  const { valor: obj } = await leerJson(archivoBalanceDe(key, res));
  const f = (obj && obj.firmas) || {};
  const jefe = (f.jefe && f.jefe.correo) || res.por, dec = (f.decano && f.decano.correo) || (res.dec && res.dec.correo);
  const out = { jefe: null, decano: null };
  if (jefe) out.jefe = datosFirma((await leerJson(archivoFirma(jefe))).valor);
  if (dec) out.decano = datosFirma((await leerJson(archivoFirma(dec))).valor, 'decano');
  return out;
};


/* ───── Cédula del estudiante y promedio (certificado de promedio académico, módulo Promedios) ───── */
A.guardarCedula = async (s, key, json) => {
  validarClave(key);
  const o = JSON.parse(json || '{}');
  const imgs = (Array.isArray(o.imagenes) ? o.imagenes : []).slice(0, 4).filter((x) => /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(String(x)));
  const v = { texto: String(o.texto || '').slice(0, 6000), escaneado: !!o.escaneado, imagenes: imgs, por: s.email, fecha: ahora() };
  if (o.tipo === 'pasaporte') { v.tipo = 'pasaporte'; if (/^[A-Za-z0-9]{5,12}$/.test(String(o.numero || ''))) v.numero = String(o.numero).toUpperCase(); }   // pasaporte de extranjero (autora, 06/12/2026)
  else if (/^\d{6,11}$/.test(String(o.numero || ''))) v.numero = String(o.numero);   // número escrito por el Jefe cuando la lectura automática falló
  if (o.apellidos && o.nombres) { v.apellidos = String(o.apellidos).slice(0, 80); v.nombres = String(o.nombres).slice(0, 80); }   // nombre leído y verificado en la cédula
  if (!v.texto.trim() && !imgs.length) throw error('No se pudo leer la cédula.', 400);
  if (JSON.stringify(v).length > 3.6 * 1024 * 1024) throw error('Los archivos de la cédula pesan demasiado.', 413);
  await mutar('_indice.json', () => ({}), async (idx) => {
    const e = idx[key];
    if (!e || !puedeEditar(s, e)) throw error('No se encontró el balance.', 404);
    if (!e.ruta) await moverAEstudiante(key, e);
    await escribirJson(archivoCedulaDe(key, e), v);
    e.ced = { fecha: v.fecha, n: imgs.length };
  });
  return true;
};
A.cedulaDe = async (s, key) => {
  validarClave(key);
  const { valor: idx } = await leerJson('_indice.json');
  if (!puedeEditar(s, (idx || {})[key]) || !(idx[key] || {}).ced) throw error('Este balance no tiene cédula cargada.', 404);
  let { valor } = await leerJson(archivoCedulaDe(key, idx[key]));
  if (!valor && idx[key].ruta) valor = (await leerJson(archivoCedula(key))).valor;
  if (!valor) throw error('No se encontró la cédula.', 404);
  return JSON.stringify(valor);
};
A.quitarCedula = async (s, key) => {
  validarClave(key);
  await mutar('_indice.json', () => ({}), async (idx) => {
    const e = idx[key];
    if (!e || !puedeEditar(s, e)) throw error('No se encontró el balance.', 404);
    if (e.prom) throw error('Ya se generó el promedio de este estudiante.', 409);
    await borrarArchivo(archivoCedulaDe(key, e)); await borrarArchivo(archivoCedula(key)); delete e.ced;
  });
  return true;
};
/* Balance en PDF guardado al generar el promedio (Promedios Académicos/_Sistema/Originales/<código>/balance.pdf, OneDrive de programacion.ditic@): la descarga lo entrega tal como se firmó y no lo vuelve a generar (autora, 05/12/2026) */
A.balancePdfGuardado = async (s, key) => {
  validarClave(key);
  const { valor: idx } = await leerJson('_indice.json'); const e = (idx || {})[key];
  if (!puedeVer(s, e)) throw error('No se encontró el balance.', 404);
  const cod = e.prom && e.prom.codigo; if (!/^PA-\d{4}-\d{6}$/.test(String(cod || ''))) return null;
  const ruta = '/users/' + encodeURIComponent('programacion.ditic@enap.edu.co') + '/drive/root:/' + ['Promedios Académicos', '_Sistema', 'Originales', cod, 'balance.pdf'].map(encodeURIComponent).join('/') + ':/content';
  const r = await g(ruta);
  if (r.status === 404) return null;
  if (!r.ok) throw error('No se pudo leer el PDF guardado (' + r.status + ').', 502);
  const b = Buffer.from(await r.arrayBuffer());
  return b.length > 3.3 * 1024 * 1024 || b.slice(0, 4).toString() !== '%PDF' ? null : b.toString('base64');
};
A.marcarPromedio = async (s, key, codigo) => {
  validarClave(key);
  if (!/^PA-\d{4}-\d{6}$/.test(String(codigo || ''))) throw error('Código no válido.', 400);
  await mutar('_indice.json', () => ({}), (idx) => {
    const e = idx[key];
    if (!e || !puedeEditar(s, e)) throw error('No se encontró el balance.', 404);
    e.prom = { codigo: String(codigo), fecha: ahora() };
  });
  return true;
};

/* ───── Electivas recordadas por programa (_electivas.json: { programaId: { CÓDIGO: {cod, nombre, cred} } }) ───── */
A.listarElectivas = async () => { const { valor } = await leerJson('_electivas.json'); return valor || {}; };
A.recordarElectivas = async (s, json) => {
  let lista; try { lista = JSON.parse(json); } catch (e) { return false; }
  if (!Array.isArray(lista) || !lista.length) return true;
  const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  await asegurarCarpeta();
  await mutar('_electivas.json', () => ({}), (o) => {
    lista.slice(0, 60).forEach((x) => {
      const prog = txt(x && x.programaId, 80), cod = txt(x && x.cod, 20).toUpperCase(), nombre = txt(x && x.nombre, 140), cred = Math.max(0, Math.min(20, Number(x && x.cred) || 0));
      if (!prog || !cod || !nombre) return;
      o[prog] = o[prog] || {};
      if (!o[prog][cod] && Object.keys(o[prog]).length >= 300) return;
      o[prog][cod] = { cod, nombre, cred };
    });
  });
  return true;
};

/* ───── Equivalencias recordadas por programa (_equivalencias.json: { programaId: { CÓDIGO_VIGENTE: {cod, nombre} } }) ───── */
A.listarEquivalencias = async () => { const { valor } = await leerJson('_equivalencias.json'); return valor || {}; };
A.recordarEquivalencias = async (s, json) => {
  let lista; try { lista = JSON.parse(json); } catch (e) { return false; }
  if (!Array.isArray(lista) || !lista.length) return true;
  const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  await asegurarCarpeta();
  await mutar('_equivalencias.json', () => ({}), (o) => {
    lista.slice(0, 60).forEach((x) => {
      const prog = txt(x && x.programaId, 80), vig = txt(x && x.codVig, 20).toUpperCase().replace(/\s+/g, ''), cod = txt(x && x.cod, 20).toUpperCase().replace(/\s+/g, ''), nombre = txt(x && x.nombre, 140);
      if (!prog || !vig || !cod || vig === cod) return;
      o[prog] = o[prog] || {};
      if (!o[prog][vig] && Object.keys(o[prog]).length >= 400) return;
      o[prog][vig] = { cod, nombre };
    });
  });
  return true;
};

/* ───── Nombres completados a mano (_nombres.json: { CÓDIGO: nombre }) ───── */
A.listarNombres = async () => { const { valor } = await leerJson('_nombres.json'); return valor || {}; };
A.recordarNombres = async (s, json) => {
  let lista; try { lista = JSON.parse(json); } catch (e) { return false; }
  if (!Array.isArray(lista) || !lista.length) return true;
  const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  await asegurarCarpeta();
  await mutar('_nombres.json', () => ({}), (o) => {
    lista.slice(0, 60).forEach((x) => {
      const cod = txt(x && x.cod, 20).toUpperCase().replace(/\s+/g, ''), nombre = txt(x && x.nombre, 140);
      if (!cod || !nombre || /\.\.\.|…/.test(nombre)) return;   // un nombre cortado no sirve de nada
      if (!o[cod] && Object.keys(o).length >= 2000) return;
      o[cod] = nombre;
    });
  });
  return true;
};

/* ───── Reformas de pénsum ───── */
A.listarPensums = async () => {
  const { valor } = await leerJson('_pensums.json'); const o = Object.assign({}, valor || {});
  /* En el modo de pruebas los balances reales copiados siguen usando las reformas reales: se leen también de la carpeta real (solo lectura) y las de pruebas tienen prioridad (autora, 06/12/2026) */
  if (enPruebas()) {
    try { const real = await CTX.run({ prueba: false }, async () => (await leerJson('_pensums.json')).valor || {}); Object.keys(real).forEach((k) => { if (!o[k]) o[k] = real[k]; }); } catch (e) { /* si no se puede leer la real, quedan solo las de pruebas */ }
  }
  return Object.keys(o).map((k) => o[k]);
};
function limpiarPensum(p) {
  const txt = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 200);
  const num = (v) => { const n = Number(v); return isFinite(n) && n >= 0 ? n : 0; };
  if (!/^[a-z0-9-]{3,80}$/.test(String(p.id))) throw error('Identificador de pénsum no válido.', 400);
  if (!txt(p.programaId, 60) || !txt(p.nombre, 80)) throw error('Faltan el programa o el nombre del plan de estudios.', 400);
  if (!Array.isArray(p.items) || !p.items.length || p.items.length > 250) throw error('El pénsum debe tener entre 1 y 250 filas.', 400);
  return {
    id: String(p.id), programaId: txt(p.programaId, 60), nombre: txt(p.nombre, 80),
    items: p.items.map((it) => {
      const k = it.kind === 'bloque' ? 'bloque' : (it.kind === 'slot' ? 'slot' : 'mat');
      const o = { kind: k, id: txt(it.id, 60), area: txt(it.area, 120) };
      if (k === 'bloque') { o.label = txt(it.label, 160); o.req = num(it.req); o.cred = num(it.cred); o.n = num(it.n); }
      else { o.cod = k === 'mat' ? txt(it.cod, 30) : ''; o.nombre = txt(it.nombre, 200); o.cred = num(it.cred); }
      return o;
    })
  };
}
A.guardarPensum = async (s, json) => {
  const p = limpiarPensum(JSON.parse(json));
  await asegurarCarpeta();
  await mutar('_pensums.json', () => ({}), (o) => {
    p.actualizado = ahora(); p.por = s.email || s.nombre || '';
    p.creado = o[p.id] && o[p.id].creado ? o[p.id].creado : p.actualizado;
    o[p.id] = p;
  });
  return p;
};
A.eliminarPensum = async (s, id) => { await mutar('_pensums.json', () => ({}), (o) => { delete o[String(id)]; }); return true; };

/** Pasa a la estructura año/periodo/programa/estudiante los balances que aún están sueltos. Solo la administradora; de a 12 por llamada. */
A.reorganizar = async (s) => {
  if (!s.admin) throw error('Solo la administradora puede reorganizar la carpeta.', 403);
  let movidos = 0, pendientes = 0;
  await mutar('_indice.json', () => ({}), async (idx) => {
    movidos = 0; pendientes = 0;
    for (const k of Object.keys(idx)) {
      const e = idx[k]; if (!e || e.ruta) continue;
      if (movidos >= 12) { pendientes++; continue; }
      try { const r = await moverAEstudiante(k, Object.assign(e, { creado: e.creado || e.actualizado })); if (r) movidos++; } catch (err) { console.error('reorganizar', k, err.message); }
    }
  });
  return { movidos, pendientes };
};
/* Acciones que no exigen acceso al módulo: solo cuenta @enap.edu.co válida (la pantalla muestra "Sin acceso"). */
const LIBRES = new Set(['infoSesion', 'pendientesDecano', 'firmarDecano', 'cargarBalance', 'miFirma', 'guardarFirma', 'borrarFirma', 'firmasDe', 'ajusteFirmas']);

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {   /* verificación pública del QR del balance: solo datos mínimos, cédula parcial */
    try {
      const codigo = String((req.query || {}).verificar || '').trim().toUpperCase().slice(0, 30);
      if (!/^BA-\d{4}-[0-9A-F]{6}$/.test(codigo)) { res.status(400).json({ valido: false, error: 'Código con formato inválido.' }); return; }
      const r = await CTX.run({ prueba: false, correo: '' }, async () => { await prepararCarpeta(); return ((await leerJson('_validaciones.json')).valor || {})[codigo]; });
      if (!r) { res.status(404).json({ valido: false }); return; }
      if (r.anulado) { res.status(200).json({ valido: false, anulado: true, codigo }); return; }   /* balance eliminado desde el Portal: el QR dice ANULADO */
      const c = String(r.cedula || ''), parcial = '*'.repeat(Math.max(0, c.length - 4)) + c.slice(-4);
      res.status(200).json({ valido: true, codigo, nombre: r.nombre, cedula: parcial, programa: ((require('../balances/programas.js').porId(r.programaId)) || {}).nombre || '', jefe: r.jefe, decano: r.decano });
    } catch (e) { res.status(500).json({ valido: false, error: 'No se pudo consultar en este momento.' }); }
    return;
  }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Método no permitido: use GET o POST.' }); return; }
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  try {
    const f = A[b.accion];
    if (typeof f !== 'function' || !Object.prototype.hasOwnProperty.call(A, b.accion)) throw error('Acción no válida.', 400);
    const s = LIBRES.has(b.accion) ? await sesionDe(b.accessToken) : await exigir(b.accessToken);
    const args = Array.isArray(b.args) ? b.args : [];
    const prueba = b.prueba === true && !!s.admin;   /* solo una administradora puede entrar al modo de pruebas */
    const out = await CTX.run({ prueba, correo: s.email }, async () => { await prepararCarpeta(); return f(s, ...args); });
    res.status(200).json({ ok: true, datos: out === undefined ? null : out });
  } catch (e) {
    res.status(e && e.status ? e.status : 500).json({ error: e instanceof Error ? e.message : String(e) });
  }
};
module.exports._test = { jefesPorPrograma, cuentasEfectivas, cuentasEfectivasBase, setCuentasCfg: (c) => { CUENTAS_CFG = c; }, listaPorPrograma, limpiarPensum, puedeVer, puedeEditar, A, CTX, rutaDe, soloNombres, PROGRAMAS_DE_CUENTA, PROGRAMAS_FACULTAD, programasDeFacultad, delPrograma, delJefe, deAdmin, destinatariosJefe, ADMINS, periodoDeBalance };

/* Correos de los Decanos registrados (titular y encargado) de la facultad de un programa: lo usa Promedios para copiar el aviso de anulación. */
module.exports.decanosDe = async (programaId) => {
  try {
    return await CTX.run({ prueba: false, correo: '' }, async () => {
      await prepararCarpeta();
      const d = (await A.decanos({}))[facultadDeProg(programaId)] || {};
      return [...new Set([d.titular, d.encargado].map((x) => x && String(x.correo || '').trim().toLowerCase()).filter((c) => c && correoValido(c)))];
    });
  } catch (e) { return []; }
};
