# Centro de Datos ENAP — reglas de negocio

Reglas definidas por la Oficina de Estadística, vigentes al 2026-11-16.
Si el código difiere de este documento, preguntar antes de cambiar cualquiera de los dos.

## Fuentes
- Ingresos: CONGLOMERADO (18.080 ingresos; ese total no se cambia).
- Retiros y ascensos: Bajas y Ascensos (pestañas Bajas y Ascensos).
- Graduados: Graduados en la ENAP (hoja Grados), fuente oficial y al día.
- CCP: base CCP 1970–actualidad. Curso comando: base de cursos de ascenso.
- Las cifras del tablero deben coincidir con los totales de las bases.

## Pestaña General (formación militar)
- Tarjetas: Ingresos, Escalafonados, Retirados, Estudiando, Extranjeros, con sus tasas dentro.
- Contingente = columna CONTING; Especialidad = ESP INGRESO.
- Los cursos cortos (PR, CDPRON, CDPRIM, CDLOG, CEXTIM) entran en Ingresos y duran 2 semestres.
- Comparaciones siempre contra el periodo anterior, no entre categorías.
- Sin fila "Desde X año" en las tarjetas.
- Extranjeros: nacionalidad = país de nacimiento; se muestran en mapamundi.

## Deserción
- Tasa semestral = retirados del semestre sobre matriculados del semestre.
- Solo programas de Ciencias (NAV, IM, MC, MM); sin posgrados ni complementaciones.
- La tasa por programa tiene protagonismo en la pestaña Programas.

## Egresados no graduados
- Ciencias: persona del Conglomerado con promoción NAV, IM, MC o MM y salida por
  ASCENSO, que no tiene título de Ciencias Navales o Náuticas en Graduados.
- Cruce por cédula; si no tiene, por nombre.
- Si la promoción difiere del contingente, prima el programa del título.
- Un título de CCP no cuenta como título de Ciencias.
- Cuentan los de 5 a 8 semestres; los de 2 o 4 semestres no.
- CDPRON, CDPRIM, PR, CEXTIM, CDLOG y Ejército no cuentan: no son pregrado.
- CCP: tiene fecha de terminación en la base CCP y no aparece graduado del mismo programa.
- "Ingeniería Naval – Especialidad Mecánica/Construcciones/Electrónica" cuentan como
  Ingeniería Naval o Electrónica según corresponda.
- Especialización en Política y Estrategia Marítima: solo NAV o IM que hicieron el
  curso comando de línea (un semestre) y no obtuvieron el título.
- El conteo es desde el registro de cada programa en SNIES: Ciencias 15/12/1999 (por decisión de la autora, para evitar confusiones, los grados de 1999 de Ciencias cuentan como anteriores a la creación del programa: el conteo de Ciencias empieza en 2000);
  Administración, Administración Marítima y Oceanografía Física 21/03/1998;
  Ingeniería Naval 01/11/2012; Ingeniería Electrónica 25/04/2013.
- Dos tarjetas: "Desde el registro en SNIES" y "Antes del registro en SNIES".
- Se dice "año de escalafonamiento". Filtro de rango Desde/Hasta; Especialidad múltiple.
- Semáforo de la tasa: menos de 5 % = verde.

## Descargas nominales
- El tablero no muestra listados con nombres; solo la descarga restringida.
- Botón "Descargar base de datos" con candado, arriba a la derecha.
- Acceso por solicitud que aprueba Estadística; las cuentas con permiso permanente
  están en la configuración del módulo.
- Excel con N°, apellidos y nombres separados, "Años desde el ascenso", correo y teléfono.
- No incluir teléfonos genéricos de la Escuela ni correos institucionales de oficinas.

## Interfaz
- Un solo scroll de página; filtros en el panel izquierdo; números y barras animados
  solo cuando el valor cambia.
- En pantallas grandes o proyector la interfaz conserva sus proporciones.

## Filtro «Títulos reales» (honoris causa) en Egresados no graduados (02/12/2026)
- Fuente: Conglomerado, hoja «Todos los ingresos ENAP», columna MOTIVO GRADO = «HONORIS CAUSA» con salida por ASCENSO: 18 personas (promociones NA-1 a NA-18, Ciencias Navales; ascensos 1938–1955). Los dos «HONORIS CAUSA» con salida por RETIRO no son egresados y no cuentan.
- Por defecto el honoris causa cuenta como grado (los números no cambian). Con «Títulos reales» (un solo botón; al pasar el cursor dice «No incluye títulos honoris causa») esas 18 personas pasan a no graduados en tarjetas, gráficas, mapa de calor y descargas; caen en «antes del registro en SNIES» (1938–1955), así que la tasa desde el registro no cambia.
- En los datos embebidos (`_egr.R`) son filas con `r[8] = 1` e índice de persona `-1`: la descarga nominal no trae sus nombres porque no están en la lista restringida.
- Al actualizar `_egr` hay que volver a marcar con `r[8] = 1` las filas honoris causa.

## Descarga de la base de ingresos (solo administradores)
- Botón «Descargar base de ingresos» en la vista general; solo lo ven los administradores (`ADMINS` de `api/egresados.js`) y el servidor lo vuelve a verificar con el token (acción `ingresos-base`).
- Una fila por ingreso. Columnas: Cédula, Nombre, Contingente, Año y periodo de ingreso, Estado, Año de salida (retiro o escalafonamiento, según el estado), Teléfono, Correo. Respeta los filtros de la pantalla que se pueden aplicar a la base nominal (programa, especialidad, contingente, periodos, sexo, estado).
- Se arma en `api/_ingresos-base.js` con CONGLOMERADO, Bajas y Ascensos (años de retiro y de escalafonamiento) y Graduados en la ENAP. Estado: Escalafonado, Graduado, Retirado o Activo, en ese orden de prioridad.
- Tampoco el teléfono 6724610 ni 6624610 en ninguna variante, ni teléfonos repetidos en 3 o más personas.
- Nunca se descargan correos genéricos (dependencias o cargos como jpcna@, jpcn@, jcoen@, de relleno, o repetidos en 3 o más personas): lista y reglas en `sinGenericos` de `api/_ingresos-base.js`.
- Teléfono y correo salen de la base de Participantes del SNIES: al subir el CSV en el módulo SNIES se guardan en `SNIES/participantes-contacto.json` (SharePoint). Quien no esté ahí queda en blanco.
- Cada descarga queda en `descargas.json` (quién y cuándo).
