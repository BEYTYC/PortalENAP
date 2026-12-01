/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/**
 * api/ingresos-portal.js
 *
 * Bitácora de ingresos al Portal ENAP: quién entró o intentó entrar y a qué hora.
 *
 *   accion "registrar"  Cualquier cuenta con sesión de Microsoft válida. El Portal
 *                       la llama al iniciar sesión (o al restaurarla). La identidad
 *                       sale del token, nunca de lo que diga el navegador; el
 *                       resultado se calcula aquí (Ingresó / Bloqueada / Cuenta no
 *                       institucional).
 *   accion "listar"     Solo los administradores fijos (ADMINS). Devuelve los eventos.
 *
 *   accion "latido"    Cualquier cuenta con sesión válida. El Portal la llama cada ~2 minutos
 *                       mientras la pestaña está visible: suma tiempo activo a la sesión
 *                       (y al módulo abierto en ese momento). Se guarda en sesiones.json.
 *   accion "modulo"     Cualquier cuenta con sesión válida. Anota a qué módulo entró o
 *                       intentó entrar (Abrió / Sin permiso / No disponible): modulos.json.
 *
 * Se guarda en SharePoint (carpeta PortalAccesos/ingresos.json), nunca en el repo.
 * Un mismo resultado de la misma cuenta se registra una sola vez cada 10 minutos
 * para que recargar la página no llene la bitácora. Se conservan los últimos 2000 (cuota de SharePoint: ver docs/mantenimiento-cuota.md).
 */

const roles = require('./roles.js');
const { errorEscritura, intentar } = require('./_cuota.js');

const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';
const DOMINIO = '@enap.edu.co';
const ADMINS = ['sea@enap.edu.co', 'jestadisticaplen@enap.edu.co'];
const RUTA = 'PortalAccesos/ingresos.json';
const RUTA_SESIONES = 'PortalAccesos/sesiones.json';
const RUTA_MODULOS = 'PortalAccesos/modulos.json';
const MAX_SESIONES = 1000;
const MAX_MODULOS = 2000;
const MAX_SALTO_S = 720;      // un latido (cada ~10 min) suma como máximo 12 min (si la pestaña estuvo oculta no cuenta)
const RESULTADOS_MODULO = ['Abrió', 'Sin permiso', 'No disponible', 'Solicitó acceso'];
const MAX_EVENTOS = 2000;
const VENTANA_MS = 10 * 60 * 1000;

function error(mensaje, status) {
  const e = new Error(mensaje);
  e.status = status || 500;
  return e;
}

async function identificar(accessToken) {
  const resp = await fetch(`${GRAPH_BASE}/me`, { headers: { Authorization: `Bearer ${accessToken}` } });
  if (!resp.ok) throw error('La sesión de Microsoft no es válida o expiró.', 401);
  const p = await resp.json();
  const correo = String(p.mail || p.userPrincipalName || '').trim().toLowerCase();
  if (!correo) throw error('La cuenta no tiene un correo asociado.', 403);
  return { correo, nombre: p.displayName || correo };
}

async function leer(token, siteId) {
  const r = await fetch(`${GRAPH_BASE}/sites/${siteId}/drive/root:/${RUTA}:/content`, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 404) return [];
  if (!r.ok) throw error(`No se pudo leer la bitácora (${r.status}).`, 502);
  const j = await r.json();
  return Array.isArray(j.eventos) ? j.eventos : [];
}

async function escribir(token, siteId, eventos) {
  const r = await fetch(`${GRAPH_BASE}/sites/${siteId}/drive/root:/${RUTA}:/content`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ eventos }),
  });
  if (!r.ok) throw errorEscritura('la bitácora', r.status);
}

async function leerJson(token, siteId, ruta, campo) {
  const r = await fetch(`${GRAPH_BASE}/sites/${siteId}/drive/root:/${ruta}:/content`, { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 404) return [];
  if (!r.ok) throw error(`No se pudo leer ${ruta} (${r.status}).`, 502);
  const j = await r.json();
  return Array.isArray(j[campo]) ? j[campo] : [];
}

async function escribirJson(token, siteId, ruta, campo, lista) {
  const r = await fetch(`${GRAPH_BASE}/sites/${siteId}/drive/root:/${ruta}:/content`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ [campo]: lista }),
  });
  if (!r.ok) throw errorEscritura(ruta, r.status);
}

const limpio = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);

/* Aviso por correo a la Oficina de Estadística cuando alguien solicita acceso a un módulo. Si falla el envío, la solicitud queda registrada igual. */
const AVISAR_A = 'jestadisticaplen@enap.edu.co';
const PORTAL_URL = process.env.PORTAL_URL || 'https://enap.vercel.app/';
const escH = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function avisarSolicitud(token, yo, modulo) {
  try {
    const html = `<div style="font-family:Aptos,'Segoe UI',Arial,sans-serif;max-width:640px;color:#071C3C">
<div style="font-size:12px;letter-spacing:.16em;color:#A8861D;font-weight:600">OFICINA DE ESTADÍSTICA · ENAP</div>
<h2 style="margin:6px 0 10px;font-size:20px">Solicitud de acceso a un módulo</h2>
<p style="font-size:14px;color:#334155"><b>${escH(yo.nombre || yo.correo)}</b> (${escH(yo.correo)}) solicita acceso al módulo <b>${escH(modulo)}</b>.</p>
<p style="font-size:14px;color:#334155">Para autorizarla, entre al Portal → Administración de usuarios → «Solicitudes de acceso» y pulse «Autorizar».</p>
<p><a href="${escH(PORTAL_URL)}" style="display:inline-block;background:#0B2A5B;color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px">Abrir el Portal</a></p>
<p style="font-size:12px;color:#94A3B8">Mensaje automático del Portal de servicios digitales Estadística.</p></div>`;
    await fetch(`${GRAPH_BASE}/users/${encodeURIComponent(AVISAR_A)}/sendMail`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { subject: 'Solicitud de acceso: ' + modulo, body: { contentType: 'HTML', content: html }, toRecipients: [{ emailAddress: { address: AVISAR_A } }] }, saveToSentItems: true }),
    });
  } catch (e) { /* el aviso es secundario */ }
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Use POST.' }); return; }

  const { accessToken, accion } = typeof req.body === 'object' && req.body ? req.body : {};
  try {
    if (!accessToken || !accion) throw error('Faltan "accessToken" o "accion".', 400);
    const yo = await identificar(accessToken);
    const token = await roles.getAppAccessToken();
    const siteId = await roles.resolveSiteId(token);

    if (accion === 'registrar') {
      let resultado = 'Ingresó';
      if (roles.CORREOS_BLOQUEADOS.includes(yo.correo)) resultado = 'Bloqueada';
      else if (!(await require('./accesos-modulos.js').puedeEntrar(yo.correo))) resultado = 'Cuenta no institucional';
      const eventos = await leer(token, siteId);
      const ahora = Date.now();
      const repetido = eventos.some((e) => e.correo === yo.correo && e.resultado === resultado && ahora - Date.parse(e.fecha) < VENTANA_MS);
      if (!repetido) {
        eventos.push({ fecha: new Date(ahora).toISOString(), correo: yo.correo, nombre: yo.nombre, resultado });
        await intentar(() => escribir(token, siteId, eventos.slice(-MAX_EVENTOS)), 'ingresos');
      }
      res.status(200).json({ ok: true });
      return;
    }

    if (accion === 'latido') {
      const { sesionId, modulo, inicioTramo } = req.body;
      const id = limpio(sesionId, 64);
      if (!id) throw error('Falta "sesionId".', 400);
      const mod = limpio(modulo, 80);
      const sesiones = await leerJson(token, siteId, RUTA_SESIONES, 'sesiones');
      const ahora = Date.now();
      let ses = sesiones.find((x) => x.id === id && x.correo === yo.correo);
      if (!ses) {
        ses = { id, correo: yo.correo, nombre: yo.nombre, inicio: new Date(ahora).toISOString(), ultimo: new Date(ahora).toISOString(), seg: 0, mods: {} };
        sesiones.push(ses);
      } else {
        // inicioTramo: la persona vuelve a la pestaña tras tenerla oculta; ese hueco no cuenta como tiempo activo
        const delta = inicioTramo ? 0 : Math.max(0, Math.min(MAX_SALTO_S, Math.round((ahora - Date.parse(ses.ultimo)) / 1000)));
        ses.seg = (ses.seg || 0) + delta;
        if (mod) { ses.mods = ses.mods || {}; ses.mods[mod] = (ses.mods[mod] || 0) + delta; }
        if (ahora - Date.parse(ses.ultimo) < 90000 && !inicioTramo) { res.status(200).json({ ok: true, omitido: true }); return; }   /* guardado hace <90 s: no reescribir el archivo */
        ses.ultimo = new Date(ahora).toISOString();
      }
      await intentar(() => escribirJson(token, siteId, RUTA_SESIONES, 'sesiones', sesiones.slice(-MAX_SESIONES)), 'sesiones');
      res.status(200).json({ ok: true });
      return;
    }

    if (accion === 'modulo') {
      const mod = limpio(req.body.modulo, 80);
      const resultado = limpio(req.body.resultado, 20);
      if (!mod || !RESULTADOS_MODULO.includes(resultado)) throw error('Faltan "modulo" o "resultado" válidos.', 400);
      const eventos = await leerJson(token, siteId, RUTA_MODULOS, 'eventos');
      const ahora = Date.now();
      const ventana = resultado === 'Solicitó acceso' ? 60 * 60 * 1000 : 30 * 1000; // una solicitud de acceso por módulo cada hora
      const repetido = eventos.some((e) => e.correo === yo.correo && e.modulo === mod && e.resultado === resultado && ahora - Date.parse(e.fecha) < ventana);
      if (!repetido) {
        eventos.push({ fecha: new Date(ahora).toISOString(), correo: yo.correo, nombre: yo.nombre, modulo: mod, resultado });
        await intentar(() => escribirJson(token, siteId, RUTA_MODULOS, 'eventos', eventos.slice(-MAX_MODULOS)), 'modulos');
        if (resultado === 'Solicitó acceso') await avisarSolicitud(token, yo, mod);
      }
      res.status(200).json({ ok: true });
      return;
    }

    if (accion === 'listar') {
      if (!ADMINS.includes(yo.correo)) throw error('Solo los administradores pueden ver la bitácora.', 403);
      const eventos = await leer(token, siteId);
      const [sesiones, modulos] = await Promise.all([
        leerJson(token, siteId, RUTA_SESIONES, 'sesiones').catch(() => []),
        leerJson(token, siteId, RUTA_MODULOS, 'eventos').catch(() => []),
      ]);
      res.status(200).json({ eventos: eventos.slice().reverse(), sesiones: sesiones.slice().reverse(), modulos: modulos.slice().reverse() });
      return;
    }

    throw error(`Acción desconocida: ${accion}`, 400);
  } catch (e) {
    res.status(e.status || 500).json({ error: e instanceof Error ? e.message : String(e) });
  }
};
