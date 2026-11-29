# Generación de Balances Académicos

Módulo del Portal (menú Facultades). Se abre dentro del Portal (`balances/index.html` en un recuadro) y habla con `api/balances.js`. Ya no usa Google Apps Script.

- `index.html` pantalla (datos y notas → revisión → firma y PDF); pide el token de Microsoft al Portal (`balances:token-request`)
- `api/balances.js` servidor: verifica la cuenta (@enap.edu.co + facultad/administrador/módulo concedido), guarda balances, pénsums y nombre del Decano en OneDrive (`Balances Académicos ENAP`, OneDrive de programacion.ditic@) guarda la imagen de firma de cada persona (botón «Mi firma») y envía los correos de la firma del Decano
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
