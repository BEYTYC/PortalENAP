# Generación de Promedios Académicos — reglas de negocio

Autora: Oficina de Estadística. Módulo del Portal (Estadística › Generación de Promedios Académicos).

## Qué hace
Por cada estudiante se cargan **cédula (ambas caras)** y **balance académico** (PDF digital, escaneado o imagen). El módulo lee los documentos en el navegador, genera el **certificado de promedio** (mismo formato del modelo aprobado, con QR de verificación), lo guarda y lo envía por correo. El promedio queda guardado por **cédula + programa** para que Solicitud de Grado lo contraste al graduarse (acción `consulta` de `api/promedios.js`). No reemplaza ningún módulo existente.

## Reglas
- **Clave única: cédula + programa.** Dos programas = dos promedios. Si ya existe → error en esa fila, no se genera. Las correcciones las hace solo Estadística.
- **Cédula cargada desde Balances (01/12/2026):** se verifica al subirla (que sea cédula, número = documento del balance, nombre y apellidos). Si el nombre es solo un poco distinto, el certificado toma el de la cédula; si el número no coincide se rechaza. El botón «Generar promedio» es azul.
- **Cédula con una sola cara:** si el documento es digital se bloquea; si es escaneado lo decide una persona en revisión.
- **Vigencia por semestre:** posgrado 3 años y pregrado 5 desde el periodo de terminación (2023-1 vale hasta 2026-1). Un *Diplomado de Actualización* anotado en Observaciones del balance la renueva desde su periodo. Sin vigencia ni diplomado → «Balance desactualizado», no se genera.
- **Emisión inmediata** solo si pasan **todos** los controles: promedio recalculado = impreso (y créditos), número de cédula = línea de lectura del reverso, apellidos de la cédula = inicio del nombre del balance, lugar de expedición reconocido, programa con sigla y facultad. Si algo falla o no se identifica (programa, facultad, nombre, promedio que no coincide), **quien carga lo corrige en pantalla y descarga enseguida**, sin pasar por Estadística (autora, 09/12/2026). Solo un balance POR CORREGIR o vencido no se genera. Un promedio que coincide **no** valida por sí solo cédula, nombre ni lugar.
- **Facultad** sale de la equivalencia programa → facultad (Ajustes). Programa sin facultad o sigla → validación manual. Nunca se inventa un dato.
- **Firmante** (grado, nombre, cargo, firma): configurable en Ajustes, solo Estadística. Los certificados ya emitidos conservan el firmante con el que se emitieron.
- **Código** `PA-AAAA-NNNNNN`; QR y enlace a `/verificar` (página pública: código, nombre, cédula parcial `*****7890`, programa, promedio, fecha; «Certificado auténtico»).

- **Pegar desde Excel (09/12/2026), solo Estadística y coordcc (pruebas):** botón en «Generar certificados». Se pegan filas de un Excel en una cuadrícula con encabezados (Ctrl+V sobre cualquier celda; si lo copiado trae encabezado, cada columna cae en su lugar) (Cédula · Apellidos · Nombres · Programa · Promedio · Periodo de terminación · Fecha de elaboración · Diplomado opcional; con encabezado se reconocen por nombre). Se muestra la vista previa con lo que falta y se generan solos los válidos (máx. 40 por vez). En Esp. Política, periodo 2026-2 y fecha 04/12/2026 se completan si no vienen. Opcionalmente se cargan todas las cédulas y todos los balances: cada archivo se asocia a su fila por la cédula o el nombre del archivo y se guarda junto al certificado, sin leerse ni validarse (si una cédula trae dos archivos, se guarda el primero; archivos de más de 3 MB no se guardan). Desde Excel no se valida la vigencia y **solo se genera el periodo de terminación 2026-2** (autora, 09/12/2026).

## Correo
Sale de **certificaciones@enap.edu.co** con el diseño común de correos del Portal (`api/_correo-portal.js`, sin «Cordial saludo»),, **uno por lote** al «Enviar el correo a» (solo Estadística lo cambia), con un ZIP (carpeta, un PDF por estudiante, `SIGLA - APELLIDOS NOMBRES.pdf`). Los escaneados aprobados después salen juntos en un **segundo correo** cuando ya no queda ninguno en revisión en ese lote. En pantalla solo dice «Enviado al correo electrónico».

## Siglas
NAV, IM, MC, MM, CCPAD, CCPAM, CCPEL, CCPIN, CCPOF, ESP LOGÍSTICA, ESP POLÍTICA, MSC LOGÍSTICA, MSC INGENIERÍA NAVAL, MSC OCEANOGRAFÍA, PHD (editables en Ajustes).

## Acceso y rechazos
- Entran Estadística, los usuarios autorizados en Ajustes y **todo usuario con rol JEFE_PROGRAMA** activo en la lista de permisos del Portal (el servidor lo verifica). Cada uno entra con su propio usuario del login; el jefe de programa recibe los certificados en su correo de sesión y solo ve lo que él generó.
- Al rechazar un escaneado, cuando ya no queda nada en revisión del lote, el jefe de programa recibe **un solo correo con únicamente los estudiantes que faltaron** (con el motivo) y, después, el de los aprobados.

## Ajustes de noviembre
- El **periodo de terminación** puede venir como fecha (dd/mm/aaaa): de agosto en adelante es periodo 2 (2026-2) y hasta julio es periodo 1.
- El nombre del balance puede venir «apellidos nombres» o «nombres apellidos»: se prueban ambos órdenes contra la cédula.
- Cada lote nuevo avisa por correo a Estadística (quién lo envió, cuántos y cuáles quedan por revisar).
- En la revisión de escaneados el documento se puede acercar (+ / − / Ajustar o clic sobre la imagen).
- Las vistas van arriba, sin centrar; se quitó «Copiar resumen».

## Lugar de expedición
El lugar de expedición de la cédula **no se usa**: no sale en el certificado, no se pide en la revisión y no cuenta en los cruces. El certificado dice «cédula de ciudadanía No. X» sin lugar.

## Copia en OneDrive de programacion.ditic
Cada certificado emitido se copia además a `Promedios Académicos/<año>/<año-periodo>/<programa>/<APELLIDOS NOMBRES>/PROMEDIO - <APELLIDOS NOMBRES>.pdf`, con BALANCE - … y CÉDULA - … (también se espeja en B.D Grados, «<año-periodo> Portal»; junto con la cédula y el balance de ese estudiante; desde el 05/12/2026 se organiza por programa, y lo copiado antes queda donde estaba) en el OneDrive de programacion.ditic@enap.edu.co, dentro de la carpeta donde están "Concesiones Especiales" y "Titulación" (el servidor busca esa carpeta; alternativa: variable `PROMEDIOS_ONEDRIVE_RUTA`, o la raíz). Año y periodo salen de la fecha de emisión (enero a julio = 1, agosto a diciembre = 2, hora de Colombia). Si la copia falla, la emisión sigue y el registro guarda `copiaError`. La copia principal (verificación QR y consulta) sigue en `Promedios/` del sitio de SharePoint.

## Dónde se guardan los archivos (desde 01/12/2026)
El sitio de SharePoint tiene una cuota de solo 1 GB, así que los archivos pesados ya no se guardan allí:
- **OneDrive de programacion.ditic**, carpeta fija `Promedios Académicos/_Sistema/`: `Certificados/<código>.pdf`, `Originales/<código>/cedula.* y balance.*`, `Revision/<código>/*.jpg`. No mover ni renombrar esa carpeta; el servidor la busca por esa ruta.
- **SharePoint `Promedios/`**: solo `registros.json` y `ajustes.json` (índice y configuración, pesan poco).
- **Archivos anteriores a la fecha** (≈41 MB) siguen en SharePoint `Promedios/`; el servidor los lee de ahí si no los encuentra en OneDrive. Para liberar ese espacio hay que moverlos (pendiente, no urgente).
- **Si OneDrive falla al guardar**, el archivo se guarda en SharePoint para no frenar la emisión (queda aviso en el log de Vercel).
- Al borrar (p. ej. imágenes de revisión ya resueltas) se borra en ambos sitios.
Esto es aparte de la copia ordenada por año y periodo (`Promedios Académicos/<año>/<año-periodo>/…`) descrita arriba, que no cambia.

## Solo administradores (02/12/2026)
- Entrar al módulo «Generación de Promedios Académicos» es libre para toda cuenta del Portal (autora, 09/12/2026). Generar (reservar, emitir, enviar a revisión…) lo exige el servidor en las llamadas del propio módulo (`origen: modulo`): solo Estadística, ADMIN, quien tenga el módulo concedido, las cuentas listadas y los Jefes de Programa (rol JEFE_PROGRAMA). Los demás reciben «Para generar promedios debe ser Jefe de Programa. Solicite acceso…».
- Balances sigue usando `/api/promedios` para el certificado de promedio de los jefes de programa y no se ve afectado.
