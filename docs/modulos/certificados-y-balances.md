# Certificados y Balances Académicos — reglas de negocio

Reglas definidas por la Oficina de Estadística, vigentes al 2026-11-16.
Si el código difiere de este documento, preguntar antes de cambiar cualquiera de los dos.

## Solicitudes de Certificados
Código en Google Apps Script, fuera de este repo. Público en
escuelanaval.edu.co/certificados; la Aprobación de Certificados se abre desde el Portal
con su login Microsoft.

- El inicio público se ve idéntico al de Concesiones: mismo fondo, mismo cuadro, mismo
  tamaño de tarjetas, encabezado "OFICINA DE ESTADÍSTICA" y botón Resoluciones.
- Pie solo en la pantalla de inicio: © 2026 Escuela Naval de Cadetes "Almirante Padilla"
  y debajo, en cursiva, "Desarrollado por la Oficina de Estadística | PD02 Beyty P. Camargo M.".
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
- Créditos y nombres completos de materias: los del Excel del pénsum, no los del SMA.
- Equivalencias: código exacto, luego equivalente 1, luego equivalente 2.
- El jefe de programa edita códigos, nombres y créditos; nunca notas. Cada cambio queda
  en el registro de auditoría. Una materia del SMA no se asigna dos veces.
- Aprobación: 6,000 en pregrado y 7,000 en posgrado.
- Promedio ponderado con la nota definitiva, no la de habilitación.
- Si perdió y habilitó: NOTA muestra la perdida y HAB. la habilitación.
- Semestre repetido completo: vale el último intento.
- Materia repetida en el MISMO semestre (autora, 01/12/2026): la NOTA, con la que se promedia, es la de la asignatura perdida (menor que el mínimo) y la HAB. es la nota de la ganada (ej.: 5,690 y habilitación 7,150). Si hay varias perdidas, la de mayor nota.
- Periodo de terminación: último periodo con notas en el SMA.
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
- Los balances se guardan siempre en OneDrive. No se envían correos.
