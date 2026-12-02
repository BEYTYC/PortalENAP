# Mantenimiento de almacenamiento (SharePoint)

Evita el error **507 quotaLimitReached**, que bloquea todo guardado cuando la biblioteca llena su cuota.

## Reglas de código (vigentes desde 01/12/2026)
- Los `.json` se actualizan **siempre en sitio** (`PUT …/content`), nunca con borrar y crear: cada borrado va a la papelera y ocupa cuota. Los únicos `DELETE` de archivos están en `balances.js` y `promedios.js` (borrado explícito de un documento).
- Las bitácoras se recortan antes de guardar: `ingresos.json`, `sesiones.json` y `modulos.json` conservan los últimos **1000** registros (`api/ingresos-portal.js`).
- El navegador envía el latido de sesión cada **5 minutos** (antes 2) y el servidor suma hasta 6 min por latido, así el tiempo de sesión se mantiene y hay menos guardados (cada guardado crea una versión).
- Las escrituras de bitácora van con `intentar()` (`api/_almacenamiento.js`): si SharePoint devuelve 507 o falla, la persona entra y consulta con normalidad; solo se anota en el log del servidor.
- Los guardados críticos (accesos, SNIES, bajas, balances, promedios, egresados, antigüedades) usan `falloGuardar()`: ante 507 muestran «El almacenamiento de SharePoint … alcanzó su límite (error 507). Libere espacio o vacíe la papelera…».

## Limpieza recurrente (`api/mantenimiento.js`)
Corre **los domingos** colgada del cron diario de `/api/snies` (el plan gratuito de Vercel permite solo 2 crons y ya están ocupados). Hace dos cosas, cada una en su propio `try/catch`:
1. **Versiones:** en `PortalAccesos` y `Accesos` (variable de Vercel opcional `MANTENIMIENTO_CARPETAS`, separada por comas) deja las últimas 5 versiones de cada `.json`.
2. **Papelera del sitio:** borra definitivamente lo eliminado hace más de 7 días (Graph beta `recycleBin`). Necesita que la aplicación tenga permiso sobre el sitio (ver abajo); si no, lo informa en el log y los demás pasos siguen.

Ejecución manual (administrador, p. ej. con la cuota llena): `POST /api/mantenimiento` con `{ accessToken, accion: 'ejecutar', diasPapelera: 0 }` (0 = vaciar toda la papelera ahora). El resultado lista versiones y elementos borrados. También sirve `GET /api/mantenimiento?cron=semanal` con el secreto del cron.

## Activación paso a paso
1. Publicar este cambio (Vercel despliega solo desde `main`).
2. Revisar el permiso de la aplicación (Azure → Registro de aplicaciones → la del Portal → Permisos de API): `Sites.ReadWrite.All` ya basta para las versiones; para la papelera Graph puede exigir `Sites.FullControl.All` (aplicación) con consentimiento del administrador. Si no se concede, la papelera se vacía con la alternativa de abajo y lo demás funciona igual.
3. Probar una vez a mano (comando de arriba) y revisar el JSON devuelto: `papelera.error` vacío = funciona.
4. Alternativa sin permisos extra para la papelera: **Power Automate** programado (semanal) con la acción «Enviar una solicitud HTTP a SharePoint» → `POST _api/site/RecycleBin/DeleteAll` (primera y segunda etapa) y `POST _api/site/RecycleBin/MoveAllToSecondStage` antes; o a mano en SharePoint → Contenido del sitio → Papelera de reciclaje → «Papelera de reciclaje de segunda etapa» → Eliminar todo (requiere administrador del conjunto de sitios).
5. En la biblioteca (Configuración → Configuración de versiones) conviene limitar a 5–10 versiones principales: es la medida que más espacio ahorra en adelante.
