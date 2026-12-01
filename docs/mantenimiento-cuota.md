# Cuota de SharePoint y papelera de reciclaje (error 507 `quotaLimitReached`)

Actualizado: 01/12/2026. Autora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística.

## Qué consume la cuota
1. **Versiones de archivo.** Cada vez que se reescribe un `.json` (bitácoras, accesos, estados), SharePoint guarda la versión anterior completa. Es el mayor consumo.
2. **Papelera de reciclaje.** Todo lo borrado (y las versiones borradas) pasa a la papelera de primera etapa y luego a la de segunda etapa; ambas cuentan para la cuota hasta que se vacían.

## Lo que ya hace el código
- **Escribir en sitio:** todas las funciones de `api/` guardan con `PUT …/content` sobre el mismo archivo; ninguna borra y recrea los `.json` de datos. Los únicos `DELETE` son: documentos de revisión en Promedios, archivos de balance/firma en Balances y la fila de la tabla de Bajas al deshacer una baja.
- **Menos escrituras:** el latido de sesión pasó de cada 2 a cada 10 minutos (`index.html`); el servidor además no reescribe `sesiones.json` si ya guardó hace menos de 90 s.
- **Tamaño limitado:** `ingresos.json` 2000, `modulos.json` 2000, `sesiones.json` 1000; `descargas.json` y `deshechos.json` 300.
- **Poda de versiones diaria:** `api/_mantenimiento.js` (lo ejecuta el cron diario de `api/snies.js`, porque el plan gratuito solo admite 2 crons) deja las últimas 5 versiones de cada `.json`/`.xlsx` en las carpetas PortalAccesos, Accesos, Antiguedades, Egresados, Bajas, SNIES, Promedios y Balances. Hasta 200 versiones por día; el resto, al día siguiente. El resultado queda en la respuesta del cron (`mantenimiento`).
- **Error 507:** `api/_cuota.js`. Si SharePoint responde 507 al guardar, el mensaje dice: «El almacenamiento de SharePoint alcanzó su límite de cuota (507). Libere espacio o vacíe la papelera…». Las escrituras de bitácora/auditoría (ingresos, sesiones, módulos, descargas, intentos, vistos, deshechos) van con `intentar()`: si fallan **no bloquean** la consulta ni la descarga.

## Lo que NO se puede hacer desde el código: vaciar la papelera
Las credenciales de aplicación de Microsoft Graph no vacían la papelera de un sitio de SharePoint. Hay que programarlo con una cuenta administradora del sitio. Pasos (la opción A es la recomendada):

### A. Límite de versiones en la biblioteca (una sola vez, el mayor ahorro)
1. SharePoint → biblioteca de documentos del Portal → ⚙ → **Configuración de la biblioteca** → **Configuración de control de versiones**.
2. Activar **versiones principales** y **limitar a 20** (o 10) versiones. Guardar.

### B. Vaciar la papelera con PnP PowerShell (cada semana o cuando salga el 507)
```powershell
Connect-PnPOnline -Url "https://<tenant>.sharepoint.com/sites/<sitio>" -Interactive
Move-PnPRecycleBinItem            # primera etapa → segunda etapa
Clear-PnPRecycleBinItem -SecondStageOnly   # vacía la segunda etapa
# o, en un solo paso:  Clear-PnPRecycleBinItem -All
```
(Referencia: <https://pnp.github.io/script-samples/samples/spo-empty-recycle-bin/>). Requiere ser administradora de la colección de sitios. Para dejarlo recurrente: Programador de tareas de Windows, o Azure Automation con el mismo script.

### C. Papelera a mano (emergencia)
Sitio → **Contenido del sitio → Papelera de reciclaje** → pestaña **Papelera de segunda etapa** → **Vaciar la papelera** (en la primera etapa, «Vaciar la papelera» también la envía a la segunda; hay que repetirlo allí).

### D. Power Automate (alternativa, no probada aquí)
Flujo recurrente semanal con la acción «Enviar una solicitud HTTP a SharePoint» (POST) contra la API REST de la papelera del sitio. **El endpoint exacto no pudo verificarse en la documentación**: probar primero en un sitio de prueba antes de activarlo.

## Si aparece el 507
1. Hacer la opción C (o B).
2. Si ya estaba vacía, revisar el uso del sitio en el Centro de administración de SharePoint → Sitios activos; puede que sea la cuota real y no la papelera.
3. Mientras tanto el Portal sigue consultando y descargando; solo fallan los guardados de datos, con el mensaje claro.
