/*
 * Mantenimiento diario del almacenamiento de SharePoint (se ejecuta desde el cron diario de api/snies.js,
 * porque el plan gratuito de Vercel solo permite 2 crons).
 *
 * Qué hace: cada vez que un .json se reescribe, SharePoint conserva una versión anterior y esas versiones
 * consumen cuota. Aquí se recorren las carpetas de datos del Portal y, en cada archivo, se borran las
 * versiones más antiguas dejando solo las últimas VERSIONES_A_CONSERVAR.
 *
 * Qué NO hace (no se puede con credenciales de aplicación de Graph): vaciar la papelera de reciclaje.
 * Eso se programa aparte: ver docs/mantenimiento-cuota.md.
 * Autora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística.
 */
const roles = require('./roles.js');
const GRAPH = 'https://graph.microsoft.com/v1.0';
const CARPETAS = ['PortalAccesos', 'Accesos', 'Antiguedades', 'Egresados', 'Bajas', 'SNIES', 'Promedios',
  (process.env.BALANCES_CARPETA || process.env.ONEDRIVE_CARPETA || 'Balances Académicos ENAP').replace(/^\/+|\/+$/g, '')];
const VERSIONES_A_CONSERVAR = 5;
const MAX_BORRADOS = 200;      /* por ejecución: lo que falte se hace al día siguiente */
const PRESUPUESTO_MS = 35000;

async function ejecutar() {
  const t0 = Date.now(), res = { carpetas: 0, archivos: 0, versionesBorradas: 0, errores: [] };
  const token = await roles.getAppAccessToken(), sid = await roles.resolveSiteId(token);
  const H = { Authorization: `Bearer ${token}` };
  const enc = (c) => c.split('/').map(encodeURIComponent).join('/');
  for (const carpeta of CARPETAS) {
    if (Date.now() - t0 > PRESUPUESTO_MS || res.versionesBorradas >= MAX_BORRADOS) break;
    try {
      const r = await fetch(`${GRAPH}/sites/${sid}/drive/root:/${enc(carpeta)}:/children?$select=id,name,file&$top=200`, { headers: H });
      if (r.status === 404) continue;
      if (!r.ok) { res.errores.push(`${carpeta}: ${r.status}`); continue; }
      res.carpetas++;
      for (const it of (await r.json()).value || []) {
        if (!it.file || !/\.(json|xlsx)$/i.test(it.name)) continue;
        if (Date.now() - t0 > PRESUPUESTO_MS || res.versionesBorradas >= MAX_BORRADOS) break;
        const v = await fetch(`${GRAPH}/sites/${sid}/drive/items/${it.id}/versions`, { headers: H });
        if (!v.ok) continue;
        res.archivos++;
        const viejas = ((await v.json()).value || []).slice(VERSIONES_A_CONSERVAR);   /* la primera es la actual; vienen de la más nueva a la más antigua */
        for (const x of viejas) {
          if (Date.now() - t0 > PRESUPUESTO_MS || res.versionesBorradas >= MAX_BORRADOS) break;
          const d = await fetch(`${GRAPH}/sites/${sid}/drive/items/${it.id}/versions/${encodeURIComponent(x.id)}`, { method: 'DELETE', headers: H });
          if (d.ok || d.status === 204) res.versionesBorradas++;
          else if (d.status === 507) { res.errores.push('507 al borrar versiones'); break; }
        }
      }
    } catch (e) { res.errores.push(`${carpeta}: ${e && e.message}`); }
  }
  res.ms = Date.now() - t0;
  return res;
}

module.exports = { ejecutar, VERSIONES_A_CONSERVAR };
