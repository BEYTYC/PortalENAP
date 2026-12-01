# Acceso por módulo (Administración de usuarios)

- En «Administración de usuarios», tarjeta «Agregar / editar usuario»: se escribe el correo, se marcan los módulos que se le habilitan y se guarda. El rol es opcional («Sin rol»).
- Los módulos marcados se SUMAN al rol; nadie pierde lo que ya tenía. Las descargas de Excel siguen controladas aparte.
- Se guardan en SharePoint (`Accesos/accesos-modulos.json`), nunca en el repositorio. Endpoint: `api/accesos-modulos.js` (solo ADMIN puede listar y guardar; verificado en el servidor con el token).
- `api/roles.js` devuelve también `modulos`; el menú del Portal desbloquea esos módulos.
- Verificación en servidor: Registro de bajas y Antigüedades ENAP (entra como CONSULTA; desde 01/12/2026 Antigüedades queda abierto a toda cuenta institucional @enap.edu.co como CONSULTA, salvo la lista SIN_ACCESO_ANTIGUEDADES). Los módulos de Apps Script (Concesiones, Certificados, Grados, Balances) validan por su cuenta: aquí solo se desbloquea el menú; si el script exige el correo en su propia lista, hay que agregarlo allí (pedir el código a la autora).
- Catálogo de módulos: constante `MODULOS` en `api/accesos-modulos.js` (mismos nombres que el menú).

## Cuentas que no pueden entrar: solicitar acceso al Portal (26/11/2026)
- `api/roles.js` → `CUENTAS_EXTERNAS`: cuentas de otro dominio que entran sin pedir permiso (hoy `cadiden@escuelanaval.edu.co`). Mantener igual que `CUENTAS_EXTERNAS` en `index.html`.
- Si una cuenta no es `@enap.edu.co` (o está bloqueada), la pantalla de inicio muestra el botón **Solicitar acceso**. La solicitud queda como módulo «Acceso al Portal» en «Solicitudes de acceso» y avisa por correo a jestadisticaplen@.
- Al **Aceptar** ahí, la cuenta queda con «Acceso al Portal» y puede iniciar sesión (`puedeEntrar` en `api/accesos-modulos.js`, usado por todas las APIs). Los módulos siguen concediéndose uno a uno.
