/*
 * Ayudas para la cuota de SharePoint (error 507 quotaLimitReached).
 *  - errorEscritura(): construye el error de una escritura fallida; si es 507 el mensaje dice claramente qué hacer.
 *  - intentar(): ejecuta una escritura "accesoria" (bitácoras, auditoría, contadores). Si falla, NO bloquea
 *    la consulta o la descarga: devuelve false y deja un aviso en el log del servidor.
 * Autora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística.
 */
const MENSAJE_507 = 'El almacenamiento de SharePoint alcanzó su límite de cuota (507). Libere espacio o vacíe la papelera de reciclaje del sitio y vuelva a intentar. Si el problema continúa, avise a la Oficina de Estadística.';

function errorEscritura(nombre, status, detalle) {
  const cuota = Number(status) === 507 || /quotaLimitReached/i.test(String(detalle || ''));
  const e = new Error(cuota ? MENSAJE_507 : `No se pudo guardar ${nombre} en SharePoint (${status}).${detalle ? ' ' + String(detalle).slice(0, 200) : ''}`);
  e.status = cuota ? 507 : 502;
  e.cuota = cuota;
  return e;
}

async function intentar(fn, etiqueta) {
  try { await fn(); return true; }
  catch (e) { console.warn(`[escritura omitida${etiqueta ? ' · ' + etiqueta : ''}] ${e && e.message}`); return false; }
}

module.exports = { MENSAJE_507, errorEscritura, intentar };
