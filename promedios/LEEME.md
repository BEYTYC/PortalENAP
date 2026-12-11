# Generación de Promedios Académicos

Reglas de negocio: `docs/modulos/promedios-academicos.md`. Autora: Oficina de Estadística.

## Cómo funciona
- `index.html` + `js/app.js`: pantallas (inicio, carga, resultado, consulta, revisión, ajustes). Pide el token al Portal (`PortalENAP.tokenMicrosoft()`) y llama a `/api/promedios`.
- `js/lector.js`: lee los documentos **en el navegador**. PDF con texto → pdf.js; escaneado/imagen → OCR Tesseract (español) con detección de giro y relectura del recuadro de totales. Nada se sube hasta que se guarda el resultado.
- `js/nucleo.js`: reglas puras (nombres, programas, vigencia, promedio ponderado, lectura de balance y cédula). Se prueba igual en Node.
- `js/certificado.js`: PDF del certificado (jsPDF) con QR.
- `vendor/`: librerías locales (sin CDN). `assets/`: escudo, marca de agua y firma por defecto.
- `api/promedios.js`: guarda `registros.json` y `ajustes.json` en SharePoint `Promedios/`, y los archivos (`Certificados/`, `Originales/`, `Revision/`) en el OneDrive de programacion.ditic, carpeta `Promedios Académicos/_Sistema/` (ver `docs/modulos/promedios-academicos.md`), bloquea duplicados, arma el ZIP y envía el correo desde certificaciones@enap.edu.co; `GET ?verificar=CÓDIGO` es público. Página pública: `verificar/index.html`.

## Inicio
El inicio vuelve a ser el original (03/12/2026): cuatro tarjetas, sin avisos ni redirección a otros módulos. «Generar certificados de promedio», «Consultar promedios generados», y, para Estadística, «Revisión de escaneados» y «Ajustes». El acceso al módulo sigue siendo solo para administradores (menú del Portal y `/api/promedios`).

## Seguridad
Ninguna cédula, balance ni certificado entra al repo. Acceso: Estadística (`jestadisticaplen@`) y usuarios agregados en Ajustes; el servidor lo verifica contra el token.
Los correos del Portal comparten el diseño de `api/_correo-portal.js`. Los balances firmados generan el promedio con la cédula verificada (ver `docs/modulos/certificados-y-balances.md`).
Para Solicitud de Grado: acción `consulta` (`cedula`, opcional `programaId`) devuelve el promedio emitido.

Carpeta Promedios Académicos (05/12/2026): dentro de cada periodo, una carpeta por programa y dentro la de cada estudiante (certificado, cédula y balance). Lo copiado antes de este cambio queda donde estaba.

Carpeta Promedios Académicos (05/12/2026): los tres archivos de cada estudiante se llaman BALANCE - …, PROMEDIO - … y CÉDULA - … (antes el certificado llevaba la sigla del programa, p. ej. CCPAM). La descarga por correo conserva el nombre de siempre.

Carpeta Promedios Académicos (05/12/2026): las carpetas de 2026-2 ya copiadas se movieron a su carpeta de programa y el certificado pasó a llamarse PROMEDIO - …; «Regenerar firmados» corrige la ruta guardada de esas copias.

Espejo en B.D Grados (05/12/2026): además de Promedios Académicos, cada archivo copiado (certificado, cédula, balance y balances regenerados) se escribe desde el servidor en `<OneDrive de Estadística>/Estadística/Bases de Datos/B.D Grados - Balances Académicos/<año>/<año-periodo> Portal/<programa>/<estudiante>/`, con el computador apagado. Usuario y ruta se pueden cambiar con `BALANCES_ESPEJO_USUARIO` y `BALANCES_ESPEJO_RUTA` en Vercel; si falla se guarda `espejoError` en el registro y no se detiene nada.

### Balance «POR CORREGIR» no se certifica (06/12/2026)
Si el balance cargado trae el promedio como «POR CORREGIR» (asignatura repetida, homologada que no cumple, o sin tipo de homologación), el Portal no toma ningún promedio: la solicitud pasa a revisión con el motivo «El balance está marcado POR CORREGIR: el Jefe de Programa debe corregirlo en el Portal de Balances y generarlo de nuevo antes de certificar el promedio», y el certificado no se emite.

### Balances del SMA y datos que no se alcanzan a leer (08/12/2026)
- El lector entiende el balance impreso por el SMA (Especialización en Política y Estrategia Marítima, Cursos de Comando): «Fecha de Elaboración», «Fecha de Terminación de Estudio» (de agosto en adelante es periodo 2), «Total de Créditos Aprobados», «Promedio … Acumulado» y el código que antecede al programa.
- Si en un escaneado no se alcanza a leer el promedio, la fecha de terminación o la de elaboración, ya no pasa a Estadística: la persona que carga ve el cuadro «Revisión de la cédula» y los escribe mirando el documento. Con la fecha de terminación se vuelve a revisar la vigencia.
- Si los apellidos del balance y los de la cédula no son idénticos (p. ej. VASQUEZ ≠ VÁSQUEZ), se muestra la diferencia, se pide confirmar apellidos, nombres y número, y prevalece la cédula. Lo corregido sale en el certificado; los balances ya generados no se reescriben solos.

### Especialización en Política y Estrategia Marítima: solo páginas 1 y 3 (08/12/2026)
En el balance escaneado de ese programa (6 páginas) solo se leen la página 1 (programa, nombre, fecha de elaboración y fecha de terminación) y la 3 (el «Promedio Condenado Acumulado» del SMA, que es el promedio ponderado). Las demás se omiten. El promedio se toma tal como está impreso, sin recalcularlo con las materias. Si no se alcanza a leer, el jefe lo escribe en el cuadro de revisión.
Si el balance trae otro número de páginas: la 1 siempre se lee; la 2 no; de la 3 en adelante (hasta 8 páginas) se lee cada una hasta encontrar el «Promedio … Acumulado», y ahí se detiene. Si no aparece en ninguna, el jefe escribe el promedio.

## Esp. Política y Estrategia Marítima escaneado: lectura de las celdas sombreadas (08/12/2026)
En el balance del SMA escaneado el OCR directo pierde el nombre, la fecha y el promedio (van en celdas con fondo gris punteado). `lector.js` ahora, en la página 1, si falta el nombre o la fecha, relee la página con umbral adaptativo (`umbralAdaptativo`) y lee aparte la celda del nombre (a la derecha del código del estudiante) y la de la fecha de elaboración (`leerPrimeraPagina`, `leerCelda`). En la página del promedio, si la etiqueta se lee pero no el número, lee la celda a su derecha. Las lecturas de celdas van una detrás de otra porque comparten el mismo trabajador de OCR y su lista de caracteres. Probado con el balance real de NUÑEZ ORDOÑEZ CARLOS ALBERTO: nombre, fecha de elaboración 04/12/2026, periodo 2026-2 y promedio 9,334. Si no se alcanza a leer la fecha de elaboración, `nucleo.js` toma la fecha de terminación (autora: con una fecha identificada basta). El cuadro de revisión lleva la barra de desplazamiento redondeada y separada de las esquinas.

### Anular certificados (11/12/2026)
`api/promedios.js` acción `anular` (solo Estadística) marca el registro `anulado`; libera cédula + programa y el QR pasa a decir ANULADO (rojo) y se avisa por correo a quien lo generó en `verificar/index.html`. Botón «Anular» en la lista «Promedios generados» (`js/app.js`, `data-anular`). Reglas: `docs/modulos/promedios-academicos.md`.

