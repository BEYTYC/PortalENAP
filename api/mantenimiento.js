/**
 * Mantenimiento de almacenamiento de SharePoint (Oficina de Estadística).
 *
 * Qué hace (una vez por semana, los domingos, desde el cron diario de /api/snies; también a pedido del administrador):
 *   1. Versiones: en las carpetas de datos (PortalAccesos, Accesos, …) deja solo las últimas VERSIONES_A_CONSERVAR
 *      versiones de cada .json. Cada guardado de una bitácora crea una versión y las versiones ocupan cuota.
 *   2. Papelera de reciclaje del sitio: borra definitivamente lo que lleve más de DIAS_PAPELERA días eliminado
 *      (API de Microsoft Graph «recycleBin»). Si la aplicación no tiene ese permiso, lo informa y sigue; ver docs/modulos/mantenimiento-almacenamiento.md.
 *
 * Nada de esto toca el contenido actual de los archivos. Cada paso va en su propio try/catch: si uno falla, los demás siguen.
 *
 * Uso manual (administrador): POST { accessToken, accion: 'ejecutar', diasPapelera?: n }  (diasPapelera 0 = vaciar todo ya).
 * Uso por cron: GET ?cron=semanal con el CRON_SECRET de Vercel.
 */
const roles = require('./roles.js');

const GRAPH = 'https://graph.microsoft.com/v1.0', GRAPH_BETA = 'https://graph.microsoft.com/beta';
const ADMINS = ['sea@enap.edu.co', 'jestadisticaplen@enap.edu.co', 'jcley@enap.edu.co', 'coordcc@enap.edu.co'];
const CARPETAS = (process.env.MANTENIMIENTO_CARPETAS || 'PortalAccesos,Accesos').split(',').map((s) => s.trim()).filter(Boolean);
const VERSIONES_A_CONSERVAR = 5;
const DIAS_PAPELERA = 7;

const error = (m, s) => { const e = new Error(m); e.status = s || 500; return e; };

async function g(token, url, opt) {
  const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: `Bearer ${token}` }, (opt && opt.headers) || {}) }));
  return r;
}

/* 1. Versiones antiguas de los .json de las carpetas de datos (también subcarpetas de un nivel) */
async function limpiarVersiones(token, sid) {
  const res = { archivos: 0, versionesBorradas: 0, errores: [] };
  async function hijos(ruta) {
    const r = await g(token, `${GRAPH}/sites/${sid}/drive/root:/${encodeURI(ruta)}:/children?$top=200&$select=id,name,folder,file`);
    if (!r.ok) { if (r.status !== 404) res.errores.push(`${ruta}: ${r.status}`); return []; }
    return (await r.json()).value || [];
  }
  async function procesar(it) {
    res.archivos++;
    const r = await g(token, `${GRAPH}/sites/${sid}/drive/items/${it.id}/versions`);
    if (!r.ok) { res.errores.push(`${it.name} versiones: ${r.status}`); return; }
    const vs = ((await r.json()).value || []);          // la primera es la vigente
    for (const v of vs.slice(VERSIONES_A_CONSERVAR)) {
      const d = await g(token, `${GRAPH}/sites/${sid}/drive/items/${it.id}/versions/${v.id}`, { method: 'DELETE' });
      if (d.ok || d.status === 204) res.versionesBorradas++; else res.errores.push(`${it.name} v${v.id}: ${d.status}`);
    }
  }
  for (const c of CARPETAS) {
    for (const it of await hijos(c)) {
      if (it.file && /\.json$/i.test(it.name)) await procesar(it);
      else if (it.folder) for (const h of await hijos(`${c}/${it.name}`)) if (h.file && /\.json$/i.test(h.name)) await procesar(h);
    }
  }
  return res;
}

/* 2. Papelera de reciclaje del sitio (Graph beta). Borra definitivamente lo eliminado hace más de `dias` días. */
async function vaciarPapelera(token, sid, dias) {
  const res = { revisados: 0, borrados: 0, error: null };
  const limite = Date.now() - dias * 86400000;
  let url = `${GRAPH_BETA}/sites/${sid}/recycleBin/items?$top=200`;
  const ids = [];
  for (let pag = 0; url && pag < 25; pag++) {
    const r = await g(token, url);
    if (!r.ok) { res.error = `No se pudo leer la papelera (${r.status}). Falta el permiso de la aplicación o el servicio no está disponible; use el vaciado manual o el flujo de Power Automate de la guía.`; return res; }
    const j = await r.json();
    for (const it of (j.value || [])) { res.revisados++; if (Date.parse(it.deletedDateTime || 0) <= limite) ids.push(it.id); }
    url = j['@odata.nextLink'] || null;
  }
  for (let i = 0; i < ids.length; i += 100) {
    const lote = ids.slice(i, i + 100);
    const d = await g(token, `${GRAPH_BETA}/sites/${sid}/recycleBin/items/delete`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: lote }) });
    if (d.ok || d.status === 204) res.borrados += lote.length;
    else { res.error = `No se pudo vaciar la papelera (${d.status}). ${(await d.text()).slice(0, 160)}`; break; }
  }
  return res;
}

async function correr(opciones) {
  const dias = opciones && Number.isFinite(opciones.diasPapelera) ? Math.max(0, opciones.diasPapelera) : DIAS_PAPELERA;
  const token = await roles.getAppAccessToken(), sid = await roles.resolveSiteId(token);
  const salida = { fecha: new Date().toISOString(), diasPapelera: dias };
  try { salida.versiones = await limpiarVersiones(token, sid); } catch (e) { salida.versiones = { error: e.message }; }
  try { salida.papelera = await vaciarPapelera(token, sid, dias); } catch (e) { salida.papelera = { error: e.message }; }
  console.log('[mantenimiento]', JSON.stringify(salida));
  return salida;
}

/** Para el cron diario: solo ejecuta los domingos y nunca hace fallar al cron que lo llama. */
async function siToca() {
  if (new Date().getUTCDay() !== 0) return { omitido: 'solo los domingos' };
  try { return await correr(); } catch (e) { return { error: e.message }; }
}

async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      if ((req.query || {}).cron !== 'semanal') { res.status(405).json({ error: 'Use POST.' }); return; }
      const secreto = process.env.CRON_SECRET;
      if (secreto && req.headers.authorization !== `Bearer ${secreto}`) throw error('No autorizado.', 401);
      res.status(200).json(await correr()); return;
    }
    if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST.' }); return; }
    const b = typeof req.body === 'object' && req.body ? req.body : {};
    if (!b.accessToken || b.accion !== 'ejecutar') throw error('Faltan "accessToken" o "accion".', 400);
    const me = await fetch(`${GRAPH}/me`, { headers: { Authorization: `Bearer ${b.accessToken}` } });
    if (!me.ok) throw error('La sesión de Microsoft no es válida o expiró.', 401);
    const p = await me.json(), correo = String(p.mail || p.userPrincipalName || '').trim().toLowerCase();
    if (!ADMINS.includes(correo)) throw error('Solo los administradores pueden ejecutar el mantenimiento.', 403);
    res.status(200).json(await correr({ diasPapelera: b.diasPapelera == null ? undefined : Number(b.diasPapelera) }));
  } catch (e) {
    res.status(e.status || 500).json({ error: e instanceof Error ? e.message : String(e) });
  }
}

module.exports = handler;
module.exports.correr = correr;
module.exports.siToca = siToca;
