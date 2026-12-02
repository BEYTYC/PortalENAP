/**
 * Manejo común del límite de almacenamiento de SharePoint.
 * Cuando la biblioteca llega a su cuota, Microsoft Graph responde 507 (quotaLimitReached / insufficientStorage).
 * Aquí se convierte en un mensaje claro; las bitácoras (que son secundarias) nunca deben bloquear a la persona.
 */
const MENSAJE_507 = 'El almacenamiento de SharePoint de la Oficina de Estadística alcanzó su límite (error 507). Libere espacio o vacíe la papelera de reciclaje del sitio (primera y segunda etapa) y vuelva a intentarlo.';

const esCuota = (status, texto) => Number(status) === 507 || /quotaLimitReached|insufficientStorage|storage quota/i.test(String(texto || ''));

/** Error para un guardado que falló: con 507 devuelve el mensaje de cuota; con otro código, el mensaje normal. */
function falloGuardar(que, status, detalle) {
  const e = new Error(esCuota(status, detalle) ? MENSAJE_507 : `No se pudo guardar ${que} (${status}).${detalle ? ' ' + String(detalle).slice(0, 200) : ''}`);
  e.status = esCuota(status, detalle) ? 507 : 502;
  e.cuota = esCuota(status, detalle);
  return e;
}

/** Ejecuta una escritura secundaria (bitácora, auditoría). Si falla, lo anota en el log del servidor y sigue; devuelve true/false. */
async function intentar(fn, etiqueta) {
  try { await fn(); return true; }
  catch (e) { console.warn(`[almacenamiento] ${etiqueta || 'escritura secundaria'} no se guardó: ${e && e.message}`); return false; }
}

module.exports = { MENSAJE_507, esCuota, falloGuardar, intentar };
