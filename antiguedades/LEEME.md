# Antigüedades ENAP

Módulo del Portal (Estadística › Antigüedades ENAP). HTML/CSS/JS plano, sin compilación.

## Cómo funciona
- `antiguedades/index.html` se abre embebido desde `index.html` (iframe del mismo origen). Pide el token de Microsoft al Portal (`PortalENAP.tokenMicrosoft`).
- `api/antiguedades.js` valida ese token y decide el rol:
  - **ADMIN** (fijos en `ADMINS`): `sea@enap.edu.co`, `jestadisticaplen@enap.edu.co`. Ven todo, cargan datos y gestionan accesos.
  - **CONSULTA**: correos que un ADMIN da de alta en la pestaña Administración. Solo ven las antigüedades.
  - Cualquier otra cuenta: no ve nada y el intento queda en "Intentos de acceso sin permiso".
- Los datos NO están en el repositorio (es público). Viven en SharePoint, en la biblioteca de documentos del mismo sitio que ya usa el Portal, carpeta `Antiguedades/`:
  `datos.json`, `accesos.json`, `intentos.json`.
- Usa las mismas variables de entorno de Vercel que `api/roles.js` (`GRAPH_TENANT_ID`, `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, opcional `GRAPH_SITE_ID`/`GRAPH_SITE_PATH`). La aplicación necesita permiso de aplicación para escribir archivos en el sitio (p. ej. `Sites.ReadWrite.All`).

## Notas de Concesiones
Todas las Notas se carga una sola vez, en Concesiones Especiales. `api/antiguedades.js` las lee de ahí con la acción `notas-concesiones` (solo ADMIN, solo lectura, `{ periodo }` opcional; sin periodo toma el último): OneDrive de `programacion.ditic@enap.edu.co`, carpeta `Solicitud de Concesiones Especiales`, `Configuracion/Periodos/<periodo>/_notas/notas.json` (también busca las dos ubicaciones anteriores). Variables opcionales: `CONCESIONES_DRIVE_USER`, `CONCESIONES_RAIZ`. Administración › fuentes muestra si se puede leer. Los datos no se guardan en el repositorio.

## Primera puesta en marcha
1. Desplegar (Vercel) y abrir el Portal con `jestadisticaplen@enap.edu.co`.
2. Estadística › Antigüedades ENAP › **Administración** › "Datos cargados": elegir el JSON de datos, escribir el periodo y **Cargar datos**.
3. Dar acceso de consulta a quien corresponda.

## Agregar estudiante
Administración › «Agregar estudiante» sirve para quien no aparece en las listas (p. ej. un reingreso). Los datos se escriben en pantalla y se guardan en SharePoint con `guardar-datos`; nunca van en el repositorio. «Revisar» calcula promedios y puesto; solo «Guardar en el servidor» lo agrega. Queda registrado en las ediciones.

## Selección de especialidad
Administración › «Selección de especialidad» lee en el navegador el Excel de notas y lo guarda con `guardar-seleccion` (`Antiguedades/seleccion.json`, solo ADMIN). `datos` lo devuelve (`sel`) solo a quien puede descargar; `armarBD` (`selHoja`) agrega «Sel. Especialidad» y «Cómo se calcula (Sel. Esp.)». Reglas: `docs/modulos/antiguedades.md`.

## Pendiente
- Descarga del Excel "BD Antigüedades <fecha>".
- Carga de Todas las Notas, pérdidas, bajas, Conglomerado y novedades, y cálculo del siguiente semestre dentro del módulo.

---
Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística, Escuela Naval de Cadetes "Almirante Padilla". Derechos morales de autor reservados (Ley 23 de 1982, art. 30).
