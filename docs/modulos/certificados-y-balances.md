# Certificados y Balances Académicos — reglas de negocio

Reglas definidas por la Oficina de Estadística, vigentes al 2026-12-01.
Si el código difiere de este documento, preguntar antes de cambiar cualquiera de los dos.

## Solicitudes de Certificados
Código en Google Apps Script, fuera de este repo. Público en
escuelanaval.edu.co/certificados; la Aprobación de Certificados se abre desde el Portal
con su login Microsoft.

- El inicio público se ve idéntico al de Concesiones: mismo fondo, mismo cuadro, mismo
  tamaño de tarjetas, encabezado "OFICINA DE ESTADÍSTICA" y botón Resoluciones.
- Pie solo en la pantalla de inicio: © 2026 Escuela Naval de Cadetes "Almirante Padilla"
  y debajo, en cursiva, "Desarrollado por la Oficina de Estadística".
- Las tarjetas de comprobante de pago y formato de entrega aparecen solo después de
  agregar al menos un certificado. "Siguiente" en azul fuerte; gris si no hay certificado.
- La autorización de datos (Ley 1581) va en una tarjeta. "Volver al inicio" arriba a la
  izquierda.
- El valor del comprobante se compara con el total generado. Si no coincide: "revisar",
  y se puede marcar como correcto porque a veces pagan en varios pagos.
- Certificado con plazo de elaboración vencido: correo diario al responsable hasta que
  se elabore.
- Fuente Aptos Display.

## Generación de Balances Académicos
Todo en `balances/` (pantalla, plantillas de pénsum) y `api/balances.js` (servidor en Vercel; ya no está en Google Apps Script). Va en el menú Facultades. Entra cada persona con su cuenta del login del
Portal; por enlace directo redirige al Portal.

- Acceso (29/11/2026): entra la cuenta que tenga una facultad asignada en la lista de
  permisos del Portal (`api/roles.js` devuelve `facultad`), los administradores y quien
  tenga el módulo concedido en «Acceso por módulo». Si no, el Portal muestra «Sin acceso»
  con «Solicitar acceso». Lo verifica el servidor (`api/balances.js`, con el token de Microsoft).
  Cada Jefe de Programa ve solo sus balances; los administradores ven todos y pueden filtrar por programa.
- Habilitado para todos los programas con plantilla, menos la Especialización en
  Política y Estrategia Marítima (`balances/programas.js`).
- Firma de cada persona: el Jefe de Programa y el Decano cargan la imagen de su firma en el botón
  «Mi firma» (PNG o JPG, con opción de quitar el fondo blanco) y la ubican y ajustan de tamaño sobre
  la línea de firma. Se guarda por cuenta en OneDrive (`firma_<huella>.json`, acciones `miFirma`,
  `guardarFirma`, `borrarFirma`, `firmasDe` de `api/balances.js`) y sale en el PDF; ya no hay leyenda
  de «firmado digitalmente». Sin imagen no se puede firmar. La firma del Decano exige imagen también en el servidor.
- Firma del Decano por correo: el Jefe elige los balances firmados y pulsa «Enviar al
  Decano» (correo y nombre del Decano). Le llega un correo desde certificaciones@ que le dice que
  ingrese al Portal y pulse «Firmar Balances Académicos»: a la izquierda la lista de pendientes, a la derecha
  el PDF del balance elegido; puede revisar cualquiera y firmarlo solo o varios a la vez. Su firma
  queda con la imagen, el nombre del balance, fecha y hora. Al firmar, el Jefe recibe un correo.
  Si el balance se reabre, se anula el envío y la firma.
- Facultad del certificado: `FACULTADES` en `programas.js`. Solo están las confirmadas
  (Administración, Esp. y Maestría en Gestión Logística); para los demás programas el
  certificado no se genera hasta completarla.
- Diseño: paleta, botones, campos y ventanas como Concesiones Especiales.
- Cédula, nombres y notas salen del historial pegado del SMA. Se pueden pegar varios
  estudiantes. El programa lo elige el jefe de programa.
- Créditos y nombres completos de materias: los del Excel del pénsum, no los del SMA. El total de créditos del programa es siempre el que dice el TOTAL del Excel (autora, 01/12/2026; ej.: Administración Marítima 138); el bloque de electivas pide lo que falta hasta ese total.
- Electivas: una sola tarjeta «Electivas» (sin créditos en la etiqueta) y un único botón «+ Añadir electiva», centrado en el área de las filas de electivas. Se quitaron las tarjetas de asignaturas manuales, pegar más notas y registro de cambios.
- Equivalencias: código exacto, luego equivalente 1, luego equivalente 2.
- El jefe de programa edita códigos, nombres y créditos; nunca notas. Cada cambio queda
  en el registro de auditoría. Una materia del SMA no se asigna dos veces.
- Aprobación: 6,000 en pregrado y 7,000 en posgrado.
- Promedio ponderado con la nota definitiva, no la de habilitación.
- Si perdió y habilitó: NOTA muestra la perdida y HAB. la habilitación.
- Semestre repetido completo: vale el último intento.
- Materia repetida en el MISMO semestre (autora, 01/12/2026): la NOTA, con la que se promedia, es la de la asignatura perdida (menor que el mínimo) y la HAB. es la nota de la ganada (ej.: 5,690 y habilitación 7,150). Si hay varias perdidas, la de mayor nota.
- Periodo de terminación: último periodo con notas en el SMA, sin pasar del periodo actual (1 = enero–junio, 2 = julio–diciembre); un periodo futuro que traiga el SMA no cuenta (autora, 04/12/2026).
- Vigente si terminó hace menos de 3 años. Vencido: exige marcar balance previo pagado
  y requisitos del pénsum cumplidos antes de firmar.
- No se firma ni descarga un balance incompleto. Solo se descarga firmado.
- PDF en el formato oficial EDUCA-FT-009, Carta (Oficio si es muy grande). Fecha de
  elaboración = día en que se genera.
- Firma del jefe de programa fija sobre su línea; del Decano solo el nombre, editable y
  guardado en el servidor.
- Archivo: `BALANCE ESP LOGÍSTICA - APELLIDOS NOMBRES` o `BALANCE MSC LOGÍSTICA - …`.
- "Firmar todos" con barra de avance y descarga en ZIP, una carpeta por estudiante con
  balance y certificado.
- Certificado de la Sección de Estadística: "vigente de acuerdo con…" o "actualizado de
  acuerdo con…" según el caso. Fuente Aptos Display.
- El jefe de programa puede crear pénsum alternos ("Reforma Pénsum 2023") para
  estudiantes antiguos.
- Los balances se guardan siempre en OneDrive. Los correos (solo la firma del Decano y avisos del Portal) usan el diseño común de `api/_correo-portal.js`: sin «Cordial saludo», aspecto genérico del Portal, fuente Aptos Display. El del Decano dice «Ha recibido un balance académico para su firma digital».
- Pénsum: el jefe de programa puede editar también el pénsum vigente (con «Restablecer»), además de crear alternos.
- Firma: el botón firma solo lo seleccionado («Firmar balance (1)», «Firmar balances (N)»). El administrador/Estadística puede firmar todos los balances, no solo los suyos. Tras firmar, el Decano ve un mensaje centrado con cuántos balances firmó y vuelve al inicio del Portal.
- Botón «Actualizar» (administrador): recarga los balances sin cerrar sesión.
- Sesión: si el equipo recuerda la sesión de Microsoft, el Portal entra solo y quita el cuadro de inicio; si el token vence se muestra una barra «Renovar sesión» en lugar de abrir la ventana de Microsoft.
- Balances: sin animaciones. PDF: no sale el recuadro de observaciones si no hay observaciones, las firmas suben ese espacio y no hay etiqueta vertical «Electivas».
- Cédula del estudiante (autora, 01/12/2026): se acepta cualquier archivo que se cargue, pero se verifica que sea una cédula y de esa persona: el número debe coincidir con el documento del balance (si no, se rechaza y se dice cuál número leyó); si no se lee el número, el nombre debe coincidir. Si apellidos o nombres difieren solo un poco, el certificado usa los de la cédula; si difieren mucho y el número coincide, se mantiene el del balance y se avisa. Cada persona ve el motivo en pantalla.
- Botón «Generar promedio» en azul (botón principal), disponible cuando el Decano ya firmó.
- Electivas (autora, 02/12/2026): el nombre de las electivas va siempre alineado a la izquierda; las líneas de electivas que trae el Excel del pénsum salen siempre (aunque los créditos ya estén completos); y en cada electiva elegida el botón es «Cambiar» (abre la lista para reemplazarla por otra) en vez de «Quitar».
- Misma materia repetida (autora, 02/12/2026): en distintos programas (distintos pegados del SMA) vale la de mayor nota; dentro del mismo programa, en otro semestre, vale la del periodo más reciente. En el mismo semestre sigue la regla de la perdida + habilitación de la ganada.
- Tamaño (autora, 02/12/2026): letra de todo el módulo Balances un punto más pequeña y botones más compactos.
- Pénsum vigente con nombre de reforma (autora, 02/12/2026): en el selector y el encabezado, el vigente de Ingeniería Naval se muestra como «Reforma 2025-1» y el de Ingeniería Electrónica como «Reforma 2021-1» (campo `vigenteNombre` en `balances/programas.js`); los demás programas siguen como «Vigente». Solo cambia el nombre; el pénsum sigue saliendo del Excel del programa.

## Balances: homologaciones y asignaturas agregadas, reglas por caso (06/12/2026)
Resumen para quien genera balances. Cada caso sale marcado en el PDF y, si corresponde, explicado en OBSERVACIONES.

| Caso | Qué se pide | Marca en el PDF | Qué dice OBSERVACIONES |
|---|---|---|---|
| **Homologación** | Programa o curso de origen (lista), nota ≥ 7,500 y equivalencia mínima del 80 %. Del mismo programa o de Ciencias Navales: el motivo es obligatorio. En Ciencias Navales no se aceptan, salvo estudiantes de comisión | `*` | Solo las novedades: menos créditos, origen de un nivel inferior, Curso Básico, mismo programa o Ciencias Navales («De las N asignaturas homologadas, …»). Sin novedad no dice nada |
| **Cargada fuera del SMA** | Programa o curso de origen | `+` | «El balance contiene asignaturas que están por fuera del SMA» |
| **Dirigida** | Programa en el que se vio | `#` | Nota al pie |
| **Examen de suficiencia** | Nota ≥ 8,000 y periodo del examen | `**` | Nota al pie |
| **Diplomado de Actualización** | Periodo y acta de cierre (la nota solo en Ciencias Navales e Infantería de Marina) | `ACT` | Balance previo vigente 3 años y datos del Diplomado |

- **Homologación con nota menor a 7,5, o «No identificada»** (la asignatura no aparece en las notas del origen y no es de un programa externo): el balance **no es válido**. La nota sale en rojo, el promedio dice «NO VÁLIDO», lleva la marca de agua grande «NO VÁLIDO», OBSERVACIONES solo muestra la advertencia en rojo, sin firmas ni QR, y **no se puede descargar** hasta corregirlo (quitar la asignatura o la marca).  *(Desde el 09/12/2026 esta regla rige para los balances nuevos, de cualquier programa que no sea un ciclo propedéutico; los creados antes quedan como estaban: la homologada con nota baja se deja y se dice en las observaciones.)*
- **Repetida:** una asignatura está repetida cuando su código cursado sale más de una vez en el balance, o cuando se homologa desde el mismo programa y su nombre es el de otra fila. Se avisa en OBSERVACIONES.
- **El formato de homologación no se menciona en el PDF**; solo se recuerda en el cuadro al elegir «Homologación».
- **Curso Básico:** no se homologa a pregrado ni a posgrado sin que quede dicho en OBSERVACIONES. De pregrado, Diplomado o curso a posgrado tampoco está prevista.
- **Decidido y aún sin construir (autora, 06/12/2026):** en Administración, Administración Marítima y Maestría en Gestión Logística la homologación no se escribe: se pegan las notas del origen desde el SMA (Curso Básico u otro programa) y solo se elige la asignatura; código, nombre, créditos, nota y periodo se copian de lo pegado. Un balance firmado que tenga algo por corregir pasa a «Pendiente» y se muestra sin firmas; al corregirse recupera las firmas anteriores y queda para descargar.

## Balance previo de los CCP (autora, 14/12/2026)
Opción al generar, solo en los CCP: lleva las asignaturas de Ciencias Navales y las que se añadan de otros programas (homologación, 7,500 y casilla del formato). Sin fecha de terminación ni vencimiento. Lo que no encuentra sale como «POR CURSAR CCP» en otro color (azul). Observación: «Este es un balance previo.», sin vigencia de 3 años (los CCP no pagan el balance previo). Lo firma el Decano como cualquier balance.
