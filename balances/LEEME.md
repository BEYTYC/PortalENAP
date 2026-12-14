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
- Solo aplica a Ciencias Navales e Infantería de Marina (`conDipl`). No se carga archivo: se escriben el **número del acta** y la **fecha de aprobación** del Diplomado.
- Se diligencian en la tarjeta de la pantalla de revisión (visible si hay asignaturas por Diplomado) o al crear el balance manual. Son opcionales.
- Se guardan en el balance (`actaDipl`: número y fecha) y salen en la nota automática de OBSERVACIONES del PDF: «…, acta N del DD/MM/AAAA».
- Se pueden cambiar mientras el balance esté en borrador; con la firma del Jefe de Programa se bloquean.

## Reglas añadidas (03/12/2026)
- Nombres: a la izquierda el del pénsum (Excel original), a la derecha el del SMA. Los nombres, códigos y créditos solo se cambian con el botón «Editar»; las Obligatorias y las electivas no tienen «Editar», salvo cuando el SMA trunca el nombre (ahí se puede completar) (solo «Cambiar» equivalencia o añadir manualmente). Las ediciones antiguas sin marca `_e` se ignoran (ya no salen en amarillo).
- Asignaturas: el número oficial es el conteo del balance en Excel (en Maestría en Oceanografía, 19). Si hay más, se muestra p. ej. 20/19 en rojo; no se bloquea nada y las adicionales cuentan en el promedio.
- Créditos: si superan los del programa se muestra p. ej. 61/57 en rojo. `totalCreditos` en `programas.js` fija el total oficial cuando la plantilla trae otro (Maestría en Oceanografía: 58; la plantilla decía 57 y el bloque de 6 electivas de 3 créditos pedía 17 en vez de 18).
- `correcciones` en `programas.js` corrige la plantilla Excel (MOF305 = Análisis de Series de Tiempo, 3 créditos).
- Inglés/Idiomas: en la fila va solo el último nivel (la mejor nota); las repetidas del mismo código no se muestran como filas extra (autora, 03/12/2026).
- «Añadir notas del SMA» (revisión, balance sin firmar): se pega de nuevo la historia del mismo estudiante y se suman solo las notas nuevas; no se pierden equivalencias ni ediciones (autora, 03/12/2026).
- Inglés/Idiomas: va el último nivel (el número de nivel más alto); si hay varios del mismo nivel, el de mayor nota (autora, 03/12/2026).
- Nombres completados con «Editar» quedan guardados para todos los balances (`_nombres.json`, acciones `listarNombres`/`recordarNombres`): cuando el SMA trae ese código con el nombre cortado, sale como se editó.
- Antes de cualquier descarga (balance, certificado, ZIP) sale un aviso con el nombre del Jefe de Programa que descarga: archivar y custodiar la documentación es su responsabilidad y la aplicación no guarda registro (autora, 03/12/2026).
- Sin botón «Atrás». «Guardar balance» siempre está habilitado: si es un balance vencido y faltan las dos confirmaciones, avisa qué falta y no guarda; si solo faltan materias, guarda (autora, 03/12/2026).
- Si un balance está incompleto, la lista lo explica al pasar el cursor sobre «Incompleto» y la revisión lo dice bajo «Guardar balance» (motivo guardado en info.motivo; VER_RESUMEN 18).
- Verificación del estudiante: con documento distinto pero nombre «más o menos igual» (mismas palabras en cualquier orden, una letra de diferencia, un nombre de más o de menos) se trata como la misma persona; solo es error si el nombre es claramente distinto (autora, 03/12/2026).
- Maestría en Oceanografía (autora, 03/12/2026): las 3 obligatorias son MOF113 Procesos Costeros, MOF116 Oceanografía Dinámica y MOF114 Tratamiento y Análisis de Datos Oceanográficos (corrección `codNuevo` de MOF305 en `programas.js`); se pueden cambiar por cualquiera de la malla con «Cambiar». MOF305 Análisis de Series de Tiempo es electiva. Las electivas son siempre 6 (`maxElectivas`): no se permite añadir más.

## Maestría en Oceanografía: MOF114 sin equivalencia y casilla del Diplomado (03/12/2026)
- MOF114 nunca lleva equivalencia (`sinEquivalencia` en `programas.js`): se cruza solo por su propio código; el motor descarta cualquier equivalencia guardada en esa fila o que la use otra fila.
- En el recuadro de requisitos de este programa hay una casilla «El estudiante realizó el Diplomado de Actualización» (siempre visible, no bloquea el guardado). Al marcarla, la frase sale en las notas automáticas y en OBSERVACIONES del PDF.

## Descarga individual en la lista (03/12/2026)
El botón de descargar de cada fila solo se habilita cuando el Decano ya firmó el balance y se cargó la cédula del estudiante (`listoDescarga`).

## Verificación del estudiante al cargar notas (03/12/2026)
Las notas que se carguen se toman siempre: la cédula y el nombre del SMA ya no bloquean nada (ni al añadir notas ni al revisar el balance). `verificarEstudiante` solo devuelve avisos informativos y `ok` es siempre verdadero. Para crear un balance nuevo sigue haciendo falta el encabezado del SMA (cédula y nombre), porque de ahí sale el estudiante.

## Tanda del 04/12/2026
- Botones de firma: «Firmar como Jefe de Programa (n)» y «Firmar como Decano (n)». «Atrás» vuelve a estar en la revisión (guarda y regresa a la lista).
- Balance vencido con «pagó el balance previo» y «cumplió los requisitos» marcados: observación automática «El balance está vencido; sin embargo, el estudiante [realizó el Diplomado de Actualización,] pagó el balance previo y cumplió todos los requisitos de grado.» (la parte del Diplomado solo si está marcada, hoy solo en la Maestría en Oceanografía).
- PDF: «Fecha elaboración» y «Periodo de terminación» +1 pt; «Firmado digitalmente» un poco más abajo.
- Visualización (`vistaProtegida`): mientras no estén las dos firmas (Jefe y Decano) no se imprime, no se copia, no hay clic derecho ni guardar. Barrera del navegador; no impide una captura de pantalla.
- Lista: filtros en una línea al lado del contador (primero estado, luego programa). Se quita «Ver como». La administradora ve todos los programas; cada Jefe, los de su facultad. «Programa del que se gradúa» solo muestra los programas de la facultad de quien inició sesión (`programasDeSesion`; la administradora, todos). Es un filtro de pantalla: los permisos del servidor no cambiaron.
- Filas de la lista de 34 px.

## Edición de materias (04/12/2026)
A ninguna materia se le editan códigos ni créditos. «Editar» solo aparece donde el SMA cortó el nombre con «…» (o ya se había completado) y solo permite completar el nombre. Las ediciones antiguas de código o créditos se ignoran (`edValida`); las de nombre se respetan.

MOF114 (Maestría en Oceanografía): desde el 05/12/2026 ya no tiene «Editar». En el SMA figura con 3 créditos; el balance la cuenta con los 4 del plan y lo dice en OBSERVACIONES («tiene 3 créditos en el SMA y se cuenta con 4…»). Se configura con `creditosAvisar` en `programas.js`.

**Actualización (05/12/2026, tarde):** MOF114 vuelve a tener «Editar», solo para los créditos (`creditosEditables` en `programas.js`). Si el Jefe los deja en 3 (los del SMA), la observación desaparece y el total del programa se ajusta a 57. Es la única materia con esta excepción.

## Estado «Completo» y modo de pruebas (04/12/2026)
- **Completo**: balance firmado por el Jefe y el Decano y con la cédula cargada (o el promedio ya generado). Sale como etiqueta y como opción del filtro de estado. «Firmado Decano» queda para el que aún no tiene cédula.
- **Modo de pruebas** (solo administradoras; el servidor lo valida con `s.admin`): botón «Modo de pruebas» en la barra. Mientras está activo:
  - los balances se leen y guardan en la subcarpeta `_PRUEBAS` de la carpeta de balances; los documentos reales no se tocan (`rutaDe` y `CTX` en `api/balances.js`). Las imágenes de firma se comparten con lo real;
  - todos los correos llegan a la cuenta de quien prueba, con «[PRUEBA]» en el asunto y la línea «Este correo iba dirigido a…»;
  - al enviar al Decano, la administradora queda como Decano del balance de prueba y lo firma con su cuenta;
  - no se genera el certificado de promedio (quedaría registrado en el módulo de Promedios, que es real);
  - la pantalla lleva la etiqueta «MODO DE PRUEBAS» y un borde dorado. La opción se recuerda en el navegador.

## Administradora edita balances firmados (04/12/2026)
- En la lista, el lápiz «Editar» de un balance firmado está activo solo para administradoras. Al pulsarlo pregunta, anula las firmas del Jefe y del Decano (y el envío al Decano), deja el balance «En elaboración» y anota en la bitácora que lo reabrió la administradora. Hay que firmarlo de nuevo.
- La cédula cargada y el certificado de promedio ya emitido se conservan; el certificado no se modifica.
- El servidor lo permite solo con `s.admin` (`A.guardarBalance`); un Jefe de Programa sigue sin poder reabrir ni editar un balance firmado.

## Completar nombres en balances firmados (04/12/2026)
- Un balance firmado que tiene asignaturas con el nombre cortado por el SMA (puntos suspensivos) muestra el lápiz «Editar» activo para el Jefe de Programa que lo cargó (y la administradora). Abre la revisión bloqueada: solo se puede completar el nombre de esas filas.
- Las firmas del Jefe y del Decano se conservan: la huella guardada se actualiza al nombre nuevo y la bitácora anota «completó el nombre de una asignatura con el balance firmado».
- El servidor (`soloNombres` en `api/balances.js`) rechaza cualquier otro cambio en un balance firmado hecho por un Jefe de Programa.
- La lista guarda `nombresPend` en el resumen (`VER_RESUMEN` 19: los balances guardados se revisan solos).
- La administradora, si el balance tiene nombres pendientes, completa nombres con este mismo camino; para otros cambios reabre el balance (se anulan las firmas) cuando no tiene nombres pendientes.

## Balances creados por la administradora y balances incompletos firmados (04/12/2026)
- Lo que crea una administradora queda marcado (`deAdmin`) y es del dueño del programa: los Jefes de Programa de ese programa lo ven en su lista y lo pueden editar y firmar (`delJefe` en `api/balances.js`). Los creados antes también cuentan si quien los creó está en la lista de administradoras del servidor. Un Jefe sigue sin ver lo que generó otro Jefe.
- Un Jefe de Programa puede editar un balance firmado que esté **incompleto**: el lápiz reabre el balance, anula las firmas y lo deja en elaboración; hay que firmarlo de nuevo. Un balance completo firmado sigue cerrado para los Jefes (salvo completar nombres cortados).

## Enlace del correo en modo de pruebas (04/12/2026)
- El modo de pruebas se guarda por navegador. Por eso el botón «Firmar Balances Académicos» de un correo de prueba lleva `?prueba=1`: el Portal (`index.html`) lo recuerda en la pestaña (`PortalENAP_pruebas`) y el módulo arranca en modo de pruebas, así el Decano de prueba ve el balance aunque el enlace se abra en otro navegador. «Salir del modo de pruebas» lo borra.
- El botón de los correos del Portal lleva el texto envuelto en `<font>`/`<span>` blancos: Outlook de escritorio lo pintaba morado sobre el azul.

## PDF: fecha y periodo (04/12/2026; letra a 6,1 pt)
- La fecha de elaboración y el periodo de terminación van a la derecha de su etiqueta, justo después de los dos puntos y con un espacio (`xValor` en `pdf.js`), en las dos filas.

## El Decano abre el modo correcto (04/12/2026)
- Si una administradora abre «Firmar como Decano» (o el enlace del correo) y no tiene pendientes en el modo actual, el módulo pregunta al servidor (`pistaDecano`) si los tiene en el otro modo (normal o pruebas) y cambia solo a ese modo. Así el enlace de un correo de prueba funciona aunque se abra en otro navegador.
- La pantalla vacía muestra el correo de la sesión (y si está en modo de pruebas): el Decano solo ve lo enviado exactamente a ese correo.

## Enlace del correo al Jefe de Programa (04/12/2026)
- El correo «El Decano firmó…» llevaba a `enap.vercel.app/balances`, que coincide con la carpeta `balances/` del módulo: Vercel servía el módulo suelto, sin el Portal ni la sesión, y no abría nada. Ahora lleva a `/ver-balances` (reescritura en `vercel.json` y ruta en `index.html`), que abre el Portal y entra directo al módulo. El mismo problema se evita en el enlace al Decano, que usa `/firmar-balances`.

## Fallo momentáneo de la lista de permisos (04/12/2026)
- Si SharePoint falla al leer la lista de permisos del Portal, `sesionDe` reintenta hasta 3 veces y ya no corta la sesión: la marca `noVerificado`.
- Las acciones libres (firmar como Decano, «Mi firma», cargar balance) siguen funcionando con solo la identidad @enap.edu.co; `exigir` (todo lo del Jefe) responde el aviso de reintentar.
- `infoSesion` deja pasar a quien tiene balances pendientes de firma como Decano; a los demás les muestra el aviso «No se pudo verificar su facultad…».

## Decano encargado (E) (04/12/2026)
- El diálogo «Enviar al Decano» tiene la casilla «Es Decano encargado (E)»; se recuerda junto con los datos del Decano.
- `enviarADecano(keys, correo, nombre, encargado)` guarda `dec.encargado` en el índice; al firmar, `firmas.decano` conserva `encargado` y el cargo «Decano de Facultad (E)».
- En el PDF el cargo sale «Decano Facultad de <facultad del programa> (E)», también en la vista previa del Decano antes de firmar.
- Para balances ya enviados (pendientes): se vuelven a enviar al mismo correo con la casilla marcada; el servidor permite reenviar mientras el Decano no haya firmado.

## Aviso al leer la cédula y promedio en segundo plano (04/12/2026)
- Al cargar la cédula ya no sale el cuadro grande en el centro: la fila del estudiante se anima y dice «Leyendo cédula…», «Verificando cédula…» y «Guardando cédula…» (`S.filaBusy`).
- El certificado de promedio se genera en segundo plano (sin cuadro que bloquee la pantalla): la fila dice «Generando certificado…» y abajo aparece el aviso «Generando el certificado de promedio… (n de N)» (`S.genFondo`, `vToastGen`). Al terminar sale el mensaje de siempre; si algo falló en un balance, se agrega «Con avisos: …».
- Mientras algo corre en segundo plano (`S.segundoPlano`) las llamadas al servidor no muestran el cuadro de «Cargando» en el centro.
- Marcar (E) sin reenviar (04/12/2026): si todos los balances seleccionados ya están pendientes del Decano, el diálogo muestra «Solo actualizar el cargo (sin correo)». Llama a `marcarEncargado(keys, encargado)`, que solo cambia `dec.encargado` en el índice (puede marcar o quitar), sin correo.


## Periodo de terminación nunca futuro (04/12/2026)
- `periodoTerminacion(registros, hoy)` ignora los periodos posteriores al actual (enero–junio = 1, julio–diciembre = 2). Con fecha de hoy en diciembre de 2026, un 2027-1 en el SMA ya no da «2027 - 1»: el balance muestra 2026-2. Probado con fechas simuladas.
- Corregir (E) en balances ya firmados por el Decano (04/12/2026): solo la administradora. Con los balances seleccionados, «Enviar al Decano» se habilita aunque ya estén firmados; el diálogo deja solo «Solo actualizar el cargo (sin correo)». `marcarEncargado` cambia `firmas.decano.encargado` y el cargo en el balance, con entrada en la bitácora; la firma, la fecha y la huella no cambian y no se envía correo.

## Decano con balances pendientes entra por el menú del Portal (04/12/2026)
- El ítem «Generación de Balances Académicos» del menú ya no abre la ventana «Solicitar acceso» del Portal: siempre abre el módulo, que verifica en el servidor. Sin permiso de módulo se ve la pantalla «Sin acceso» del propio módulo (con «Solicitar acceso» y el registro de «Sin permiso» en actividad).
- Si esa cuenta tiene balances pendientes de firma a su correo (`pendientesDecano`), el módulo abre directo la pantalla del Decano. Los permisos no cambian: sigue sin ver nada de los Jefes de Programa.

## Vista previa con las fuentes del Portal (04/12/2026)
- La vista previa del balance (y la del Decano) se dibuja con pdf.js usando las fuentes incluidas en `vendor/standard_fonts/` (Liberation Sans, equivalente de Helvetica; licencia en `LICENSE_LIBERATION`) y no con las del computador (`useSystemFonts: false`). En un equipo (posfam) todo el texto de la vista previa salía como símbolos. El PDF descargado no cambia.

## El promedio espera a que el balance esté completo (04/12/2026)
- El Decano puede firmar un balance aunque tenga errores (el servidor no exige que esté completo). El certificado de promedio, en cambio, **no se genera** mientras el balance siga incompleto (`generarPromedios` omite los balances con `completo === false` y avisa; tampoco se genera solo al cargar la cédula). Cuando el Jefe de Programa lo completa, el promedio se genera como siempre.
- Completar solo nombres cortados conserva las firmas del Jefe y del Decano; si el Jefe cambia el contenido (asignaturas, notas), el balance se reabre y las firmas se anulan.

## Número de la cédula cuando el balance trae la tarjeta de identidad (04/12/2026)
- Si el SMA trae un número anterior (tarjeta de identidad) y la cédula cargada trae otro, pero el nombre coincide bien (apellidos ≥ 0,8 y nombres ≥ 0,6 de parecido), la cédula **se acepta** con aviso y el certificado de promedio usa **el número de la cédula** (`datosPromedio`: `usaCedula`). Si el nombre no coincide, se rechaza como antes (otra persona).
- Si el número de la cédula no se logra leer, se sigue usando el del balance. Pasaportes de extranjeros: pendiente (ver pregunta a la autora).

## Avisos de carga: tarjeta con franja y tres puntos (04/12/2026)
- El cuadro general de espera (`#ocupado`) y el de «Guardando balance» (`vGuardando`) usan el diseño E elegido por la autora: tarjeta blanca con franja azul arriba, tres puntos que rebotan, título y «Esto toma unos segundos». Los puntos tienen `animation … !important` porque `#sin-animaciones` apaga las demás.

## Tanda del 04/12/2026 (texto de la observación del balance vencido)
- Cambia el texto de la observación automática del balance vencido (con «pagó el balance previo» y «cumplió los requisitos» marcados): ahora dice «Este es un balance previo, con una vigencia de 3 años. El estudiante [realizó el Diplomado de Actualización y ] cumplió los requisitos de grado.» Las condiciones para que salga no cambian.

## Cada cuenta ve solo sus programas (04/12/2026)
- `PROGRAMAS_DE_CUENTA` en `api/balances.js` asigna a cada cuenta de Jefe de Programa los programas que lleva (p. ej. cpadm@ → Administración y Administración Marítima; posfam@ → Especialización y Maestría en Gestión Logística; mauro.herrera@ → Ciencias Náuticas Máquinas; jpcn@ → Puente). Esa cuenta ve, edita y elige en «Programa del que se gradúa» solo esos programas, no los de toda la facultad.
- Una cuenta que no esté en esa lista sigue viendo los programas de su facultad (lista de permisos del Portal). La administradora ve todos. El acceso al módulo no cambia: solo qué balances ve cada cuenta.
- Para sumar o cambiar una cuenta o un programa: editar `PROGRAMAS_DE_CUENTA`.

## Botón del correo en Outlook de escritorio (04/12/2026)
- Outlook de escritorio (motor de Word) ignora el borde redondeado y el relleno de un enlace, por eso el botón «Firmar Balances Académicos» salía como texto con fondo y sin forma. En `api/_correo-portal.js` (plantilla compartida) el botón lleva ahora un rectángulo redondeado propio para Outlook (VML) y el enlace normal para los demás clientes. Está en la función `botonCorreo` y afecta a los correos de todos los módulos que usan esa plantilla (Balances, Bajas, Egresados, Ingresos) y al botón «Abrir» de los correos de Plantillas SNIES. El botón de Promedios es una imagen y ya se veía bien.

## Mejoras del módulo (04/12/2026)
- **Lista por periodo:** junto al filtro de estado hay un selector «Periodo» (vacío = todos los periodos) con los periodos desde 2026-2 hasta el actual, que se suman solos a medida que pasan (periodo en que se creó el balance: 1 ene–jul, 2 ago–dic, el de su carpeta). Sin elegir periodo la lista es la de siempre (los 300 más recientes); con un periodo muestra todos los de ese periodo (hasta 1000). El servidor lo recibe en `listarBalances(periodo)`; cada balance de la lista trae su `periodo`.
- **Apertura más rápida:** `leerJson` guarda en memoria los archivos compartidos («_indice.json», ajustes, electivas, pénsums) y solo vuelve a descargar su contenido si su eTag cambió; nunca se ve un dato viejo. Antes cada apertura bajaba el índice completo, que crece con cada balance.
- **Error de lista visible:** si la lista no se puede cargar, se muestra un aviso rojo con el motivo (antes quedaba vacía sin explicar).
- **Aviso al Jefe cuando firma el Decano:** además de quien generó el balance, si lo generó la administradora el correo llega también a los Jefes de Programa de ese programa (`destinatariosJefe`).
- **Nombre del programa en la lista:** solo se muestra al lado del estudiante cuando la persona ve más de un programa (la administradora o un Jefe con varios).
- **Pruebas automáticas:** `node --test tests/balances/*.test.js` (sin dependencias). Cubren el motor (periodos, notas, títulos) y los permisos (qué ve y edita cada cuenta, a quién se avisa). Correrlas antes de publicar cualquier cambio del módulo.
- **Nombres en las listas:** en la lista de balances del Jefe y en la del Decano los nombres salen con mayúscula inicial y los artículos en minúscula («Sánchez Herrera Cristhian Fabián»). El PDF del balance y el certificado conservan las mayúsculas. Es una excepción pedida por la autora (04/12/2026) a la regla de nombres en mayúscula.
- **Firma del Decano por tandas de 40:** el Decano firma como máximo 40 balances por tanda. «Seleccionar» elige los primeros 40; si intenta marcar el 41 o tiene más de 40 pendientes, el Portal le avisa que la firma se hará en varias tandas («con 85 pendientes, 3 tandas»), y al terminar cada tanda le dice cuántos quedan. El servidor también rechaza más de 40 (`firmarDecano`). Constante `MAX_DEC` en `balances/index.html`.
- **El Decano no descarga el PDF:** se quitó el botón «Descargar PDF» de la pantalla de firma del Decano, y esa vista queda con la misma protección de la vista previa sin firmas (sin clic derecho, sin copiar, sin Ctrl+P/S, el canvas no se arrastra y al imprimir sale un aviso). Es una barrera del navegador: no impide una captura de pantalla. El Decano puede revisar y firmar; el PDF con las dos firmas lo descarga el Jefe de Programa.
- **Configuración de cuentas (solo la administradora):** el icono de engranaje junto a los filtros de la lista abre una pantalla para agregar, cambiar o quitar cuentas: correo, facultad y programas que ve (sin marcar ninguno, ve todos los de su facultad). Se guarda en `_cuentas.json` (junto a los balances, no en el repo) y manda sobre la lista `FACULTAD_DE_CUENTA` / `PROGRAMAS_DE_CUENTA` de `api/balances.js`; sin archivo rige esa lista. Acciones `leerCuentas` y `guardarCuentas` (solo admin, y no en modo de pruebas porque el cambio es real). Agregar una cuenta le da acceso al módulo; quitarla se lo quita (salvo que tenga facultad en la lista de permisos del Portal). Los cambios valen desde el próximo ingreso de cada persona (la sesión se guarda hasta 5 minutos). Las administradoras (`ADMINS`) no se editan aquí.
- **Modo de pruebas y Configuración como iconos** junto a los filtros de la lista, para no ocupar la barra superior. Activo, el modo de pruebas dice «Modo de pruebas · salir». Se corrigió el botón azul vacío: dentro del Portal el fondo y el texto eran del mismo azul.
- **Correo al Decano:** los estudiantes salen agrupados por programa (con su cantidad), con nombre en mayúscula inicial y en orden alfabético.
- **Iconos de Configuración y Modo de pruebas al final de los filtros** (a la derecha). Con el modo de pruebas activo, el marco de la pantalla es naranja (con la etiqueta «MODO DE PRUEBAS» junto al título) y el icono del frasco se pone azul.


## Buscador de personas y ajustes del PDF (04/12/2026)
- Bajo el encabezado «Balances» hay un buscador por nombre, apellido o documento (sin importar tildes ni orden de las palabras). Filtra la lista y también «seleccionar todos».
- PDF: la columna «COD.» del pénsum cursado es más ancha (caben códigos como EPA01646) y el nombre de la materia queda separado ~1,5 mm del borde en ambos pénsums.
- Modo de pruebas: botón «Crear 20 balances de prueba» (balances aleatorios completos para probar firma y envío).

## Firma del Decano: barra y cuadro final (04/12/2026)
- Mientras se firma o se envía al Decano, el cuadro muestra una barra en movimiento y el aviso «no cierre ni salga de esta pantalla»; el navegador pregunta antes de dejar salir la página. La barra es de actividad (no marca porcentaje, porque la firma es una sola operación en el servidor).
- Al terminar, un cuadro dice cuántos balances se firmaron (y cuántos quedan) con el botón «Cerrar». Ya no se vuelve solo al inicio.
- Botón del correo en Outlook: el texto lleva su propia caja de altura fija para que no se corte.

## Avance real de la firma del Decano, aviso de responsabilidad y lectura de cédula (04/12/2026)
- El Decano firma de 5 en 5 y el cuadro muestra «N / total · %». El servidor (`firmarDecano(keys, {parcial})`) marca los tramos intermedios con `dec.avisoPend` y no envía correo; el último tramo envía un solo correo al Jefe con todo lo firmado (incluso lo que haya quedado pendiente de un intento interrumpido). Si un tramo falla, se informa cuántos alcanzaron a firmarse.
- Aviso «Antes de descargar»: «…es responsabilidad de [NOMBRE] como Jefe de Programa de [programa(s)]. Los documentos generados deben archivarse dentro de la Facultad correspondiente, conforme la política de Archivo de la ENAP.» (el programa se omite para la administradora o si la cuenta tiene más de 3).
- Leer la cédula tardaba por cargar el OCR al subirla: `Lector.precalentar()` (nuevo, en `promedios/js/lector.js`, no cambia nada del módulo Promedios) lo carga en segundo plano cuando hay balances firmados esperando cédula.

## Estado «Completo» (04/12/2026)
- Si todos los balances seleccionados están completos, la barra inferior solo muestra «Descargar en ZIP».
- En un balance completo ya no aparece el botón «Cambiar cédula».

## Configuración más clara y «Leyendo cédula…» inmediato (04/12/2026)
- Configuración de cuentas: cada cuenta es una tarjeta numerada con «Correo de la persona», «Facultad» y «Programas que puede ver» (los marcados llevan ✓), una línea que resume qué verá («Solo ve: …» o «Ve todos los programas de la facultad»), «Quitar cuenta» y tres pasos de ayuda arriba.
- «Leyendo cédula…» aparece apenas se cierra el selector de archivos (antes solo cuando el navegador entregaba el archivo, lo que tardaba con archivos en OneDrive o muy pesados). Si se cancela, el aviso se quita.

## Scroll, periodo inicial, sombra y programas desplegables (04/12/2026)
- Al cerrar un cuadro (equivalencias, optativas…) la lista o la tabla quedan donde estaban: `render()` guarda y restaura la posición de los contenedores con scroll (no aplica a la pantalla de firma del Decano ni a la vista de firma).
- La lista abre en el periodo actual (hoy 2026-2); la opción «Periodo» vacía muestra todos.
- Se quitó la sombra sobre la barra inferior de acciones.
- Configuración: «Programas que puede ver» es una lista desplegable con casillas y «Todos los programas de la facultad».
- PDF: las dos columnas «COD.» (pénsum vigente y cursado) miden lo mismo (34 pt); la celda del escudo del encabezado queda alineada con la primera.
- El grado es opcional al cargar la firma y en los datos del Decano (si el nombre ya trae el grado desde el ingreso). Si se deja vacío, el nombre sale sin grado.

## Botón del correo en Outlook de escritorio (04/12/2026)
- El texto del botón VML salía corrido hacia abajo y cortado. Ahora el texto se ancla arriba con un margen de 5 px dentro de un botón de 42 px de alto, de modo que se ve completo aunque Outlook agregue espacio. No se puede probar Outlook desde el servidor: se verifica con un correo real.

## Certificado de promedio legible (04/12/2026)
- El PROM (certificado con QR) se aplana a una imagen para que no sea editable, pero `pdf.js` lo dibujaba sin las fuentes estándar y las letras salían ilegibles. `promedios/js/lector.js` ahora carga `promedios/vendor/standard_fonts/` al convertir el PDF en imagen. Los certificados ya emitidos con ese defecto quedan como están; hay que volver a generarlos.
- El texto del certificado de Promedios ahora dice «ESTE CERTIFICADO FUE GENERADO Y FIRMADO AUTOMÁTICAMENTE.»
## Firma en negro puro
Al cargar la firma (`procesarFirmaEd`), con «quitar fondo» activo la tinta pasa a negro 100 % (RGB 0,0,0) y el borde conserva su suavidad por transparencia, a hasta 1600×800 px. La forma del trazo no cambia. Las firmas ya guardadas se corrigen al volver a cargarlas.

## Móvil: lista y barra inferior alcanzables
En pantallas ≤760 px `main` es el único que se desplaza (la tarjeta de la lista ya no tiene scroll propio) y deja 96 px libres abajo, para que las últimas filas y la barra de acciones no queden tapadas por el pie del Portal.

## Grado una sola vez
`unirGrado(grado, nombre)` evita repetir el grado cuando el nombre ya lo trae (antes salía «DV DV ERIKA…» en la firma). Se usa en la firma del PDF, el editor de firma y los avisos.

## Descarga en ZIP: el cuadro se cierra solo
Si el ZIP termina sin omitidos, el cuadro «Descargando balances y certificados» se quita enseguida (queda el aviso verde de la barra). Si hubo omitidos, el cuadro queda abierto con «Cerrar» para verlos.

## Observaciones del PDF: seguidas y justificadas
Las observaciones salen en un solo párrafo (sin saltos entre la nota automática y el texto del jefe), justificadas (el último renglón a la izquierda) y con la sangría reducida a ~4,5 pt por lado.

## Observaciones centradas verticalmente
El texto de OBSERVACIONES queda centrado en el alto del cuadro (`yObs` en `balances/pdf.js`), con el mismo margen arriba y abajo.

## Logo del balance y marca de agua
La marca de agua del fondo del PDF es 30 % más grande (centrada igual). El escudo del encabezado mide 20,7 × 32,0 pt y va más a la derecha, centrado en su caja.

## Electivas en un solo cuadro azul
El bloque de electivas/optativas del PDF es un único cuadro azul (la franja de la izquierda y el rótulo «Electivas» van juntos, sin la línea vertical entre ellos), con el rótulo centrado en todo el cuadro.
## Decano: aviso de firma y «Reemplazar firma»
En la ventana del Decano el aviso amarillo «Aún no ha cargado la imagen de su firma» va al final de la lista, justo encima de «Cerrar». Cuando la firma ya está cargada ese lugar muestra «Reemplazar firma». Se quitó el botón «Cargar firma» de la barra de abajo a la derecha.

## Firma obligatoria del Jefe y cuadros de avance
Sin la imagen de la firma cargada, «Firmar como Jefe de Programa» queda deshabilitado (con aviso si se intenta). Los cuadros de avance (firmar en grupo, ZIP, promedios) se quitan solos al terminar sin problemas; si hubo omitidos o avisos quedan abiertos con «Cerrar».

## Decano: zoom con la rueda del mouse
En la vista previa del Decano la rueda acerca (hacia arriba) y aleja (hacia abajo) de a 25 %, entre 50 % y 400 %. Con Shift pulsado la rueda desplaza normalmente.

## La administradora edita sin volver a firmar
Con un balance ya firmado, el botón «Editar» de la administradora lo abre en revisión sin pedir confirmación y sin anular las firmas: cada cambio que guarda conserva la firma del Jefe y la del Decano (solo se actualiza la huella del contenido) y queda anotado en el historial («editó el balance ya firmado»). El Jefe y los demás roles siguen sin poder editar un balance firmado.

## Observaciones: homologaciones del Curso Básico y del Diplomado
Las notas automáticas de OBSERVACIONES ahora dicen, según corresponda: «Homologadas desde el Curso Básico: …» (asignaturas agregadas como homologación con origen «Curso Básico»), «Homologadas desde el Diplomado de Actualización (nota, periodo, acta): …» y la de «Homologaciones (… menos créditos)». Siempre al final de las notas automáticas va el cierre «Las homologaciones fueron aprobadas por el Jefe de Programa.» (si además hay diferencia de créditos: «Las homologaciones, incluida la diferencia en el número de créditos, fueron aprobadas por el Jefe de Programa.»; si solo hay diferencia de créditos queda la frase de siempre).

## Observaciones visibles para el Decano
En la pantalla de firma del Decano, bajo el balance y encima de «Cerrar / Firmar como Decano», aparece el recuadro «Observaciones del balance» con el mismo texto que sale en OBSERVACIONES del PDF (notas automáticas + texto del Jefe de Programa). Solo se muestra si el balance tiene observaciones; si son largas, el recuadro tiene su propio scroll.

## Curso Básico de Comando y «Para revisar» (05/12/2026)
- Al pegar notas del SMA **no se cargan** las materias cuyo nombre sea «Curso Básico de Comando»: se omiten y se avisa; se agregan a mano con «Agregar asignatura». Solo aplica a lo que se pega desde ahora: los balances ya creados quedan como estaban.
- Las asignaturas agregadas a mano se reconocen como del Curso Básico por «Homologada desde el programa: Curso Básico» o, si se agregaron sin ese dato, porque el nombre dice «Curso Básico de Comando». Salen en OBSERVACIONES.
- Si el balance tiene homologaciones, el recuadro de observaciones del Decano sale en amarillo suave con el título «Para revisar antes de firmar».

## Texto de las observaciones de homologación (05/12/2026)
- «El balance contiene asignaturas homologadas con menos créditos que los del plan de estudios (asignaturas).»
- «El balance contiene asignaturas homologadas desde diplomados o cursos (asignaturas).» (Curso Básico y Diplomado juntos; en singular si es una sola).
- Cierre: «Las homologaciones, incluida la diferencia de créditos, fueron aprobadas por el Jefe de Programa.» (sin la parte de créditos si no la hay; en singular si es una).

## Resumen de observaciones para el Decano (05/12/2026)
El recuadro bajo la vista previa del Decano ya no muestra solo el balance abierto: junta las observaciones de **todos** los balances pendientes. Arriba, los totales («Los balances contienen X asignaturas homologadas con menos créditos que las del plan de estudio», «…desde diplomados o cursos»); abajo, una línea por estudiante (al pulsarla se abre ese balance) con sus asignaturas y la observación escrita por el Jefe de Programa. Los balances se revisan en segundo plano (el título dice «revisando N de M…» mientras termina) y el recuadro sale en amarillo «Para revisar antes de firmar» si hay homologaciones. Datos: `res.homol` de `motor.js`.

- Las observaciones se calculan al abrir o descargar, así que se actualizan también en los balances ya firmados; las firmas siguen válidas.

## Observaciones por balance: curso o diplomado exacto (05/12/2026)
En cada balance (PDF) la observación dice de dónde viene cada grupo: «El balance contiene asignaturas homologadas desde el Curso Básico (asignaturas).» y «…desde el Diplomado de Actualización (asignaturas).», más la nota y el acta del Diplomado. La frase genérica «desde diplomados o cursos» queda solo en el resumen del Decano.

## Asignaturas por fuera del SMA (05/12/2026)
Las asignaturas agregadas a mano con tipo «Cargada fuera del SMA» salen en OBSERVACIONES: «El balance contiene asignaturas que están por fuera del SMA (asignaturas).». El resumen del Decano también las cuenta («Los balances contienen X asignaturas por fuera del SMA.») y marca el recuadro «Para revisar».

## Origen de cada asignatura (05/12/2026, opción A)
- «Agregar asignatura»: tanto «Homologación» como «Cargada fuera del SMA» exigen el programa o curso de origen, elegido de la lista (programas del módulo, Curso Básico, Curso Comando). Ya no se ofrece «Otro» (lo ya guardado con «Otro» se conserva). El balance manual completo no lo exige.
- OBSERVACIONES: una frase por origen, también para las de menos créditos y las de fuera del SMA: «…desde el Curso Básico (…)», «…desde el programa de Ingeniería Naval (…)», «…por fuera del SMA, desde el Curso Comando (…)». Las agregadas antes, sin origen, salen sin él.

## Grado académico del origen (05/12/2026)
- Grados: pregrado < especialización < maestría. El **Curso Comando equivale a una especialización**. El **Diplomado** es siempre «Diplomado de Actualización».
- La observación «con menos créditos que los del plan de estudios» sale **solo** si el origen es de un grado inferior al del programa (Especialización → Maestría en Gestión Logística). Un origen del mismo grado o superior, con menos créditos, no genera observación.
- **Corrección (05/12/2026, 07:06):** una especialización sí se puede homologar a una maestría. El **Curso Comando no va en observaciones** (no hay frase de «grado inferior»). El **Curso Básico de Comando** (que es un curso/diplomado) sí: «…desde el Curso Básico de Comando (…)». En la lista de origen la opción se llama «Curso Básico de Comando».
- Curso Básico y las agregadas sin origen no afirman grado.

## Homologación irregular a posgrado (05/12/2026, 07:07)
Pregrado → pregrado se puede (sin observación). Especialización → maestría se puede (el Curso Comando equivale a una especialización y no va en observaciones). **De pregrado, Diplomado o Curso (Curso Básico de Comando) a una especialización o maestría no está prevista**, pero los Jefes de Programa la hacen: sale en OBSERVACIONES «…desde X a un programa de posgrado (…). Esta homologación no está prevista y fue aprobada por el Jefe de Programa.». El resumen del Decano la cuenta en su propia línea.

- En OBSERVACIONES el Curso Básico de Comando se llama siempre solo «Curso Básico» (en la lista de origen del formulario conserva su nombre completo).

## Reglas de homologación (05/12/2026, 07:17)
- «Otro» vuelve en la lista de origen para **escribir el programa a mano**.
- En un posgrado (especialización o maestría) **no se cargan del SMA** notas de un programa de pregrado (p. ej. Ingeniería Naval): se avisa y se agregan manualmente. Solo se bloquea si el encabezado «Programa» del SMA es claramente de pregrado; ante la duda se acepta.
- Las homologaciones irregulares (Curso Básico de Comando siempre; de pregrado, Diplomado o curso a posgrado) dicen solo que se hicieron y **fueron aprobadas por el Jefe de Programa** (sin «no están previstas»).
- **Menos créditos**: siempre va en observaciones, sin importar el nivel; también las que no tienen origen («…homologadas con menos créditos que los del plan de estudios (…)»).
- **Nombre distinto**: si el nombre con que se homologa no se parece al de la asignatura del plan, sale en observaciones («…cuyo nombre no se parece… (plan, homologada por «nombre»)»).

## Promedio ponderado (revisión 05/12/2026)
Promedio = Σ(créditos del plan × NOTA) / Σ créditos, igual que el Excel (`SUMPRODUCT(J,K)/SUM(J)`): la habilitación no entra, entran las asignaturas perdidas, no las ausentes. Se redondea a 3 decimales de forma normal (8,7243 → 8,724; 8,7246 → 8,725), con enteros en `promedioPonderado`; con decimales binarios, 8,724 y 8,725 daban 8,724 en vez de 8,725. Auditado con notas sintéticas en los 13 programas (65 casos, 0 diferencias).

## Pegado del SMA y nombre distinto (05/12/2026, 07:24)
- Al pegar notas del SMA se **exige el cuadro completo desde el inicio**, con el encabezado donde sale el programa: sin él no se carga y se pide copiar todo (regla pedida por la autora; vale también para los pegados adicionales).
- «Nombre distinto» se revisa en las asignaturas agregadas a mano como homologación **y en las que se eligen del SMA con el botón de homologación** (origen manual). Las equivalencias automáticas no se marcan.
- La habilitación nunca entra al promedio (se promedia con la NOTA); hay prueba.

## Confirmación de observaciones al guardar (05/12/2026)
Al pulsar «Guardar balance», si el balance tiene observaciones (automáticas o escritas por el Jefe de Programa), sale un cuadro «Observaciones del balance» con el mismo texto que saldrá en el PDF y los botones «Cancelar» y «Sí, continuar». Cancelar deja al Jefe en la pantalla de revisión sin guardar. Sin observaciones, guarda directo.

## Diplomado de Actualización = validación, no homologación (05/12/2026, 07:31)
El Diplomado de Actualización **valida las asignaturas que el estudiante no vio**; no significa que las haya visto en el diplomado. En OBSERVACIONES: «El balance contiene asignaturas validadas con el Diplomado de Actualización, por no haber sido cursadas por el estudiante (…)», más la nota y el acta. No entra en «homologadas desde…» ni en las irregulares, y el resumen del Decano lo cuenta aparte («asignaturas validadas con el Diplomado de Actualización»). Otros diplomados (los de materias puntuales que se homologan materia a materia) se agregan como homologación con origen «Otro» escrito a mano y salen como «desde el Diplomado en …».
«Nombre distinto» ahora dice «cuya denominación no es similar a la de la asignatura del plan de estudios».

## La aprobación es el botón, no el texto (05/12/2026, 07:32)
Las observaciones ya **no dicen** «fueron aprobadas por el Jefe de Programa» (ni en cada frase ni al cierre). Al guardar, el cuadro «Observaciones del balance» pregunta «¿Aprueba estas observaciones?» con los botones «Cancelar» y «Sí, aprobar observaciones»: esa es la aprobación del Jefe de Programa.

## Modo de pruebas: botones de ensayo (05/12/2026)
- «Crear 5 con observaciones»: 5 balances del mismo programa, cada uno con novedades distintas (Curso Básico con menos créditos, pregrado hacia posgrado, Diplomado de Actualización, fuera del SMA con origen, y varias juntas).
- «Eliminar todos los balances»: borra todos los de la lista, con confirmación. Solo en modo de pruebas.

## Modo de pruebas: copiar balances reales (05/12/2026)
- Se quitaron los botones «Crear 20 balances de prueba» y «Crear 5 con observaciones».
- «Copiar balances reales a pruebas» (solo administradoras, en modo de pruebas): el servidor (`copiarRealesAPruebas` en `api/balances.js`) copia por lotes los balances reales a la carpeta `_PRUEBAS`, sin firmas, sin envío al Decano y sin cédula ni promedio emitido. Los reales no se modifican y los ya copiados se saltan.
- «Eliminar todos los balances» sigue disponible.

## Observaciones aprobadas para firmar (05/12/2026)
- Los balances **nuevos** (marca `obsReq` en el estado) no se pueden firmar mientras tengan observaciones sin aprobar: quedan como «Incompleto» (motivo: faltan aprobar las observaciones) y no aparece la opción de firmar. Se aprueban con «Sí, aprobar observaciones» al guardar; si las observaciones cambian, hay que aprobarlas de nuevo.
- Los balances anteriores no llevan la marca y se firman como siempre. Las copias de balances reales en pruebas sí la llevan.
- El servidor rechaza guardar una firma si el balance trae `obsReq` y `info.obsPend`.
- Formulario «Enviar al Decano»: el campo Grado se ensanchó y su etiqueta quedó en una línea.

## PDF: observaciones largas dentro de la hoja (05/12/2026)
Los renglones de OBSERVACIONES pasados de 3 agrandan el cuadro y bajan las firmas. Antes ese espacio no se reservaba y, con muchas observaciones, el pie quedaba pegado al borde (hasta 4,7 pt) y no salía en la impresión. Ahora `pdf.js` mide los renglones antes de escoger la hoja y reserva el espacio (`extraObsPre`); la tabla se aprieta lo necesario y el pie queda con unos 34 pt de margen.

## Homologaciones, examen de suficiencia y PDF (05/12/2026)
- Observaciones: ya no se nombran las homologadas por origen ni se avisa si la denominación es distinta. Solo sale cuántas son (y cuántas vienen de programas externos a la ENAP) y que «la facultad cuenta con los formatos de homologación para todos los casos». Se mantienen las observaciones de menos créditos, Curso Básico, pregrado a posgrado, Diplomado y fuera del SMA.
- Origen «Programas externos a la ENAP»: nuevo ítem de la lista. Todo origen que no sea un programa de la ENAP (`setProgramasEnap`, desde `programas.js`), Curso Básico, Curso Comando, diplomado o curso cuenta como externo, también en lo ya cargado.
- Tipo «Examen de suficiencia»: nuevo tipo al agregar asignatura (sin origen); sale en observaciones con su número.
- PDF: asterisco antes del pénsum cursado en las homologadas (`*`) y doble asterisco en las de suficiencia (`**`), con su nota debajo del cuadro de observaciones. Los códigos largos (p. ej. POS500360) se achican para caber en su columna.
- Los nombres de asignatura escritos a mano nunca quedan en mayúscula sostenida y se les ponen las tildes (`limpiarNombre`).
- El resumen del Decano cuenta las observaciones reales de cada balance.
- PDF plano: el balance que se descarga (individual, en ZIP y la copia que se guarda al generar promedios) sale como imagen de 220 ppp en un PDF con edición y copia bloqueadas (solo imprimir), como el certificado. La vista previa y la pantalla del Decano siguen en vectorial.
- Cédula: además del botón «Cargar cédula», se puede arrastrar y soltar el PDF o las imágenes (PNG/JPG) sobre la fila del balance; la fila se resalta con borde punteado azul. Solo funciona donde aparece el botón.
- Condiciones de la homologación (al agregar): nota mínima 7,500. En los programas de Ciencias Navales (`cn-navales`, `cn-infanteria`) no se aceptan homologaciones, salvo estudiantes que vienen de comisión: el diálogo muestra la casilla «Estudiante que viene de comisión» y, una vez marcada, el balance queda con `comision: true`. Examen de suficiencia y cargue fuera del SMA no tienen esa restricción.
- Examen de suficiencia: nota mínima 8,000 (Art. 42 lit. c y Art. 49 lit. d); no hay límite de exámenes para oficiales colombianos graduados en escuelas navales extranjeras destinados en comisión de estudios (el Portal no limita el número de ninguna manera). La calificación entra al promedio como Calificación de Suficiencia (Art. 47 lit. e).
- PDF: marcas negras a la derecha de la nota (el número sigue centrado): `*` homologada, `**` examen de suficiencia, `+` cargada por fuera del SMA; cada una con su nota al pie.
- Un balance firmado por el Decano con nombres cortados por el SMA (puntos suspensivos) aparece como «Por completar» y no se puede descargar hasta completarlos; en el ZIP en grupo se omite.
- Inglés: la fila de idiomas toma siempre el nivel más alto (reconoce números y romanos) y se puede cambiar la equivalencia con el selector de la fila.
- PDF: las columnas de código (vigente y cursado) son más anchas (11 y 12 pt) para que códigos como POS500360 se vean con su tamaño normal; el encabezado se alineó con la nueva columna.
- Decano: el panel lateral se llama «Observaciones a revisar» y solo muestra, en amarillo, lo que se revisa (menos créditos, homologadas desde Curso Básico, pregrado, diplomados o cursos a posgrado, Diplomado, fuera del SMA y la observación del Jefe). Al abrir un balance, arriba aparece el detalle de ese balance. Ya no cuenta homologadas ni exámenes de suficiencia.
- Observación de homologaciones que no proceden: desde el Curso Básico (a pregrado o a posgrado) y desde pregrado, diplomados o cursos a posgrado. Sale como «Se homologó… desde X a un programa de pregrado/posgrado, caso en el que no procede la homologación (asignaturas)» y cuenta como observación a revisar del Decano.
- Excel de promedios: con balances seleccionados y todos firmados por el Decano, el botón «Excel (n)» descarga apellidos, nombres, cédula, programa, facultad, periodo de terminación, créditos, promedio (3 decimales), homologadas, observaciones a revisar, fechas de firma, cédula cargada y código del certificado. Mismo formato de las demás descargas Excel (escudo, encabezados azul marino, fila de fuente). ExcelJS se carga desde cdnjs, como en Antigüedades.
- PDF: las notas de las marcas (`*`, `**`, `+`) van en una sola fila bajo el cuadro de observaciones.
- Observaciones: ya no llevan homologadas (conteo ni «formatos de homologación»), exámenes de suficiencia ni asignaturas por fuera del SMA; eso se marca en el PDF con `*`, `**` y `+`. Solo se observa lo que no se puede dejar pasar: menos créditos, homologaciones que no proceden, Diplomado, créditos distintos del plan (MOF114) y la observación del Jefe.
- Balances incompletos (falta una materia, nombres cortados, etc.): al Decano no se le deja firmarlos (casilla bloqueada y aviso con el motivo) y no se pueden descargar (individual, ZIP ni desde el editor) hasta que el Jefe los cuadre. Si el balance se firmó y luego cambió, al intentar descargar se vuelve a evaluar, se bloquea y la fila queda como «Por completar» con el motivo.
- PDF: si ni en Oficio cabe el balance, primero se achican los dos espacios en blanco del encabezado (de 6 a 2,2 pt) antes de apretar los renglones de la tabla. No se toca la altura del título.
- Equivalencias recordadas: lo que el Jefe cruza a mano (fila del pénsum ↔ materia del SMA) se guarda por programa (`_equivalencias.json` en el servidor) y se aplica solo en los demás balances de ese programa, con la etiqueta «equivalencia recordada». «Quitar equiv.» la deshace solo para ese estudiante. Las homologaciones y materias agregadas a mano no se recuerdan.

## Descarga sin cédula (05/12/2026)
Sin la cédula cargada no se descarga el ZIP (ni individual ni en grupo): el botón queda deshabilitado y, si se intenta, el estudiante se omite («falta cargar la cédula»). Solo la administradora puede descargar sin cédula (sale solo el balance).

## Logo angosto y QR de validación en el PDF (05/12/2026)
La celda del logo mide 46 pt (antes 58) y el título se centra en el resto. Las dos firmas van juntas a la izquierda y, a la derecha, un QR pequeño con «Validar balance» y un código. `pdf.js` lo dibuja si recibe `validacion: { QR, enlace, codigo }`; **todavía no se pasa desde `index.html`** porque falta la página y el servicio que validen ese código.
- Cédula (05/12/2026): si el número leído se parece al del balance (mismo largo y 3 cifras distintas o menos) no es error: se le pide al Jefe que escriba el número y queda guardado en la cédula (`numero`), que el certificado usa sobre la lectura automática. Si el número es de otra persona (muy distinto o con otro nombre) sigue siendo «La cédula no corresponde».
- Descarga/firma de un balance al que solo le faltan nombres cortados por el SMA: el aviso dice «deben completarse N nombres cortados» con los nombres, en vez de «faltan 0».
- Desde el 05/12/2026, al corregir un nombre cortado por el SMA desaparece el botón «Editar» de esa fila (solo reaparece si el nombre vuelve a quedar truncado). Las materias con créditos editables (MOF114) lo conservan.

## Ajustar firmas después de firmar (05/12/2026)
Solo la administradora: en la vista del balance firmado aparece «Ajustar firmas» con tamaño (−/+, 40 % a 250 %), mover (←↑↓→) y Restablecer, para la firma del Jefe y la del Decano. Se guarda en `firmasAjuste` del balance, fuera de la huella: no anula firmas y el PDF (vista, descarga y ZIP) usa esa posición.

## Orden de las observaciones (05/12/2026)
1) Homologadas desde programas externos a la ENAP (solo si las hay, siempre primero); 2) homologadas desde programas inferiores, Curso Básico o diplomados (y la validación del Diplomado de Actualización); 3) asignaturas con menos créditos que el plan; al final, si hubo alguna de las anteriores: «Los ajustes fueron validados por el Jefe de Programa.» Después de ese bloque van, como antes, las notas de vigencia o de requisitos cumplidos.

## Observaciones largas: segunda página (05/12/2026)
Las observaciones ya no se cortan a 7 renglones. Si no caben en una sola hoja Oficio ni con los espacios del encabezado al mínimo y los renglones apretados hasta 9,6 pt, la primera página queda con la tabla y la franja de totales ("Página 1 de 2") y el cuadro de OBSERVACIONES, las notas de marcas, las firmas y el QR pasan a la segunda; las dos hojas son tamaño Carta, nunca Oficio ("Página 2 de 2", con la caja del título repetida). La vista previa muestra todas las páginas y el panel del Decano muestra todo en una sola hoja larga (las páginas una debajo de otra), que luego se reorganiza a Carta u Oficio al descargar. La frase «no procede la homologación» ya no se escribe: solo se dice de dónde se homologó. El cierre es «Los ajustes fueron validados por el Jefe de Programa.»

Las notas de marcas (*, **, +) llevan entre paréntesis cuántas asignaturas tienen cada una, p. ej. «* Asignatura homologada. (3)».

Firmas separadas: Jefe a la izquierda y Decano a la derecha, con el QR de validación centrado entre las dos (05/12/2026).

## Verificación del QR del balance (05/12/2026): el QR y el código solo se muestran al Jefe cuando el Decano ya firmó (el Decano lo ve antes de firmar). Los balances firmados por el Decano que no quedaron en el registro de verificación se registran solos, hasta 12 por vez, al abrir la lista de balances.
## Verificación del QR del balance (05/12/2026)
El código BA-AAAA-XXXXXX sale de `BalanceMotor.codigoValidacion` (programa, cédula y huella del contenido), así el Decano ve el QR antes de firmar. El QR aparece cuando el Jefe firma. Al firmar el Decano, el servidor registra el código en `_validaciones.json`. La consulta pública es `GET /api/balances?verificar=BA-...` (nombre, cédula parcial, programa y firmas) y la página `/verificar?balance=BA-...` la muestra. Si el contenido cambia, cambia el código; el registro solo existe para balances firmados por ambos. Firmas: Jefe a la izquierda, QR al centro, Decano a la derecha.

Estado en una sola línea (columna más ancha, sin partir «Aprobada - Homologada»). Las electivas se ordenan siempre I, II, III por el número romano del nombre (05/12/2026).

Una materia del SMA que se vincula a mano a otra fila es homologada solo si se cursó en otro programa (el programa del encabezado del SMA contra el del balance); si es el mismo programa, aunque haya cambiado el código, se cuenta como cursada normal. Sin dato de programa se compara el nombre (05/12/2026).

Equivalencia no es homologación: equivalencia = mismo programa con otro código; homologación = viene de otro programa. En CCP (Administración, Administración Marítima, Ingeniería Electrónica, Ingeniería Naval y Oceanografía Física) las materias que vienen de Ciencias no cuentan como homologadas ni llevan asterisco (05/12/2026).

QR del balance: si debajo de las firmas sobra hoja (balance corto, Carta) va abajo a la izquierda con la leyenda a su derecha («Este balance fue creado automáticamente en el Portal Estadístico…»), como en los certificados; si no sobra (Oficio lleno o dos hojas) va al centro entre las firmas (05/12/2026).

«Homologada desde» ofrece: Básico (guarda «Curso Básico de Comando»), Especialización, Otra maestría, CCP y Programa externo a la ENAP, en una sola línea; lo ya guardado con otro origen se conserva. En observaciones salen como «el Curso Básico», «una especialización», «otra maestría» y «el CCP» (05/12/2026).

El certificado de promedio sale como imagen (sin texto editable) y además cifrado con permisos de solo impresión, igual que el balance y los certificados de Promedios (05/12/2026).
La lista de balances (Jefe) y la de pendientes del Decano van siempre en orden alfabético: apellidos y luego nombres, sin distinguir tildes ni mayúsculas (05/12/2026).

Lista de balances: el cuadro de la derecha es más ancho y cada fila muestra la fecha del último estado (firma del Decano, firma del Jefe, envío al Decano o última vez que se guardó/completó); al pasar el mouse dice qué estado y la hora (05/12/2026).

Excel de balances firmados (05/12/2026): congelado hasta la fila 5 y sin columnas fijas; escudo un poco más a la derecha; sin las columnas «Observaciones a revisar», fechas de firma y «Cédula cargada»; «Código del certificado» va justo después de N°; los créditos no pasan del total del programa (p. ej. Administración 133); la cédula es la de la cédula cargada si el SMA trae otro número (misma regla del certificado).

Créditos de más (05/12/2026): un balance que pasa de los créditos del programa (Administración = 133) queda «Incompleto» con el motivo «créditos de más: 134 de 133 del programa» y no se puede firmar hasta que el Jefe lo corrija. Solo la Maestría en Oceanografía acepta 57 o 58; los demás programas deben quedar exactos.

Excel de balances firmados (05/12/2026): se leen 5 balances a la vez en vez de uno por uno, y por eso se demora menos; la cédula cargada de cada estudiante se consulta para poner la cédula correcta.

El Excel de balances firmados se llama «Reporte Balances y Promedios.xlsx» (05/12/2026).

Excel de balances firmados: siempre ordenado por programa (en el orden de la lista del módulo) y luego por apellidos y nombres (05/12/2026).
Tabla de revisión: el chip de estado va en una línea con puntos suspensivos y, al pasar el mouse, dice de dónde viene (p. ej. «Homologada desde Curso Básico»); créditos, nota y habilitación más angostas; los botones de las filas son solo «Cambiar» y «Quitar» (05/12/2026).

Tabla de revisión: el botón «Equivalencia» ahora dice «Equiv.» (con tooltip) y las columnas Créd/Nota/Hab son un poco más anchas (05/12/2026).

Columna de acciones de la tabla de revisión: los botones bajan a otra línea si no caben, en vez de montarse sobre el estado (05/12/2026).

Tabla de revisión: todo en una sola línea; los botones no bajan y el estado se recorta con puntos suspensivos (tooltip con el texto completo); columna de acciones 19 % (05/12/2026).

QR entre las firmas: el final de su texto (el código) queda a la altura de «Firmado electrónicamente» (05/12/2026).

Observaciones: la frase de cierre ahora dice «El balance académico, junto con sus ajustes, fue revisado y validado por el Jefe de Programa.» ; sale en todos los balances, también en los ya creados (sin ajustes dice «El balance académico fue revisado y validado por el Jefe de Programa.»), para dejar constancia de que el Jefe responde por todo (05/12/2026).

La constancia de observaciones incluye el plan de estudios: con ajustes dice «El balance académico, junto con el plan de estudios y sus ajustes, fue revisado y validado por el Jefe de Programa.»; sin ajustes, «El balance académico, junto con el plan de estudios, fue revisado y validado por el Jefe de Programa.» (05/12/2026).

Nota al generar el balance (05/12/2026): al abrir un balance recién creado sale un cuadro («Nota importante») que el Jefe debe aceptar: debe revisar la reforma vigente y que las asignaturas y los créditos correspondan; además aclara que la aplicación es una ayuda para la generación y que cualquier inconsistencia en la malla académica debe informarse a Estadística. Sale una vez por balance abierto; la marca `revisarPlan` se quita al guardar.

Origen de la homologación (05/12/2026): el chip de estado de una asignatura homologada ahora dice de dónde viene («Aprobada - Homologada desde Básico»; otros orígenes: Especialización, Otra maestría, CCP, Programa externo). Si no cabe, se corta con puntos suspensivos y el tooltip muestra el texto completo. La columna Estado se ensanchó (26 
Origen de la homologación (05/12/2026): el chip de estado de una asignatura homologada dice de dónde viene («Aprobada - Homologada desde Básico»). Si no cabe se corta con puntos suspensivos y el tooltip muestra el texto completo; la columna Estado se ensanchó.

Observaciones vs. pie del PDF (05/12/2026): la frase «Se homologó/homologaron… con un número de créditos inferior» solo cuenta asignaturas con la marca de homologada (las del pie «* Asignatura homologada»). Las que tienen menos créditos pero entraron por equivalencia o código editado salen como «Se registró/registraron… por equivalencia…», para que ambos conteos cuadren.
Ajuste de firmas con el mouse (05/12/2026): en la vista previa, la administradora ve cada firma ya puesta con un marco; se arrastra para moverla y se cambia el tamaño desde las esquinas (también flechas del teclado y los botones de la barra). El ajuste se guarda POR PROGRAMA (`_ajustes.json` → `firmasProg`, acciones `ajusteFirmas` y `guardarAjusteFirmas`, solo administradora) y vale para todos los balances de ese programa, firmados o no; el ajuste que un balance traía por su cuenta se descarta al ajustar. Con varias páginas la vista previa no ofrece el arrastre (quedan los botones).

Asignatura dirigida (05/12/2026): nuevo tipo en «Agregar asignatura manualmente» (junto a «Cargue fuera del SMA», que no cambia). Pide el programa en el que el estudiante vio la asignatura (texto libre, obligatorio) y se guarda en `desde` con `tipo: 'dirigida'`. En el PDF se marca con `#` a la derecha de la nota y lleva su nota al pie con el programa: «# Asignatura dirigida (Programa). (n)»; en la lista el chip dice «Aprobada - Asignatura dirigida · Programa». No entra en observaciones ni se toma como homologada ni como del Curso Básico.

Firmas (05/12/2026): se quitó la barra «Ajustar firmas» con botones de tamaño y mover; el ajuste es solo directo en la vista previa (arrastrar, esquinas, flechas del teclado; doble clic sobre la firma la devuelve a su lugar de plantilla).

Tabla de revisión (05/12/2026): las columnas Pénsum vigente y Pénsum cursado son más anchas y Estado más angosta (19 %); las reglas de la columna Estado y de los nombres ahora van por clase (`.est`, `.nomv`, `.nomc`) y no por posición, porque en las filas de electivas la celda «Añadir» ocupa dos columnas y el estado salía corrido respecto a las demás filas.

Firmas (05/12/2026): el ajuste con el mouse se puede cambiar cuantas veces se quiera y solo se guarda (por programa) al pulsar «Atrás» o «Reiniciar»; mientras tanto vale en la vista previa.

Chip de origen (05/12/2026): ya no se muestra la etiqueta «equivalencia recordada» junto al estado (la equivalencia sigue aplicándose igual; solo se quita el rótulo).

Maestría en Gestión Logística (05/12/2026): toda materia cursada en la Especialización en (Gestión) Logística y cruzada por código o por equivalencia automática sale como homologada (asterisco, chip «Homologada desde Especialización» y conteo en el pie). Solo aplica a esa pareja de programas. Las materias que no tienen fila en la plantilla del repo (plan anterior) no aparecen en el balance: depende de adoptar la plantilla nueva de la Maestría.

Título del pénsum (05/12/2026): cuando el balance usa una reforma de pénsum (no la vigente), la columna «Pénsum vigente» del PDF y de la tabla de revisión lleva el nombre de la reforma («REFORMA PÉNSUM 2023»); si el nombre no trae la palabra «pénsum» se antepone («PÉNSUM 2021-1»). Con el pénsum vigente sigue diciendo «Pénsum vigente».

Título del pénsum (05/12/2026, ajuste): la columna dice «PÉNSUM 2025-2» (el año de la reforma, sin «reforma» ni «vigente»); solo si el programa no tiene reforma escrita dice «PÉNSUM VIGENTE». Reformas escritas (`vigenteNombre` en `programas.js`): Ciencias Navales Navales 2024-1, Infantería de Marina 2024-2, Ing. Electrónica 2021-1, Ing. Naval 2025-1, Ciencias Náuticas Puente 2025-2, Ciencias Náuticas Máquinas 2025-1, Oceanografía Física 2022-1, Maestría en Ing. Naval 2025-2.
Encabezado del PDF (05/12/2026): «Nombres y apellidos» y «Fecha elaboración» bajan 1,3 pt; «Programa académico» y «Periodo de terminación» suben 1,3 pt.

Franja de totales del PDF (05/12/2026): «Total créditos aprobados» baja 1,3 pt y «Promedio ponderado acumulado» sube 1,3 pt (etiqueta y valor).

Lista de balances (05/12/2026): todo balance firmado (por el Jefe o el Decano) al que le falte información sale como «Por completar» (antes solo si lo había firmado el Decano) y tiene su propio filtro.

Encabezado del PDF (05/12/2026): se quitó la línea entre «Nombres y apellidos» y «Programa académico», y el nombre y el programa van pegados a los dos puntos de su etiqueta.
Decano encargado (05/12/2026): los balances firmados por CF Yecson Omar Rico Granados siempre salen como «Decano Facultad de Administración (E)», también los ya firmados al regenerar el PDF.
Observaciones (05/12/2026): en la frase de «número de créditos inferior» cada asignatura lleva al final de su nombre los créditos originales, p. ej. «(Gerencia de Mercadeo: 2 créditos)».

Encabezado del PDF (05/12/2026): también se quitó la línea entre «Fecha elaboración» y «Periodo de terminación».

Programa de origen por periodo (05/12/2026): si un SMA trae varios programas del estudiante (p. ej. Especialización y Maestría), cada materia toma el programa de su periodo («2026 - 1 - MAESTRIA GESTION LOGISTICA 16 COHORTE») cuando difiere en nivel de la línea «Programa»; antes toda la historia quedaba con el programa de la última línea y la Maestría salía toda homologada desde la Especialización. Además «Maestría en Gestión Logística» y «MAESTRIA GESTION LOGISTICA» se reconocen como el mismo programa.

Programa por periodo (05/12/2026, ajuste): también se reconoce «ESP. LOG-2021 I COHORTE» y «ESPECIALIZACION LOGISTICA-2021 II COHORTE» como Especialización en Logística.

Descarga desde lo guardado (05/12/2026): cuando el balance ya tiene el promedio generado, el Jefe de Programa recibe el balance y el certificado guardados en OneDrive (Promedios Académicos/_Sistema/Originales y la carpeta del estudiante) y no se generan de nuevo, así que no cambian si cambia el formato. La administradora sigue generando el PDF al día. Si el guardado no se encuentra o falla, se genera como antes. El promedio se genera solo cuando se carga la cédula con el Decano ya firmado; si la cédula se cargó antes de la firma del Decano, se genera con el botón «Generar promedios».

### Regenerar balances firmados (05/12/2026)
Botón de administradora «Regenerar firmados» en la lista: vuelve a generar con las reglas vigentes el PDF de cada balance firmado con promedio emitido y lo reemplaza en `_Sistema/Originales/<código>/balance.pdf` y en la carpeta del estudiante (`promedios.js`, acción `reemplazar-balance`, solo Estadística). La firma y el código QR no cambian: la huella depende de los datos del estudiante, no de las reglas de cálculo. Los no firmados no necesitan regenerarse: se calculan al abrirlos. El certificado de promedio no se regenera.

### Configuración de cuentas en tabla (05/12/2026)
La configuración de cuentas pasó de tarjetas a una tabla de una línea por persona (correo, facultad, programas con «+N»). Buscador y «+ Agregar» arriba; lápiz abre un cuadro con correo, facultad y programas en lista desplegable con casillas; la X quita la cuenta (se guarda con «Guardar cambios»). Botones bajos y azules.

### Excel del reporte: filas 1 a 5 bloqueadas (05/12/2026)
El Excel «Reporte Balances y Promedios» protege la hoja sin contraseña: las filas 1 a 5 (escudo, título y datos de descarga) no se pueden seleccionar ni editar; desde la fila 6 todo sigue libre, y el filtro, el orden y el ancho de columnas funcionan. Quien quiera editar esas filas puede quitar la protección (Revisar > Desproteger hoja), sin contraseña.
Ancho automático (05/12/2026): en ese Excel, las columnas de texto se ajustan al texto más largo (mínimo 12, máximo 70); ver la nota siguiente para los pares de igual ancho.
Excel del reporte (05/12/2026): solo incluye los balances completos (firmados por el Decano y con la cédula cargada o promedio generado); los demás se omiten y el aviso final dice cuántos. Apellidos y nombres tienen el mismo ancho, y programa académico y facultad también (el del texto más largo de cada pareja).
### Sin «Fecha elaboración» (05/12/2026)
El encabezado del PDF ya no lleva la línea «Fecha elaboración»; el periodo de terminación pasa a la altura del nombre.

### Zoom de la vista previa del Decano sigue al cursor (05/12/2026)
Al acercar o alejar con la rueda, el punto que está bajo el cursor se mantiene bajo el cursor (antes la vista volvía arriba o al centro). Con los botones − / + el zoom se hace sobre el centro de la vista.

### Observación del PDF sin «en el Portal» (05/12/2026)
La frase del PDF queda «…fue revisado y validado por el Jefe de Programa <programa> - <nombre de quien valida>.»: se quitó solo el texto «en el Portal de Servicios Digitales de la Oficina de Estadística»; el nombre de quien valida se mantiene.

### Se restituye «Fecha elaboración» en el PDF (05/12/2026)
La línea «Fecha elaboración» vuelve al encabezado del PDF (fecha del día en que se genera), con el periodo de terminación debajo, como antes del cambio del #1476.

### Nombre de quien valida en el PDF (05/12/2026)
Solo el grado (CF, TN, DV, etc.) va en mayúscula; si quien valida no tiene grado, su nombre se capitaliza (Beyty Camargo Martinez), no «BEYTY».

### Firmas más cerca del QR (05/12/2026)
En el PDF, la firma del Jefe de Programa y la del Decano se acercaron unos 35 puntos al QR de validación (centros en x = 190 y 422, antes 155 y 457). Se mueven juntos firma, línea, nombre y cargo.
### Observaciones: el cuadro solo sale si hay distintas (05/12/2026)
Al guardar, el cuadro «Observaciones del balance» ya no sale cuando la única observación es la frase habitual de validación del Jefe de Programa; solo aparece si hay observaciones distintas (homologaciones, créditos menores, ajustes, texto del Jefe). Si no sale, la aprobación de observaciones se da por hecha.

### Asignaturas con nota no superan las del pénsum por electivas de más (05/12/2026)
El contador «Asignaturas con nota» ya no cuenta más electivas que las que trae la plantilla del bloque (ej. Ciencias Navales: 61 asignaturas, 121 créditos). Si el estudiante cursó una electiva extra para completar créditos, esta sigue sumando créditos y apareciendo en el balance, pero no sube el conteo de asignaturas.

### Descarga más rápida (05/12/2026)
En la descarga en ZIP, el balance y el certificado de cada estudiante se generan al mismo tiempo (antes uno tras otro). Para la administradora siempre se generan de nuevo con las reglas vigentes, por eso tarda más que para los demás usuarios, que reciben el PDF guardado.

### Lista de balances por facultad, estado y alfabético (05/12/2026)
La lista de balances guardados se ordena primero por facultad (las que no tienen facultad definida, al final), luego por estado (Por completar, Incompleto, Listo para firmar, Firmado Jefe, Enviado a Decano, Firmado Decano, Completo) y dentro de cada estado alfabéticamente por apellidos y nombres.

### Lista por secciones de facultad con orden por título (05/12/2026)
La lista de balances guardados se agrupa en secciones por facultad (título con el total de balances; «Sin facultad definida» al final). Arriba de la lista están los títulos Estudiante, Programa, Estado y Fecha: al pulsar uno se ordena cada sección por ese criterio, y otro clic invierte el orden (▲/▼). Por defecto, por estado y luego alfabético. Reemplaza el orden fijo anterior.

### Ajustes para el celular y siglas de grado (06/12/2026)
- Siglas de grado DO, DR y DRA van en mayúscula en el nombre de quien valida (observación del PDF).
- Lista de balances en el celular: los iconos de acción van en una sola línea.
- Revisión de un balance en el celular: el chip del programa va en la misma fila que «Todas / Pendientes»; la tabla de materias tiene ancho completo (980 px) y se desplaza hacia la derecha en vez de apiñarse; se agregó margen inferior para ver el final de la página.

### Observación de créditos menores: materia cursada (06/12/2026)
En la observación «Se registró una asignatura por equivalencia con un número de créditos inferior al establecido…» ahora aparece la materia cursada con los créditos cursados y los del plan (ej. «Ética y Responsabilidad Social Empresarial: 1 crédito frente a los 2 del plan»), no el nombre de la materia del plan. Aplica a todos los casos.

### Grados civiles en el nombre de quien valida (06/12/2026)
En la observación del PDF, la primera palabra va en mayúscula solo si es un grado de la lista. Grados civiles: DO, OD, DV, PD (también DR y DRA), a veces con número (DO1, PD 2: el número se respeta). Si la primera palabra es un nombre (la persona no tiene grado), se capitaliza como el resto.

### Más grados militares (06/12/2026)
Se agregaron TK, S1, S2 y S3 (SV ya estaba) a la lista de grados que van en mayúscula en el nombre de quien valida.

### Grados sugeridos en el cuadro de firmas (06/12/2026)
Los campos «Grado» (cuadro de firmas y edición de firmante) ofrecen una lista de sugerencias: CN, CF, CC, TN, TF, TK, TCCIM, MYCIM, TECIM, STCIM, SP, S2, S3, PD, OD, DO, DV, DC. El campo sigue siendo opcional y también se puede escribir otro grado. TCCIM, MYCIM, TECIM, STCIM y DC se agregaron a los grados que van en mayúscula en la observación del PDF.

### Vista previa en el celular (06/12/2026)
En el celular la hoja de la vista previa se dibuja con un ancho legible (860 px) dentro de un recuadro del alto de la pantalla que se recorre con el dedo en ambos sentidos, para no tener que ampliar toda la página (al ampliarla se veía solo un pedazo y quedaba en blanco el resto).

### Arreglo de la vista previa (06/12/2026)
El cambio de la vista previa para el celular (#1485) dejó un comentario en la misma línea que definía v0 y la vista previa mostraba «Can't find variable: v0». Se movió el comentario y la vista previa vuelve a dibujarse.

### Lista en el celular: filtros en dos líneas, estado y fecha junto al nombre, más ancho (06/12/2026)
- Encabezado de la lista en dos líneas: arriba título, «Regenerar firmados» y los dos iconos; abajo los filtros de estado, periodo y programa (se oculta el texto «N seleccionados»; los botones de abajo ya muestran la cantidad).
- Cada fila: nombre y programa a la izquierda, el estado al lado y la fecha debajo del estado; todos los botones juntos en la línea de abajo.
- Se redujeron los márgenes laterales para usar más ancho de pantalla.
- Margen inferior de 200 px y barra de acciones 12 px por encima del borde, para ver completo el final de la lista.

### La barra de acciones ya no tapa la lista en el celular (06/12/2026)
En el celular, la barra Excel / Descargar en ZIP / Enviar al Decano / Firmar queda al final de la lista, sin flotar encima de las filas (antes tapaba los botones de las últimas filas visibles).

### La administradora no firma documentos reales (06/12/2026)
Pedido expreso de la autora: la administradora no puede firmar como Jefe de Programa ni como Decano documentos reales; solo en modo de pruebas.
- Navegador: «Firmar como Jefe», firmar en grupo y firmar como Decano muestran un aviso si la administradora está fuera del modo de pruebas.
- Servidor (api/balances.js): `guardarBalance` rechaza (403) una firma nueva del Jefe puesta por una administradora fuera de pruebas (se permite guardar un balance cuya firma ya estaba puesta, p. ej. «Regenerar firmados»); `firmarDecano` rechaza (403) a una administradora fuera de pruebas.

### Quitar las firmas que la administradora puso por error (06/12/2026)
Botón «Quitar mis firmas» (solo administradora, fuera del modo de pruebas). Busca los balances cuya firma de Jefe tiene el correo de la administradora, muestra cuántos son y, al confirmar, borra esa firma: el balance vuelve a «borrador» y se anula el envío al Decano. No toca los firmados por Jefes de Programa ni los ya firmados por el Decano (los lista como omitidos). Acción del servidor: `quitarFirmasAdmin`. Después hay que regenerar los PDF/ZIP de esos balances cuando el Jefe los firme.

### Lista: filtros legibles e iconos del mismo tamaño (06/12/2026)
Los filtros de la lista dicen «Estado», «Periodo» y «Programa» y se leen completos en el celular; los iconos de descargar, ver, editar y eliminar de cada fila miden igual (38 × 34 px).

En el celular los iconos de la fila suben un poco (menos espacio entre la fecha y los botones).
Botones de fila más pequeños (34 × 28 px), X centrada (ahora es un icono) y fecha más cerca del estado.

### Asignaturas en Title Case y filtro de estado (06/12/2026)
- El motor pasa a Title Case todo nombre de asignatura que llegue en mayúscula sostenida (pénsum, catálogo o SMA), p. ej. «Logística Aplicada».
- El filtro de estado de la lista ya no se encoge en el celular hasta quedar solo con las flechas (ancho mínimo 92 px).

### Varios estados a la vez en el filtro (06/12/2026)
El filtro de estado de la lista es un desplegable con casillas: se pueden elegir varios estados al tiempo; muestra «N estados», se cierra al pulsar fuera y tiene «Quitar filtro».

### Fila de la lista en el celular y «Quitar mis firmas» (06/12/2026)
- Fila: nombre y programa a la izquierda, iconos a la derecha; debajo, el estado (junto a «Cambiar cédula» si lo hay) y la fecha bajo los iconos, alineada con el estado.
- «Quitar mis firmas» se ve siempre para la administradora; en modo de pruebas avisa que hay que apagarlo.
- Cabecera del Portal en el celular: sin botón actualizar y con el nombre de quien ingresó, en dorado, bajo el título.
- En el celular solo salen los iconos de fila disponibles; los desactivados se ocultan.

### Confirmación al firmar y alineación de la fila (06/12/2026)
- Toda firma (Jefe individual, en grupo, «Firmar todos» y Decano) abre antes un cuadro de confirmación.
- En la fila del celular el estado, la fecha y «Cambiar cédula» quedan alineados al centro de su línea.

### Pasaportes y «Quitar mis firmas» por tandas (06/12/2026)
- «Cargar cédula» acepta cédula o pasaporte, y solo esos. El pasaporte se lee por la zona de lectura mecánica (P<PAÍS…); se verifica por el número y por el nombre contra el balance. El certificado dice «pasaporte No. …» y el número va alfanumérico (api/promedios.js acepta letras).
- «Quitar mis firmas» revisaba los balances uno por uno y fallaba con «Load failed» por tiempo: ahora lee en paralelo y quita de 10 en 10 hasta terminar.

### Desplegable de estados completo y con la misma letra (06/12/2026)
El desplegable de estados sale como hoja al final de la página en el celular (ninguna tarjeta lo recorta), muestra los siete estados con «Quitar filtro» y «Listo», y el botón usa la letra de los filtros vecinos.

### «Atrás» vuelve al mismo sitio de la lista (06/12/2026)
Al salir de la lista (vista previa, revisión, firmas) se recuerda hasta dónde estaba desplazada; al volver con «Atrás» queda exactamente ahí en lugar de subir al principio.

### Observación del PDF: «Jefe de Programa de …» (06/12/2026)
La observación dice «…validado por el Jefe de Programa de Administración Marítima - DV NOMBRE.» (antes sin el «de»).

### Vista previa en el celular: hoja completa (06/12/2026)
En el celular la vista previa muestra la hoja completa ajustada al ancho de la pantalla (antes salía cortada y con desplazamiento lateral). Se dibuja con más resolución para poder acercar con los dedos.

### La validación del Jefe va siempre al final de las observaciones (06/12/2026)
En el PDF, en la pantalla y en el cuadro de aprobación, la frase «…revisado y validado por el Jefe de Programa de X - NOMBRE.» sale siempre última, después de lo que escriba el Jefe. Cambiar el orden no pide aprobar de nuevo las observaciones ya aprobadas.

### El Jefe del balance sin firmar es quien lo generó (06/12/2026)
En un balance sin firmar, el nombre del Jefe de Programa que sale al pie (PDF, vista previa y tarjeta de firmantes) es el de quien lo generó (primer registro de la bitácora) y no el de quien lo abre. El grado se toma del que el creador tenía al guardar. Si no se puede saber quién lo generó, sale el de quien lo abre. Al firmar vale el nombre de quien firma.

### Curso Básico no se carga pegando; Maestría en Logística (06/12/2026)
Al pegar el SMA, las filas del Curso Básico se reconocen por el nombre de la materia o porque el periodo (o la línea «Programa») dice Curso Básico. Al pegar sale un aviso: no es permitido, se incluyen como homologaciones («Agregar asignatura» → Homologada desde Básico) y aparecen en las observaciones. Esas filas no se cargan; el resto del historial sí. Aplica al crear el balance y al agregar notas.
En la Maestría en Gestión Logística, toda asignatura que viene de la Especialización en Logística (por código, equivalencia, nombre u optativa) se carga y se marca como homologación.

### «Homologada desde» con todos los programas (06/12/2026)
En «Agregar asignatura» → Homologación, Tipo y «Homologada desde» van en la misma línea, del mismo ancho. «Homologada desde» lista: Curso Básico, El mismo programa (el del balance), todos los programas de la ENAP, CCP y Programa externo a la ENAP. Con «Programa externo» se piden el nombre del programa y la universidad (se guardan como «Programa externo a la ENAP: programa - universidad»). Con «El mismo programa» se pide explicar el porqué (obligatorio; queda en la asignatura y en el historial del balance). La nota de homologaciones añade que cada una debe tener su formato de homologación.

### Diálogo «Agregar asignatura manualmente» más limpio (06/12/2026)
Se quitó el texto bajo el título (incluido «Se aplicará a…»). Arriba va «Todos los campos son obligatorios» y la nota de homologaciones («Se admite cada asignatura…»), antes de los campos.

### Lo que genera la administradora sale a nombre del Jefe del programa (06/12/2026)
Nada sale a nombre de la administradora: en un balance creado por ella el Jefe de Programa que aparece (firma, vista previa, PDF y observaciones) es el del programa; su historial dice «Administradora», sin su nombre. El nombre del Jefe se toma de Microsoft la primera vez que entra al módulo y se guarda en `_jefes.json`; mientras ese Jefe no haya entrado, el nombre queda en blanco (nunca el de la administradora). Si un programa tiene varios Jefes, sale el primero que entró; al abrirlo un Jefe del programa, firma él con su nombre. El grado del Jefe sale si ya quedó guardado en el balance.

### Origen solo con los programas cargados (06/12/2026)
En «Cargue fuera del SMA» (Origen) y «Asignatura dirigida» (Programa en el que se vio) la lista solo trae los programas cuyas notas están cargadas en el balance (los del SMA pegado, por programa o por periodo) más el propio programa. Homologación sigue con todos los programas.

### Diálogo de asignatura manual: orígenes, motivo y asteriscos (06/12/2026)
Cargue fuera del SMA: «Programa de origen» (solo programas cargados) y un cuadro obligatorio «¿Por qué no está en el SMA?» (queda en la asignatura y en el historial). Homologación: se quitó «El mismo programa» (el propio programa sale con su nombre en la lista; si se elige, se pide el porqué) y Curso Básico va de último. Los campos obligatorios llevan asterisco y al pie sale «* Campo obligatorio» (se quitó «Todos los campos son obligatorios»).

### Formato de homologación en observaciones (06/12/2026)
Si el balance tiene al menos una asignatura homologada, las observaciones dicen «La Facultad cuenta con el formato de homologación de cada caso.» (antes de la constancia del Jefe, que sigue de última). La nota del diálogo de homologación lo avisa. Sin homologaciones no sale.

### Orden de «Homologada desde», Curso Comando y confirmación (06/12/2026)
«Homologada desde» sale en este orden: Ciencias Navales, Infantería, Mercantes, Administración, Administración Marítima, Ingeniería Electrónica, Ingeniería Naval, Oceanografía Física, especializaciones, Curso Comando, maestrías, CCP, Curso Básico y Programa externo a la ENAP. Al elegir Curso Básico, o un programa de nivel inferior (pregrado) para un posgrado, el diálogo avisa que quedará como anotación en las observaciones y, al pulsar «Agregar», pide confirmar.

### Cuadro de homologación fuera de lo previsto (06/12/2026)
Al guardar una homologación desde el Curso Básico o de un programa de pregrado a un posgrado sale el cuadro «Homologación fuera de lo previsto en el Reglamento Académico»: cita el Artículo 61 (Resolución 0182 de 2024: las homologaciones son para asignaturas de programas académicos formales de educación superior, según el nivel del programa), pregunta si después del análisis desea incluir la materia y trae los botones Cancelar y «Sí, acepto incluirla». Queda como anotación en las observaciones.

### Lista «Homologada desde» sin CCP (06/12/2026)
Se quita «CCP» de la lista. El orden termina en maestrías, Curso Básico, Curso Comando y Programa externo a la ENAP. El Curso Comando no genera observación porque equivale a una especialización. El ejemplo del motivo de «Cargue fuera del SMA» es «No están registradas las notas en el SMA».

### Nombre de la Especialización en Logística (06/12/2026)
El programa se muestra como «Especialización en Logística» (antes «Especialización en Gestión Logística»). El nombre anterior queda como alias, así que el SMA y los balances ya guardados se siguen reconociendo.

### Firmas y QR más arriba; borde del cuadro en «Cargar firma» (06/12/2026)
Las firmas y el QR suben 9 pt en el PDF (sobraba espacio bajo las notas) y la reserva de la hoja baja lo mismo. Si las observaciones no caben en una hoja, el balance sigue pasando a dos páginas, con observaciones, notas y firmas en la segunda. En la ventana «Cargar firma» se dibuja el borde inferior del cuadro de arriba (`PDF.TOPE_FIRMA`) para que se vea el espacio disponible para firmar.
### Balance vencido: registro del Diplomado de Actualización (06/12/2026)
El aviso «Balance final vencido» ahora dice «Registre el Diplomado de Actualización para continuar» y sus botones son «Registrar Diplomado» y «Eliminar estos balances» (desapareció «Validado, continuar»). Al registrar, por cada estudiante se piden: **periodo de realización** (p. ej. 2025-1), **número del acta de cierre** y, solo en Ciencias Navales e Infantería de Marina, la **nota** (0 a 10). El Diplomado está vigente si se hizo hace menos de 3 años (periodo 1 hasta el 30 de junio; periodo 2, hasta el 31 de diciembre); si no, el formulario lo dice y no deja continuar. Se guarda en `diplomadoAct` (`motor.registrarDiplomadoAct`), marca el requisito del Diplomado y sale en OBSERVACIONES: «El estudiante realizó el Diplomado de Actualización (periodo 2025-1, acta de cierre 045, nota 8,500)». «Cancelar» en el formulario vuelve al aviso.
### «Diplomado Act.» por asignatura (06/12/2026)
Cuando el balance tiene registrado el Diplomado de Actualización, junto a «Equiv.» de cada asignatura sin nota sale la casilla «☐ Diplomado Act.» (por fuera del botón) (y «✓ Diplomado Act. a todas las que faltan» en el cuadro de requisitos). La asignatura queda como actualizada por el Diplomado: **suma sus créditos al total** (`e.dipAct`), **no tiene nota y no entra en el promedio ponderado**; el chip dice «Diplomado Actualización»; la casilla desaparece y la fila queda con «Equiv.» y «Quitar» (Quitar devuelve a «Sin nota»; si se elige una asignatura con «Equiv.», la fila toma el estado de la elegida —aprobada, homologada, etc.— y la marca del Diplomado se quita). En el PDF la nota sale como «ACT» y abajo la leyenda «ACT Asignatura actualizada con el Diplomado de Actualización, sin nota. (N)». En OBSERVACIONES: «N asignaturas fueron actualizadas por el Diplomado de Actualización (nombres; X créditos). Sus créditos suman al total y no entran en el promedio ponderado.» Se ajustaron los anchos de las columnas «Estado» y de acciones para que los dos botones quepan en una línea.
### Configuración de cuentas: lista con desplazamiento y nombres (06/12/2026)
La tabla de cuentas tiene su propio desplazamiento vertical (barra siempre visible y encabezado fijo) para ver todas las personas. Nueva columna «Nombre»: la trae el servidor (`leerCuentas` lee `_jefes.json`, que guarda el nombre que Microsoft devuelve cuando la persona entra al módulo); no se escribe a mano ni se guarda con la configuración. Quien aún no ha entrado sale «Aún no ha ingresado». El buscador también busca por nombre.
- (06/12/2026) En la lista de cuentas se quitó la columna «Facultad» (la facultad sigue en el panel de edición, que muestra enseguida los programas de esa facultad; si la persona ve todos, el chip dice «Todos los de <facultad>») y el nombre sale con el grado en mayúscula y el resto capitalizado (p. ej. «CF Nallivy Álvarez Cabarcas»).

### Estado «Por completar» en la lista de balances (06/12/2026)
En la lista donde salen todos los estudiantes, el estado «Incompleto (N)» (en rojo) pasa a **«Por completar (N)»** con el estilo de aviso, no rojo. Queda un solo estado «Por completar» para los balances a los que les falta información, firmados o no, y el filtro de estados tiene una sola opción con ese nombre.

### Orden fijo de la lista de balances (06/12/2026)
Se quitó la barra «Ordenar por» (Estudiante, Programa, Estado, Fecha). Dentro de cada facultad la lista va siempre por programa, luego por estado (en el orden del filtro de estados) y luego alfabético por apellidos y nombres.

### Tarjeta al pegar las notas del SMA (06/12/2026)
Al pegar el SMA en «Notas del SMA» ya no se muestra el texto crudo: sale una tarjeta con un renglón por historial (estudiante, programa y número de asignaturas) y el total arriba. Los botones «Ver y editar el texto» y «Quitar y pegar otro» permiten volver al cuadro de texto o empezar de nuevo. El texto sigue siendo el mismo que lee «Crear balance».

### Frase de validación en todos los balances (06/12/2026)
La constancia de cierre de las observaciones dice siempre: «El balance académico, junto con el plan de estudio y todas las observaciones aquí plasmadas, fueron revisadas y validadas por el Jefe de Programa.» (en el PDF sigue con el programa y el nombre de quien valida). Reemplaza las dos frases anteriores, con y sin ajustes.

### Origen en cargue por fuera y asignatura dirigida; tarjetas de notas con «×»; tabla de revisión (06/12/2026)
- «Programa de origen» (cargue por fuera) y «Programa en el que se vio» (asignatura dirigida) siempre incluyen Ciencias Navales para Oficiales Navales cuando el balance es de Administración Marítima, Ingeniería Naval, Ingeniería Electrónica u Oceanografía Física, y Ciencias Navales para Oficiales de Infantería de Marina cuando es de Administración.
- Las tarjetas de las notas pegadas del SMA llevan una «×» para quitar ese historial. Se eliminaron los botones «Ver y editar el texto» y «Quitar y pegar otro»: debajo de las tarjetas queda un cuadro pequeño para pegar el siguiente historial enseguida, sin pulsar nada.
- Tabla de revisión: columnas redistribuidas (nombres del pénsum más anchos, Estado más angosto); se ensanchan solo si aparecen estados más largos.
- Observaciones: si una materia agregada a mano ya estaba en el balance (mismo código) y sale repetida, queda dicho «La asignatura X se encuentra dos veces en el balance.».
- Tabla de revisión: el título de sección «Electivas» tiene el mismo tamaño que los demás títulos de área.
- Tabla de revisión: pénsum vigente y pénsum cursado aún más anchos (24 % cada uno) y Estado más angosto (12 %).
- Homologada desde el mismo programa o desde Ciencias Navales: el formulario pide el motivo («¿Por qué se incluye manualmente esta asignatura?») y las observaciones dicen «La asignatura X se incluyó manualmente en el balance, homologada desde …. <motivo tal como lo escribe el Jefe>.», antes de la constancia del Jefe de Programa.

### Sin «formato de homologación» en observaciones (06/12/2026)
Las observaciones ya no dicen «La Facultad cuenta con el formato de homologación de cada caso». Ese recordatorio queda solo en el aviso del cuadro al elegir Homologación («Cada homologación debe tener su formato de homologación»).

### Asterisco en toda homologación agregada a mano (06/12/2026)
Lo agregado como «Homologación» (del mismo programa o de Ciencias Navales) sale siempre con asterisco en la nota. Antes, en los programas de complementación (Administración, Ingeniería Naval…), lo que venía de Ciencias Navales quedaba sin marca.
- Aviso de materia repetida corregido: cuenta solo las filas que aparecen en el balance con el mismo código cursado, no lo que sobra del SMA (antes podía decir «se encuentra 4 veces» de una materia que salía una sola vez).

### Observaciones de homologadas: solo las novedades (06/12/2026)
Si las homologadas no tienen novedad, las observaciones no dicen nada de ellas (el asterisco del PDF basta). Si la hay (menos créditos, nivel inferior, Curso Básico, o mismo programa / Ciencias Navales), la primera frase dice cuántas de las homologadas tienen cada una: «De las 9 asignaturas homologadas, 2 tienen menos créditos que el plan de estudios y 1 viene del Curso Básico.» Se quitó la lista de las homologadas de programas externos.
Una asignatura está repetida cuando su código cursado sale más de una vez en el balance, o cuando se homologa desde el mismo programa y su nombre es el mismo de otra fila; solo cuentan las filas que aparecen en el balance.

### Diplomado de Actualización en balances vencidos ya creados (06/12/2026)
En «Requisitos del balance vencido» sale el botón «Registrar Diplomado de Actualización» (periodo, acta de cierre y, en Navales e Infantería, la nota), y luego los datos con «Cambiar datos del Diplomado». Antes solo se pedía al crear el balance desde el SMA; un balance ya creado no tenía dónde registrarlo. Columnas de la tabla de revisión reajustadas para que quepan los códigos y «Diplomado Act.».

### Balance no válido: homologada con menos de 7,5 o no identificada (06/12/2026)
Si una homologada tiene nota menor a 7,500, o se marca con «No identificada» (cuando no aparece en las notas del programa de origen y no es de un programa externo), el balance queda no válido: la nota sale en rojo, el promedio dice «NO VÁLIDO», lleva la marca de agua grande «NO VÁLIDO», las observaciones muestran solo la advertencia en rojo, no lleva firmas ni QR y no se puede descargar hasta corregirlo. Se corrige quitando la homologada o la marca.

## Homologaciones y asignaturas agregadas: guía por caso (06/12/2026)
La tabla completa de cada caso (qué se pide, qué marca lleva y qué dicen las observaciones) está en `docs/modulos/certificados-y-balances.md`, sección «Balances: homologaciones y asignaturas agregadas, reglas por caso». Resumen: homologación `*` (nota ≥ 7,500; observaciones solo con novedad), fuera del SMA `+`, dirigida `#`, suficiencia `**` (≥ 8,000), Diplomado `ACT`. Una homologación menor a 7,5 o no identificada deja el balance no válido (rojo, sin promedio, marca de agua, sin firmas, sin descarga). Pendiente de construir: homologar pegando las notas del origen y eligiendo la asignatura, en Administración, Administración Marítima y Maestría en Gestión Logística.

### Homologar eligiendo de las notas del origen (06/12/2026)
En Administración, Administración Marítima y Maestría en Gestión Logística, al elegir «Homologación» desde el Curso Básico, el Curso Comando o cualquier programa distinto del propio (el externo a la ENAP y el mismo programa siguen como antes), el cuadro pide **pegar las notas del SMA** de ese origen. Sale una tarjeta con el programa y el número de asignaturas (con «×») y la lista para elegir: código, nombre, créditos, nota y periodo se copian de lo pegado y no se escriben. Las de nota menor a 7,500 y las que ya están en el balance salen bloqueadas. Si la historia pegada es de otra persona, se rechaza. La asignatura queda marcada como verificada (`verif`). Si el nombre elegido no se parece (ni en palabras ni en tema) al de la asignatura del plan, se avisa al Jefe de Programa antes de continuar: la diferencia sale solo en las observaciones enviadas al Decano, no en las del balance. Las notas explicativas del cuadro salen en azul claro.

### Asignatura de otro programa homologada dos veces (06/12/2026)
Una asignatura de un programa externo a la ENAP sí puede homologarse por segunda vez. Al agregarla, sale un cuadro al Jefe de Programa: debe confirmar con «Sí, lo revisé» que revisó la intensidad horaria, los contenidos y todo lo que se revisa, teniendo en cuenta que queda repetida. Queda anotada en las observaciones como asignatura repetida. En un balance no válido, la advertencia en rojo también dice las asignaturas repetidas.

### Homologadas de institución externa en observaciones (06/12/2026)
La primera frase de las observaciones sobre homologadas ahora también cuenta las que vienen de una institución externa a la ENAP («viene de una institución externa a la ENAP»), junto con las de menos créditos, nivel inferior, Curso Básico y mismo programa.

### Observaciones de homologadas sin repetir (06/12/2026)
La primera frase de las observaciones dice cuántas homologadas tienen cada novedad y entre paréntesis cuál es (menos créditos con el detalle, nivel inferior, Curso Básico, institución externa). Ya no hay una segunda frase que repita lo mismo («Se homologó una asignatura desde…»). Las del mismo programa o Ciencias Navales conservan su frase propia, con la razón del Jefe.

### Motivo del Jefe en observaciones (06/12/2026)
En la frase de una homologada del mismo programa o de Ciencias Navales, la razón va después de «; motivo: » y con la primera letra en minúscula. Ej.: «…homologada desde el mismo programa; motivo: cursada en una cohorte anterior.»

### Homologaciones inconclusas: estado «Por completar» (06/12/2026)
Todo balance con una homologada menor a 7,5 o «No identificada» queda en estado «Por completar» (no se descarga hasta corregirlo), con el motivo «hay homologaciones que no cumplen o no se pudieron identificar (asignaturas)» y contándolas en los pendientes. Se subió la versión de los resúmenes guardados (21): al abrir la lista, los balances ya guardados con reglas anteriores se vuelven a evaluar solos, así los que estaban como «Listo» o «Completo» pasan a «Por completar» sin tener que abrirlos uno por uno.

### Asignatura repetida: balance no válido (06/12/2026)
Un balance con una asignatura repetida (el mismo código dos veces, o una homologada del mismo programa con el mismo nombre de otra fila) es un balance que se debe corregir: queda «Por completar», no se descarga y no tiene promedio. Los ya descargados se reemplazan al regenerarlos: salen con la marca de agua «NO VÁLIDO», «NO VÁLIDO» en el promedio, sin firmas ni QR y solo con la observación en rojo (que dice la asignatura repetida). Una asignatura de otro programa homologada dos veces en distintas asignaturas del plan no cuenta como repetida: se admite con el cuadro «Sí, lo revisé». La versión de los resúmenes guardados pasó a 22, así que los balances guardados se reevalúan solos al abrir la lista.

### Observaciones: «provienen» y universidad de origen; «Editar» en homologadas (06/12/2026)
- El resumen de homologadas dice «provienen del Curso Básico a un programa de pregrado (A y B)» y, para las de otra universidad, «provienen de la Universidad X (A y B)» (la que escribió el Jefe; si no hay, «otra universidad»). Ya no cuenta las del mismo programa o Ciencias Navales: esas tienen su frase con el motivo. El resumen va primero.
- En la tabla, las homologadas tienen el botón «Editar» (antes «No identificada»): abre el cuadro con los datos para indicar el tipo de homologación (de dónde viene). Al guardar, reemplaza la anterior y conserva su lugar en el plan. «No identificada» queda dentro de ese cuadro.

### Repetida de otra universidad no invalida (06/12/2026)
Si la misma asignatura de otra universidad se homologa en varias asignaturas del plan, queda dicha en las observaciones («se encuentra N veces en el balance») pero el balance sigue siendo válido, porque el Jefe confirma con «Sí, lo revisé». Cualquier otra repetida sí lo deja no válido.

### Marca de las homologadas de otra universidad (06/12/2026)
Las asignaturas homologadas desde otra universidad (programa externo a la ENAP) llevan el signo ¤ sobre la nota en lugar del asterisco, y el pie dice «¤ Asignatura homologada de otra universidad. (n)». Las demás homologadas siguen con *.

### Homologada sin tipo definido: no válido hasta que se actualice (06/12/2026)
En Administración, Administración Marítima y Maestría en Gestión Logística, una homologada que viene del SMA sin que se haya dicho de dónde viene (por ejemplo, una materia cursada en otro programa y puesta en el plan por equivalencia) deja el balance NO VÁLIDO: sin promedio, «Por completar», sin descarga y con la observación en rojo «No está definido el tipo de homologación de… (de dónde viene), que debe actualizarse». Esas filas tienen el botón «Editar»: se elige de dónde viene (programa externo con universidad, Curso Básico, otro programa de la ENAP…) y el balance se valida. Después sale en las observaciones y con la marca que le corresponda (§ si es de otra universidad). Los balances guardados se reevalúan solos (versión 23).

### «Homologada desde» sin «No identificada»; programas de otras universidades (06/12/2026)
En «Editar homologación», «Homologada desde» es una lista desplegable de selección única y ya no tiene la opción «No identificada». Los programas de otras universidades que antes se escribían como «otro programa» ahora se leen como «Programa externo a la ENAP» (con nombre del programa y universidad). Mientras no se indique la universidad, el balance queda «Por completar». Cuando una asignatura está repetida, la observación nombra la asignatura cursada y no la del plan (por ejemplo, «AM801 Aseguramiento de la Calidad»).

### La «Nota importante» sale al guardar (06/12/2026)
El aviso ya no aparece al abrir el balance. Sale al pulsar «Guardar balance», más corto, y le pregunta al Jefe de Programa: «¿Valida que revisó y aprobó este plan de estudios con todas sus asignaturas?». Con «Sí, validar y guardar» continúa el guardado; con «Cancelar» no se guarda.

La pregunta de la «Nota importante» va arriba y en grande, con la barra del título en azul claro; la frase de la ayuda y de informar inconsistencias a Estadística va abajo, en gris más claro (06/12/2026).

### Equivalencias recordadas: ya no se traen a los balances nuevos (06/12/2026)
Los balances creados hasta las 8:00 p. m. del 06/12/2026 conservan las equivalencias que ya tenían aplicadas (las que eligieron los Jefes de Programa). Los balances creados después empiezan sin equivalencias recordadas: cada Jefe elige las suyas, y lo que elige ya no se guarda para los siguientes. Quitar una equivalencia en un balance anterior sigue funcionando.

### Columna Estado más ancha (06/12/2026)
En la revisión, la columna Estado pasa del 11 % al 17 % del ancho de la tabla y el texto largo («Aprobada - Homologada desde Curso Básico») se ve completo, en dos renglones si hace falta, en lugar de cortarse con puntos suspensivos.

### La regla de 7,500 solo aplica a otros programas (06/12/2026)
La nota mínima de 7,500 para una homologada solo se exige cuando viene de otro programa. Si viene de un ciclo de origen (de la Especialización en Logística a la Maestría en Gestión Logística, o de Ciencias Navales/Náuticas a los CCP: Administración, Administración Marítima, Ingeniería Electrónica, Ingeniería Naval y Oceanografía Física), con menos de 7,500 el balance sigue válido: la nota sale en rojo y no se escribe nada en las observaciones. Se subió la versión de revisión de los balances guardados (24).

### Programas de otras universidades escritos a la antigua (06/12/2026)
Toda homologada cuyo «Homologada desde» sea un programa que no es de la ENAP (por ejemplo, «Maestría en Gestión del Talento Humano» escrito a mano antes) se lee ahora como «Programa externo a la ENAP», con ese programa como nombre y la universidad vacía. Mientras no se escriba la universidad, el balance queda «Por completar» (no se descarga), sin marca de no válido, y la fila muestra «Editar» para completarla.

### Filtro de estado: una sola opción (06/12/2026)
En la lista de balances guardados, el filtro «Estado» pasa de casillas múltiples a una lista desplegable donde se elige un solo estado.

### Modo de pruebas: las reformas reales también se ven (06/12/2026)
Los balances reales que se copian al modo de pruebas pedían su reforma de pénsum en la carpeta de pruebas, donde no existía, y salía «La reforma de pénsum de este balance ya no existe». Ahora, en el modo de pruebas, la lista de reformas incluye también las reales (solo lectura; si hay una con el mismo código en pruebas, manda la de pruebas). No se borra ni se cambia nada de lo real.

### Asignatura repetida: el Jefe garantiza para avanzar (06/12/2026)
Una asignatura repetida ya no deja avanzar: al pulsar «Guardar balance», el Portal pregunta al Jefe de Programa si garantiza que validó los contenidos, la intensidad horaria y que la asignatura corresponde al 80 % de la materia. Con «Sí, lo garantizo» el balance deja de ser no válido (se calcula el promedio) y las observaciones dicen que el Jefe lo garantiza; con «Cancelar» no se guarda. La garantía queda en la bitácora. Idiomas (Idiomas 1, 2, 3; Inglés) y las materias en serie (Materia 1, Materia 2; I, II, III) no cuentan como repetidas. Versión de revisión de guardados: 25.

### «Por corregir» en lugar de «No válido», encabezados azules y estado con el programa (06/12/2026)
Un balance que antes salía «NO VÁLIDO» ahora sale **POR CORREGIR** (promedio y marca de agua del PDF, motivo en la lista y mensajes). En Promedios, un balance POR CORREGIR deja también el promedio académico POR CORREGIR: no se certifica y pasa a revisión con ese motivo.
La asignatura repetida pide, al guardar, la garantía del Jefe (contenidos, intensidad horaria y 80 %) y una **justificación escrita** de la repetición, que sale en las observaciones («; justificación: …»).
Todos los cuadros de aviso o pregunta llevan el encabezado con fondo azul claro. En la columna Estado, la etiqueta de las homologadas dice el nombre del programa de origen con mayúscula inicial (salvo artículos y conectores), en una sola línea; el texto completo sale al pasar el mouse. Versión de revisión de guardados: 26.

### Homologaciones viejas por rehacer (06/12/2026)
Al abrir un balance creado antes del despliegue del 06/12/2026 (una sola vez por balance), las homologadas del Curso Básico se quitan y las de una especialización o maestría de la ENAP quedan por completar hasta pegar las notas del programa de origen (botón Editar). Un aviso lo cuenta y el balance queda «Por completar». Los cambios se guardan al pulsar «Guardar balance»; un balance firmado que cambie pierde la validez de sus firmas, como siempre que cambian sus asignaturas.

### Balance firmado que queda por corregir (06/12/2026)
Si un balance ya firmado queda «Por corregir» o con homologaciones por completar (por ejemplo, al rehacer homologaciones), se puede editar aunque esté firmado, y al corregirlo hay que **firmarlo de nuevo**: las firmas anteriores no se conservan, ni siquiera cuando edita la administradora. Mientras esté incompleto, el PDF sale sin firmas ni QR.

### Decano asociado a su correo (06/12/2026)
Cada facultad guarda en el servidor (`_ajustes.json` → `decanos`) los datos de su Decano titular y, aparte, del Decano encargado (E), cada uno con su correo. La primera vez que se envía un balance, el Portal recuerda esos datos; después **el balance solo se envía al correo registrado**: si se escribe otro, el servidor no lo envía y lo dice. Los campos del cuadro «Enviar al Decano» salen bloqueados para el Jefe de Programa; solo la administradora los cambia (botón de datos del Decano). Si el Decano es un encargado se marca la casilla «Es Decano encargado (E)» y se usan sus propios datos y correo. En el modo de pruebas se puede enviar a cualquiera (llega a la cuenta de la administradora, como antes).

### Un solo cuadro: Artículo 61 y créditos menores (06/12/2026)
Cuando una homologación necesita el cuadro del Artículo 61 del Reglamento (pregrado a posgrado o Curso Básico) y además la asignatura tiene menos créditos que el plan, el aviso de créditos va dentro de ese mismo cuadro y no sale un segundo cuadro. El aviso de créditos ya no dice que quedará en las observaciones (igual queda en las notas automáticas del PDF).

### Descargar un balance por corregir (06/12/2026)
Cuando el balance está «Por corregir», el panel de la derecha muestra el botón «Descargar con aviso «Por corregir»»: el Jefe de Programa descarga el PDF sin firmas ni QR y con la marca POR CORREGIR y el promedio «POR CORREGIR».

### Ver un balance por corregir (06/12/2026)
La vista previa del PDF (botón Abrir de la lista) también se muestra cuando el balance está «Por corregir»: sin firmas ni QR y con la marca POR CORREGIR. Un balance simplemente incompleto sigue sin vista previa.

### Rehacer certificados (06/12/2026)
Botón de administradora «Rehacer certificados» (junto a «Regenerar firmados»): para cada balance firmado con certificado emitido, regenera el PDF del balance y rehace el certificado de promedio con el promedio actual y la **misma fecha** en los dos (la del día en que se rehacen, que es la que imprime el balance). Reemplaza los archivos (`reemplazar-balance` y `reemplazar-certificado` en `api/promedios.js`, mismo código del certificado, también la copia de OneDrive); no borra nada antes. Se omiten, con aviso, los balances por corregir, incompletos o sin cédula. Todavía no se rehace solo cuando el promedio de un balance cambia después de emitido: hay que pulsar el botón.

### Arreglo de la lista (06/12/2026)
Las filas de la lista mostraban texto suelto («NaN…») por un «+» de más al abrir los botones de cada fila, introducido al mover «Cargar cédula». Corregido.

### Etiqueta de estado más angosta (06/12/2026)
En la lista de balances la columna del estado pasó de 158 a 128 px (letra 11 px) para que quepan los botones de cada fila.

### Las firmas se conservan al corregir (06/12/2026)
Un balance ya firmado que queda «Por corregir» **no se firma de nuevo**: mientras esté por corregir o incompleto el PDF sale sin firmas ni QR, y al corregirlo las firmas existentes salen solas (se actualiza su huella, como ya se hacía con la administradora). Esto vale también para el Jefe de Programa: el lápiz ya no anula las firmas. Sustituye lo dicho antes sobre «firmar de nuevo». En la lista, «Cargar cédula» queda pegado al estado (el estado se alinea a la izquierda de su columna).

### Estado a la derecha (06/12/2026)
En la lista, la etiqueta de estado va alineada a la derecha (junto a los botones) y «Cargar cédula» queda pegado a ella; reemplaza lo dicho arriba sobre alinearla a la izquierda.

### «Cargar cédula» alineado (06/12/2026)
La columna del estado mide 116 px (lo que ocupa «Enviado a Decano») y «Cargar cédula» se corre 29 px hacia ella, de modo que queda siempre en la misma posición, pegado a «Firmado Decano», sin importar el estado de la fila.

### Sin nota mínima de 7,500 en el ciclo previo (06/12/2026)
Cuando la asignatura viene de la Especialización en Logística (hacia la Maestría en Gestión Logística) o de Ciencias Navales, Oficiales Navales o Infantería de Marina (hacia los Cursos de Complementación Profesional), no se exige el 7,500: se puede agregar con cualquier nota aprobatoria, el cuadro ya no habla del 7,500 y en la lista de lo pegado no se bloquean las de menos de 7,500. La nota sigue saliendo en rojo si es menor que el mínimo, sin escribir nada en las observaciones. De otro programa el 7,500 se sigue exigiendo. Regla en `sinMinimoHom` (`motor.js`).

### Lo cursado en Ciencias Navales no es homologada (06/12/2026)
Para los estudiantes de los Cursos de Complementación Profesional (Administración, Administración Marítima, Ing. Electrónica, Ing. Naval, Oceanografía Física), una asignatura que viene del SMA de Ciencias Navales sale como «Aprobada» normal, sin «Homologada desde…», aunque tuviera un origen indicado antes (`delCicloCiencias` en `motor.js`). Solo sale «Homologada desde Ciencias Navales» si se agregó a mano con el botón «Homologación».

### Un solo «Editar», Pendientes y Curso Comando a Distancia (06/12/2026)
- En cada fila de homologación sale un solo «Editar» (antes se repetía hasta tres veces). Si la fila además tiene el nombre cortado por el SMA, el de la homologación se llama «Origen».
- «Pendientes» cuenta y muestra también las filas aprobadas que aún piden algo: origen de la homologación sin indicar, nota baja o asignatura repetida sin la garantía del Jefe. Las que no dicen de dónde viene ahora tienen su «Editar».
- El **Curso Comando a Distancia** es un curso de extensión, igual que el Curso Básico: la opción se llama así, el Artículo 61 lo dice, y sale en el resumen de homologadas («proviene del Curso Comando a Distancia a un programa de …») y en las observaciones al Decano. Antes se trataba como una especialización.

### Cuadro de homologación con botones siempre visibles (06/12/2026)
El cuadro «Homologación» / «Agregar asignatura manualmente» ya no se sale de la pantalla: el cuerpo se desplaza por dentro y «Cancelar» / «Agregar» quedan fijos abajo, también con pantallas bajas.

### Buscador de asignaturas y Curso Básico del SMA (06/12/2026)
- En «Homologación», la lista de asignaturas de lo pegado tiene un buscador por código o nombre.
- Lo que el SMA trae del Curso Básico (programa «Curso Básico…» en la historia pegada al inicio) ahora se trata como homologación desde el Curso Básico: lleva asterisco y entra en el resumen y las observaciones, como las que se agregan a mano.

### «Homologación» se abre en el último origen (06/12/2026)
Al pulsar «Homologación» el cuadro se abre en el último origen elegido (por ejemplo Curso Básico) y, si ya se había pegado, con el mismo listado de asignaturas, mientras el balance esté abierto.

### Excel solo con los completos (06/12/2026)
El Excel de la lista incluye solo los balances que la lista llama «Completo» (firmados por el Decano, con cédula y sin nada por completar). Los «Por completar» no entran y el mensaje final ya no avisa de los que se dejaron fuera.

## Curso Básico dentro de la historia y «Pendientes» (07/12/2026)
- Las notas que el SMA trae del Curso Básico en un periodo «AAAA - N - CURSO BASICO…» ahora se toman como de ese curso aunque la línea «Programa» diga otro: salen homologadas (con asterisco), cuentan en las observaciones («proviene del Curso Básico») y, si la nota es menor a 7,500, el balance queda por corregir (autora, 07/12/2026). Antes solo se miraba la línea «Programa» y esas filas salían como materias normales.
- «Pendientes» (lista y revisión) cuenta también las filas de otra universidad sin completar y las homologadas con nota baja aunque la materia figure como no aprobada.

## «Editar» en toda homologada (07/12/2026)
- Toda fila «Homologada desde…» del balance (la del SMA, la agregada a mano, la del Curso Básico, la de otro programa) lleva el botón «Editar» mientras el balance no esté bloqueado. Antes algunas homologadas del SMA, que no tenían nada pendiente, no lo traían (autora, 07/12/2026).

## Homologadas con nota menor a 7,500 siempre son pendientes (07/12/2026)
- Toda homologada con menos de 7,500 cuenta en «Pendientes» y aparece al filtrar por ellos, también las que no exigen el mínimo (Especialización en Logística → Maestría, Ciencias Navales → CCP): en esas el balance no queda por corregir, solo se muestran como pendientes (autora, 07/12/2026).
- Por eso un balance con una homologada menor a 7,500 (aunque no exija el mínimo) queda «Por completar» y no «Completo»; no queda por corregir ni pierde el promedio (autora, 07/12/2026).
- Excepción (autora, 07/12/2026): lo homologado desde Ciencias Navales (CCP) no se mira contra 7,500 ni cuenta como pendiente; el balance sigue «Completo». Solo Especialización en Logística → Maestría con nota baja queda por completar.
- La nota de una homologada que permite menos de 7,500 (Ciencias Navales; Especialización en Logística → Maestría) no sale en rojo, ni en pantalla ni en el PDF; solo va en rojo si está por debajo del mínimo aprobatorio (6 pregrado, 7 posgrado) o si la homologación no es válida (autora, 07/12/2026).

## Mismo programa y Especialización en Logística salen normales (07/12/2026)
- En la Maestría en Gestión Logística, lo que el SMA trae de la Especialización en Logística ya no sale «Homologada» (cambia la regla del 05/12/2026): es una materia cursada normal. Solo es homologada si se agrega a mano con «Homologación».
- Una materia vinculada a mano cuyo programa en el SMA es el mismo del balance (aunque venga escrito distinto, p. ej. con la cohorte) sale normal, no «Homologada desde Maestría…» (autora, 07/12/2026).

## Homologada con menos de 7,500: no bloquea, se dice en observaciones (07/12/2026)
- Ninguna homologada se rechaza ni deja el balance «por corregir» por tener menos de 7,500: se puede agregar, el balance conserva su promedio y se puede firmar. Sale en «Pendientes» (el balance queda «Por completar», salvo lo de Ciencias Navales → CCP) y en observaciones: «La asignatura homologada X (nota N) tiene una calificación inferior a 7,500.» Solo bloquea la homologación que no se pudo identificar (autora, 07/12/2026).

## Especialización en Logística → Maestría no queda pendiente (07/12/2026)
- Las homologaciones desde la Especialización en Logística (Maestría en Gestión Logística) y desde Ciencias Navales (CCP) ya no piden pegar las notas del programa de origen: no quedan «por completar» por eso, ni al rehacer las homologaciones ni al calcular (autora, 07/12/2026). Antes la regla del 06/12 dejaba pendientes todas las homologadas desde un programa de la ENAP hasta pegar sus notas.

## 7,500 solo se flexibiliza en la Facultad de Administración; «Quitar» en toda homologada (07/12/2026)
- Programas de la Facultad de Administración (Administración, Administración Marítima, Especialización y Maestría en Logística): una homologada con menos de 7,500 se puede agregar, no bloquea el balance, **no sale en «Pendientes»** y se dice en observaciones («tiene una calificación inferior a 7,500»). En los demás programas rige el 7,500 como antes (se rechaza al agregar y bloquea), salvo lo de Ciencias Navales → CCP.
- Toda fila «Homologada desde…» lleva «Editar» y «Quitar». «Quitar» en una materia que viene del SMA la saca del balance (`e.excluidos`, con confirmación); la materia puede volver con «Equivalencia» o «Homologación» (autora, 07/12/2026).
- Corrección (07/12/2026): la condición de «Completo» había quedado invertida por un cambio del mismo día (los balances sin novedades salían «Por completar» con «faltan 0 ()»). Ya está arreglada. «Quitar» sale una sola vez por fila: no se agrega el de «homologada del SMA» donde ya hay uno (manuales, equivalencias, electivas, optativas).
- La frase «La asignatura homologada X (nota N) tiene una calificación inferior a 7,500.» (Facultad de Administración) va en las observaciones normales, en negro, antes de «El balance académico… fueron revisadas y validadas por el Jefe de Programa». Ya no lleva el «Por eso este balance está por corregir y no se calcula el promedio ponderado», porque ese balance sí se calcula (autora, 07/12/2026).

## Cursos de Comando (07/12/2026)
- En «Homologada desde», el origen «Curso Comando a Distancia» (y todo lo que diga «Curso Comando», «Curso de Comando» o «Especialización en Política y Estrategia Marítima») se llama ahora **Cursos de Comando**; los balances ya guardados con el nombre anterior lo muestran con el nuevo. El **Curso Básico de Comando** no cambia. Sigue tratándose como curso de extensión, igual que el Curso Básico.

### Nota mínima 7,500 en homologadas (08/12/2026)
Rige en todos los programas, incluida la Facultad de Administración. No se exige solo en dos casos de ciclo previo: Ciencias Navales → complementaciones (Administración, Administración Marítima, Electrónica, Naval, Oceanografía Física) y Especialización en Logística → Maestría en Gestión Logística. Cualquier otro origen (Cursos de Comando, otro pregrado, otra especialización o maestría, programa externo) con menos de 7,500 se rechaza al agregar y, si ya está, bloquea el balance.

### Acceso (08/12/2026)
«Generación de Balances y Promedios» queda abierto a toda cuenta @enap.edu.co (menú y `api/balances.js`). «Generación de Promedios Académicos» solo lo ven coordcc@, coordc@ y cadoctoradocm@ (más la administradora y quien tenga el módulo concedido): el menú lo oculta a los demás y `api/promedios.js` lo verifica con el token.

### «Diplomado Act.» a la izquierda de Equivalencia (08/12/2026)
En las filas sin nota, la casilla «Diplomado Act.» va a la izquierda del botón «Equivalencia» y con su mismo tamaño de letra.

### Equivalencia entre ciclos propedéuticos (08/12/2026)
En un balance de Ciencias Navales, lo elegido con «Equivalencia» desde Ingeniería, Administración u Oceanografía (ciclo propedéutico) es equivalencia, no homologación: sin «Homologada desde», sin asterisco y sin la regla de 7,5. La homologación solo se registra con el botón «Homologación».

### Jefe de Programa encargado (08/12/2026)
Si el nombre de la cuenta del Jefe termina en «(E)», en el PDF se quita del nombre y la «(E)» va en mayúscula al final del cargo y programa: «Jefe de Programa Administración (E)». El Decano encargado sigue con la casilla y «(E)» al final de «Decano Facultad de …».

### «(E)» del Decano solo con la casilla (08/12/2026)
El Decano lleva «(E)» al final de «Decano Facultad de …» solo si se marca «Es Decano encargado (E)»; el nombre sale como se escribió. Ya no hay regla por persona (se quitó la de RICO GRANADOS). El Jefe de Programa con «(E)» en el nombre lo lleva al final del programa.

### «Rehacer» y generar con la pestaña en segundo plano (08/12/2026)
Los procesos largos (rehacer certificados, regenerar balances firmados, generar promedios, ZIP) cedían el turno con `setTimeout`, que el navegador frena en pestañas ocultas. Ahora usan `ceder()` (MessageChannel), que no se frena: se puede cambiar de pestaña y el proceso sigue. La pestaña del Portal debe seguir abierta (no cerrada ni recargada) y el computador sin suspenderse.

### Fecha de elaboración (08/12/2026)
La «Fecha elaboración» del balance (y la del certificado de promedio) es la del día en que el Decano firmó el balance, en hora de Colombia; mientras no lo firme, la de hoy. En `pdf.js` sale de `o.firmas.decano.fecha`; «Rehacer certificados» la fija por balance con `fechaElaboracionInicial` y `window.__FECHA_ELAB` (se limpia al terminar). No se pregunta nada.
### Balances que vuelven a borrador con envío al Decano vencido (08/12/2026)
Si la firma del Jefe deja de ser vigente (se corrigió el balance después de firmarlo, `fase: 'borrador'`), el envío o la firma del Decano que quedaron en `_indice.json` ya no cuentan. La lista los muestra «Listo para firmar» (`sinDecanoVencido` en `index.html`, y `promVencido` para que el certificado viejo no los marque «Completo») y el servidor, al guardar, descarta ese `dec` (`api/balances.js`) para que el Jefe pueda volver a firmar y enviarlos. El certificado de promedio anterior se conserva para rehacerlo cuando el balance vuelva a firmarse.

### Botones de firma (08/12/2026)
Se probó juntar «Firmar como Jefe de Programa» y «Enviar al Decano» en un solo botón y la autora pidió deshacerlo: siguen siendo dos botones, como antes. La vista previa de la firma (`abrirFirmaEd(n)`, modo `paraFirmar`) quedó en el código sin usarse.

### Tabla de revisión y firmas (08/12/2026)
- La columna de botones de la tabla (Diplomado Act., Equivalencia, Quitar) mide 222 px fijos y va pegada al borde derecho; el Estado mide el 11 % de la tabla y las dos columnas de nombres se reparten lo que sobra, así no queda un hueco entre el Estado y los botones (puntos suspensivos si no cabe).
- Las firmas tienen un alto base de 34 pt y su borde superior queda en 58,5 pt, por debajo de `TOPE_FIRMA` (57,6): ya no suben sobre el cuadro de observaciones. Los ajustes manuales (`pos.k`, `dx`, `dy`) se aplican sobre esa base.

### Botón Editar y pruebas (08/12/2026)
- En la lista, **Editar** queda gris cuando el Decano ya firmó o el balance está completo (`cerradoDec`). Solo se habilita si faltan nombres por completar o el balance está incompleto.
- En modo de pruebas, `generarPruebas` crea un balance por cada estado de la lista (Por completar, Listo para firmar, Firmado Jefe, Enviado a Decano, Firmado Decano, Completo) y el estado va como apellido del estudiante. «Enviado a Decano» manda el aviso al correo de la propia administradora. Además crea: «Con Diplomado de Actualización» (2 asignaturas sin cargar marcadas «Diplomado Act.» y el balance completo), «Administración incompleto» (Administración con 2 asignaturas sin cargar) y «Por incluir Diplomado de Actualización» (2 asignaturas sin cargar y el Diplomado aún sin registrar).

- **«Generar balances de prueba» (08/12/2026):** ahora crea solo 3, copiados de balances ya existentes en la lista de pruebas (se cambia nombre y cédula y se quitan firmas): «Por completar» (falta 1 homologación), «Por incluir Diplomado de Actualización» (faltan 2 asignaturas, Diplomado sin registrar) y «Con Diplomado de Actualización» (Diplomado registrado para una y falta otra). Si no hay balances con homologaciones para copiar, inventa uno con todo el pénsum menos las asignaturas que faltan. La función anterior de 9 balances (`generarPruebas`) quedó sin botón.

### Ajustes del 08/12/2026 (noche)
- **Créditos cargados:** el recuadro siempre muestra la suma real de créditos de las asignaturas aprobadas (`creditosBrutos`). Antes mostraba los «cargados» con tope en las electivas y, al pasarse del programa, saltaba a la suma real (agregar 2 créditos subía 3).
- **Agregar manualmente:** ya no tiene selector de tipo; siempre es un cargue fuera del SMA. «Asignatura dirigida», «Examen de suficiencia» y «Diplomado de Actualización» (este solo en Ciencias Navales e Infantería, marca la fila como «Diplomado Act.») son botones aparte junto a «Homologación».
- **Diplomado de Actualización sin nota:** no se pide, no se guarda, no sale en observaciones y no entra al promedio. En el PDF la fila «Diplomado Act.» lleva una raya en código y nombre y «ACT» en la nota.
- **Contadores:** «Firmar como Jefe» cuenta solo los que no tienen firma del Jefe; «Enviar al Decano», los firmados por el Jefe sin enviar. Firmar en grupo omite los ya firmados.
- **Firma:** al pulsar «Firmar como Jefe» se abre la vista previa de la firma (arrastrar y cambiar tamaño) y al confirmar firma (no envía). Se quitó la línea «Borde del cuadro de arriba». Al cargar una imagen, el fondo claro dominante (blanco, beige o gris) sale transparente; las firmas ya cargadas con fondo hay que subirlas de nuevo.
- **Vista del Decano:** con zoom (rueda o +/−) el cursor es una manito y se arrastra para mover la hoja.
- **Cédula con una sola cara (08/12/2026):** se rechaza (si se pudo leer texto del documento); debe cargarse por ambas caras. El pasaporte no aplica.
- **Balance manual (08/12/2026):** el Diplomado de Actualización tampoco pide nota ahí: las filas marcadas quedan «Diplomado Act.» (suman créditos, sin nota) y se registran periodo y acta.

### «Plan de Estudios» en lugar de «Reforma» (08/12/2026)
Todo texto que decía «Reforma» (programas, selector del pénsum, editor, avisos, PDF) ahora dice «Plan de Estudios»; los planes ya guardados como «Reforma …» se muestran como «Plan de Estudios …». Las asignaturas con Diplomado de Actualización suman los créditos de su fila en el plan de estudios elegido, sin nota y sin entrar al promedio (hay prueba).

### Firma en el mismo lugar al abrir y al descargar (09/12/2026)
El marco que se arrastra en la vista previa partía de un lugar distinto al que el PDF dibujaba (el PDF daba prioridad a la ubicación de «Cargar firma» y el marco al ajuste por programa), y por eso la firma se veía en otro sitio al descargar. Ahora hay una sola regla (`posFirmaPdf` y `ajusteEfectivo` en `index.html`): si la administradora ajustó la firma en la vista previa, ese ajuste manda en el PDF; si no, vale la ubicación de «Cargar firma». El marco y los botones de ajuste parten siempre del lugar donde el PDF dibuja la firma.

## Balance previo de los CCP (14/12/2026)
- Solo en los CCP (Administración, Administración Marítima, Ingeniería Electrónica, Ingeniería Naval y Oceanografía Física). En «Generar» aparece la casilla **Balance previo** al elegir uno de esos programas; marca `previo: true` en el estado.
- Es el mismo balance, pero la bandeja de notas trae las asignaturas de Ciencias Navales (que no dicen nada en el estado) y el Jefe puede añadir asignaturas de otros programas como homologación (nota mínima 7,500 y todas las condiciones de homologación de siempre).
- No se tiene en cuenta la fecha de terminación: `periodoTerm` sale vacío, nunca queda «vencido» y no pide pago ni requisitos.
- Lo que no encuentra sale con `porCursar`: en el PDF, «POR CURSAR CCP» en azul en la columna del pénsum cursado y el nombre del pénsum vigente también en azul. No cuenta como «faltan» ni deja el balance incompleto.
- OBSERVACIONES: «Este es un balance previo.» (sin vigencia: los CCP no pagan el balance previo). La huella incluye `previo`.
- El Decano lo firma igual que los demás.
