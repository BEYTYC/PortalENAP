# Generación de Balances Académicos

Módulo del Portal (menú Facultades). Se abre dentro del Portal (`balances/index.html` en un recuadro) y habla con `api/balances.js`. Ya no usa Google Apps Script.

- `index.html` pantalla (datos y notas → revisión → firma y PDF); pide el token de Microsoft al Portal (`balances:token-request`)
- `api/balances.js` servidor: verifica la cuenta (@enap.edu.co + facultad/administrador/módulo concedido), guarda balances, pénsums y nombre del Decano en OneDrive (`Balances Académicos ENAP`, OneDrive de programacion.ditic@) guarda la imagen de firma de cada persona (botón «Mi firma») y envía los correos de la firma del Decano (diseño común en `api/_correo-portal.js`)
- `motor.js` lector del SMA, cruce con pénsum/equivalencias, reglas, bitácora, firmas
- `lector-excel.js` lee los `Balance_*.xlsm` de esta misma carpeta (los Excel siguen siendo la fuente)
- `programas.js` lista de los 13 programas con plantilla
- `pdf.js`, `certificado.js` PDF del balance (EDUCA-FT-009-JINEN) y certificado
- `vendor/` SheetJS, jsPDF, pdf.js · `assets/` logo y marca de agua

Variables opcionales en Vercel (todas con valor por defecto): `BALANCES_ONEDRIVE_USUARIO`, `BALANCES_DRIVE_ID`, `BALANCES_CARPETA`, `BALANCES_CORREOS_ADMIN`, `CORREO_REMITENTE`, `PORTAL_URL`. La aplicación de Graph necesita leer/escribir archivos y `Mail.Send`.

Pruebas sin servidor: `index.html?local=1` guarda en el navegador.

Precarga por enlace (para la integración futura):
`index.html?programa=ing-electronica&tipoDoc=CC&documento=…&nombres=…&apellidos=…&nivel=pregrado`

---
Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística, Escuela Naval de Cadetes "Almirante Padilla". Derechos morales de autor reservados (Ley 23 de 1982, art. 30).

## Vista del Decano, grado y Promedio (actualización)
- **Firmar Balances Académicos**: el Decano ve una pantalla completa dentro del Portal (no una ventana): lista a la izquierda, balance a la derecha con zoom (−, +, Ajustar). «Cerrar» lo lleva al inicio del Portal cuando entró por el enlace del correo.
- **Enlace directo** `/firmar-balances` (reescritura en `vercel.json`, ruta en el `index.html` del Portal): abre el módulo directo en esa pantalla. El correo al Decano trae el botón «Firmar Balances Académicos».
- **Grado**: cada persona lo escribe en «Mi firma» (obligatorio; se guarda en `firma_<hash>.json`). Jefe de Programa y Decano salen siempre como «GRADO NOMBRE» en el PDF y en los correos. El grado y nombre del Decano los escribe el Jefe al enviar a firma.
- **Correos**: el botón por defecto es «Ingrese al Portal»; el del Decano es «Firmar Balances Académicos».
- **Promedio**: cédula por estudiante (`cedula_<programa>_<documento>.json`) y botón azul «Generar promedio» cuando el Decano ya firmó; usa el motor del módulo Promedios (mismo código PA y QR). Al cargar la cédula se verifica (`verificarCedula` en `index.html`): que sea cédula, que el número sea el del estudiante y que el nombre coincida; si el nombre es casi igual se guarda el de la cédula (`apellidos`/`nombres` en el JSON) y el certificado lo usa.
- **Filtro por programa** en la lista (administradora ve todos y puede firmar todos; el botón de firma solo firma lo seleccionado). Botón «Actualizar» para el administrador. Tras firmar, el Decano ve cuántos balances firmó y vuelve al inicio del Portal.
- **Créditos**: el total del programa sale del TOTAL del Excel (`totalCreditosExcel` en `lector-excel.js`); electivas con un solo botón «+ Añadir electiva».
- **Pénsum vigente** editable (con «Restablecer»). Sin animaciones en esta pantalla.

## Acta de aprobación del Diplomado de Actualización
- Solo aplica a Ciencias Navales e Infantería de Marina (`conDipl`). Se carga en la pantalla de revisión (tarjeta junto a las notas automáticas, visible si hay asignaturas por Diplomado) o al crear el balance manual.
- Acepta PDF (hasta ~2,5 MB) o imagen (se reduce a JPEG). Es opcional y no bloquea nada.
- Se guarda en SharePoint junto al balance (`acta-diplomado.json`) mediante las acciones `guardarActa`, `actaDe` y `quitarActa` de `api/balances.js`; en el índice solo queda `e.acta` (nombre y fecha). Nunca entra al repo.
- Al firmar el Jefe de Programa el balance se bloquea y el acta ya no se puede cambiar ni quitar.
