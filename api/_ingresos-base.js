/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/**
 * api/_ingresos-base.js — arma, en el servidor, la base nominal de ingresos que descarga solo el administrador
 * desde el Centro de Datos (una fila por ingreso). Nada de esto se guarda en el repo ni se envía a otros usuarios.
 *
 * Fuentes (OneDrive de Estadística, solo lectura, con la credencial de la aplicación):
 *   - CONGLOMERADO (hoja "Todos los ingresos ENAP"): cédula, nombre, contingente, ingreso, sexo y salida.
 *   - Bajas y Ascensos: hoja "Bajas desde 1935" (año de retiro) y hoja "Ascensos" (año de escalafonamiento).
 *   - Graduados en la ENAP (hoja Grados): quién ya se graduó.
 *   - SharePoint del Portal: SNIES/participantes-contacto.json (teléfono y correo, cargados con la base de Participantes).
 * Lo que no esté en las bases queda en blanco: no se inventa ningún dato.
 */
const X = require('./_xlsx.js');

const GRAPH = 'https://graph.microsoft.com/v1.0';
const DUENO = 'jestadisticaplen@enap.edu.co';
const BD = 'Estadística/Bases de Datos/';
const enc = (r) => r.split('/').map(encodeURIComponent).join('/');
const sinT = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, ' ').trim();
const ced = (v) => String(v == null ? '' : v).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^0+(?=\d)/, '');
const txt = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
/* NAV 182 / nav-182 / NAV182 → NAV-182; PUENTE queda igual. */
const contN = (v) => { const t = txt(v).toUpperCase().replace(/\s+/g, ''); const m = /^([A-ZÁÉÍÓÚÑ]+)-?(\d+)$/.exec(t); return m ? m[1] + '-' + m[2] : t; };
const anioDe = (v) => { if (typeof v === 'number' && v > 1900 && v < 2200) return v; if (typeof v === 'number' && v > 20000) { const d = X.serialAFecha(v); return d ? d.getUTCFullYear() : ''; } const m = /(19|20)\d{2}/.exec(String(v || '')); return m ? +m[0] : ''; };

async function g(token, url) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(url.startsWith('http') ? url : GRAPH + url, { headers: { Authorization: `Bearer ${token}` } });
    if ((r.status === 429 || r.status === 503 || r.status === 504) && i < 2) { await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); continue; }
    return r;
  }
}
async function libroDe(token, rutas, carpeta, prefijo) {
  const base = `/users/${encodeURIComponent(DUENO)}/drive`;
  let id = null;
  for (const ruta of rutas) { const r = await g(token, `${base}/root:/${enc(ruta)}`); if (r.ok) { id = (await r.json()).id; break; } if (r.status !== 404) throw new Error(`No se pudo abrir ${ruta} (${r.status}).`); }
  if (!id && carpeta) {
    const r = await g(token, `${base}/root:/${enc(carpeta)}:/children?$select=id,name,lastModifiedDateTime,file&$top=200`);
    if (r.ok) { const L = ((await r.json()).value || []).filter((x) => x.file && /\.xls[xm]$/i.test(x.name) && sinT(x.name).replace(/[^A-Z0-9]/g, '').startsWith(prefijo)).sort((a, b) => String(b.lastModifiedDateTime).localeCompare(String(a.lastModifiedDateTime))); if (L[0]) id = L[0].id; }
  }
  if (!id) throw new Error(`No se encontró ${rutas[0]} en el OneDrive de Estadística.`);
  const d = await g(token, `${base}/items/${id}/content`);
  if (!d.ok) throw new Error(`No se pudo descargar el archivo (${d.status}).`);
  return X.abrir(Buffer.from(await d.arrayBuffer()));
}
const col = (enc0, alts) => { const H = (enc0 || []).map((h) => sinT(h).replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()); for (const a of alts) { const i = H.indexOf(a); if (i >= 0) return i; } return -1; };

/* Correos genéricos (de dependencias o cargos, o de relleno): NUNCA van en una descarga.
 * Se descartan los de la lista fija, los de dominios de relleno y todo correo que aparezca en 3 o más personas distintas. */
const GENERICOS = new Set(['jcoen', 'jpcn', 'jpcna', 'jfcn', 'dfcn', 'ayben', 'ayen', 'info', 'posgrados', 'coordcc', 'contadorenap'].map((x) => x + '@enap.edu.co'));
const RELLENO = /@(sindominio|sondominio)\.com$|^(noregistra|sinasignar|sinnombre|no\.?registra|na|n\/a)@/i;
function sinGenericos(contactos) {
  const n = {};
  Object.keys(contactos || {}).forEach((k) => [...new Set((contactos[k] || []).slice(1, 3).map((e) => String(e || '').trim().toLowerCase()).filter(Boolean))].forEach((e) => { n[e] = (n[e] || 0) + 1; }));
  const malo = (e) => { e = String(e || '').trim().toLowerCase(); return !e || GENERICOS.has(e) || RELLENO.test(e) || n[e] >= 3; };
  /* Teléfono genérico de la Escuela (6724610): se descarta en cualquier variante (con indicativo, 601, +57, espacios, guiones, extensión). */
  const nt = {}; Object.keys(contactos || {}).forEach((k) => { const d = String((contactos[k] || [])[0] || '').replace(/\D/g, ''); if (d) nt[d] = (nt[d] || 0) + 1; });
  /* También 6624610 (575 6624610, variante de la línea de la Escuela) y todo teléfono repetido en 3 o más personas. */
  const telMalo = (t) => { const d = String(t || '').replace(/\D/g, ''); return d.indexOf('6724610') >= 0 || d.indexOf('6624610') >= 0 || nt[d] >= 3; };
  const out = {};
  Object.keys(contactos || {}).forEach((k) => { const c = contactos[k] || []; const v = [telMalo(c[0]) ? '' : (c[0] || ''), malo(c[1]) ? '' : c[1], malo(c[2]) ? '' : c[2]]; if (v[0] || v[1] || v[2]) out[k] = v; });
  return out;
}

async function construir(token, contactos0) {
  const contactos = sinGenericos(contactos0);
  const [cong, baj, gra] = await Promise.all([
    libroDe(token, [BD + 'B.D Ingresos/CONGLOMERADO.xlsx', BD + 'B.D Ingresos/CONGLOMERADO.xlsm']),
    libroDe(token, [], BD + 'B.D Retiros y Ascensos', 'BAJASYASCENSOS'),
    libroDe(token, [BD + 'B.D Grados - Balances Académicos/Graduados en la ENAP.xlsx']).catch(() => null),
  ]);
  /* Bajas (año de retiro) y Ascensos (año de escalafonamiento), por cédula y por cédula+contingente. */
  const retiro = {}, escal = {};
  const poner = (m, ck, cn, v) => { if (!ck) return; (m[ck] = m[ck] || { cs: {}, v: null }); m[ck].v = m[ck].v || v; if (cn) m[ck].cs[cn] = m[ck].cs[cn] || v; };
  try {
    baj.leer('Bajas desde 1935', { maxCols: 33 }).slice(1).forEach((r) => { const ck = ced(r[5]); const f = X.serialAFecha(r[14]); poner(retiro, ck, contN(r[3]), anioDe(r[8]) || (f ? f.getUTCFullYear() : '') || ''); });
  } catch (e) { /* sin hoja de bajas */ }
  try {
    baj.leer('Ascensos', { maxCols: 18 }).slice(1).forEach((r) => {
      const pura = (v) => { const d = ced(v); return /^\d{5,}$/.test(d) ? d : ''; };
      const off = !pura(r[7]) && pura(r[8]) && /[A-ZÁÉÍÓÚÑ]/i.test(String(r[7] || '')) ? 1 : 0;
      const ck = ced(r[7 + off]); const f = X.serialAFecha(r[14 + off]);
      poner(escal, ck, contN(r[2]), anioDe(r[15 + off]) || (f ? f.getUTCFullYear() : '') || '');
    });
  } catch (e) { /* sin hoja de ascensos */ }
  const grad = new Set();
  if (gra) { try { const h = gra.hojas.find((x) => /^grados$/i.test(x)) || gra.hojas[0]; const F = gra.leer(h, { maxCols: 30 }); const ic = col(F[0], ['CEDULA']); if (ic >= 0) F.slice(1).forEach((r) => { const k = ced(r[ic]); if (k) grad.add(k); }); } catch (e) { /* sin graduados */ } }

  const hoja = cong.hojas.find((h) => /todos los ingresos/i.test(h)) || cong.hojas[0];
  const F = cong.leer(hoja, { maxCols: 30 });
  const c = { esp: col(F[0], ['ESP INGRESO']), cont: col(F[0], ['CONTING', 'CONTINGENTE']), fecha: col(F[0], ['FECHA INGRESO']), per: col(F[0], ['PERIODO INGRESO']), nom: col(F[0], ['APELLIDOS Y NOMBRES']), ced: col(F[0], ['CEDULA']), sexo: col(F[0], ['SEXO']), sal: col(F[0], ['MOTIVO SALIDA']), anioSal: col(F[0], ['ANO DEFINITIVO SALIDA']) };
  if (c.nom < 0 || c.ced < 0) throw new Error('CONGLOMERADO no tiene las columnas esperadas (APELLIDOS Y NOMBRES, CEDULA).');
  const nIng = {};
  for (let i = 1; i < F.length; i++) { const k = ced(F[i][c.ced]); if (k) nIng[k] = (nIng[k] || 0) + 1; }
  const filas = [];
  for (let i = 1; i < F.length; i++) {
    const r = F[i]; const ck = ced(r[c.ced]); if (!ck || !r[c.nom]) continue;
    const d = X.serialAFecha(r[c.fecha]);
    let anio = d ? d.getUTCFullYear() : ''; let per = '';
    const m = c.per >= 0 ? /^(\d{4})\D*([12])?/.exec(String(r[c.per] || '')) : null;
    if (m) { if (!anio) anio = +m[1]; per = m[2] ? +m[2] : ''; }
    if (!per && d) per = d.getUTCMonth() < 6 ? 1 : 2;
    const cn = contN(r[c.cont]);
    const pick = (mp) => { const x = mp[ck]; if (!x) return ''; if (cn && x.cs[cn] !== undefined) return x.cs[cn]; return nIng[ck] === 1 ? x.v : ''; };
    const aEsc = pick(escal);
    const aRet = pick(retiro) || (!aEsc && txt(r[c.sal]) && c.anioSal >= 0 ? anioDe(r[c.anioSal]) : '');
    const estado = aEsc !== '' || (escal[ck] && nIng[ck] === 1) ? 'Escalafonado' : grad.has(ck) ? 'Graduado' : (aRet !== '' || txt(r[c.sal])) ? 'Retirado' : 'Activo';
    const ct = (contactos && contactos[ck]) || [];
    filas.push([String(r[c.ced]).replace(/\.0+$/, '').trim(), txt(r[c.nom]).toUpperCase(), cn, anio, per, estado, aRet === '' ? '' : aRet, aEsc === '' ? '' : aEsc, ct[0] || '', ct[1] || ct[2] || '', txt(r[c.esp]).toUpperCase(), /^[MF]$/i.test(txt(r[c.sexo])) ? txt(r[c.sexo]).toUpperCase() : '']);
  }
  filas.sort((a, b) => (b[3] || 0) - (a[3] || 0) || (b[4] || 0) - (a[4] || 0) || String(a[1]).localeCompare(String(b[1])));
  return { cab: ['Cédula', 'Nombre', 'Contingente', 'Año de ingreso', 'Periodo de ingreso', 'Estado', 'Año de retiro', 'Año de escalafonamiento', 'Teléfono', 'Correo', 'Sigla', 'Sexo'], filas };
}
module.exports = { construir, ced, sinGenericos };
