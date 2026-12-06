/* Pruebas de permisos de Balances: quién ve y edita qué. Sin red: solo reglas puras del servidor. */
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../../api/balances.js')._test;
const PR = require('../../balances/programas.js');

const jefe = (email, programas) => ({ email, programas, admin: false });
const admin = { email: 'sea@enap.edu.co', programas: null, admin: true };

test('todo programa asignado a una cuenta existe en la lista de programas del módulo', () => {
  const ids = new Set(PR.activos().map((p) => p.id));
  Object.keys(T.PROGRAMAS_DE_CUENTA).forEach((c) => T.PROGRAMAS_DE_CUENTA[c].forEach((id) => assert.ok(ids.has(id), `${c} → ${id} no existe`)));
  Object.keys(T.PROGRAMAS_FACULTAD).forEach((f) => T.PROGRAMAS_FACULTAD[f].forEach((id) => assert.ok(ids.has(id), `${f} → ${id} no existe`)));
});

test('cada programa tiene al menos una cuenta que lo lleve', () => {
  const llevados = new Set([].concat(...Object.values(T.PROGRAMAS_DE_CUENTA)));
  PR.activos().forEach((p) => assert.ok(llevados.has(p.id), `ningún Jefe lleva ${p.id}`));
});

test('cpadm@ (Administración) no ve la Maestría en Gestión Logística creada por la administradora', () => {
  const cpadm = jefe('cpadm@enap.edu.co', T.PROGRAMAS_DE_CUENTA['cpadm@enap.edu.co']);
  const bal = { programaId: 'mae-logistica', por: 'sea@enap.edu.co', deAdmin: true };
  assert.equal(Boolean(T.puedeVer(cpadm, bal)), false);
  assert.equal(Boolean(T.puedeEditar(cpadm, bal)), false);
});

test('posfam@ sí ve y edita la Maestría y la Especialización en Gestión Logística de la administradora', () => {
  const posfam = jefe('posfam@enap.edu.co', T.PROGRAMAS_DE_CUENTA['posfam@enap.edu.co']);
  ['mae-logistica', 'esp-logistica'].forEach((id) => {
    const bal = { programaId: id, por: 'sea@enap.edu.co', deAdmin: true };
    assert.equal(Boolean(T.puedeVer(posfam, bal)), true);
    assert.equal(Boolean(T.puedeEditar(posfam, bal)), true);
  });
  assert.equal(Boolean(T.puedeVer(posfam, { programaId: 'administracion', por: 'sea@enap.edu.co', deAdmin: true })), false);
});

test('un Jefe no ve lo que generó otro Jefe, aunque sea de su programa', () => {
  const cpadm = jefe('cpadm@enap.edu.co', ['administracion']);
  assert.equal(Boolean(T.puedeVer(cpadm, { programaId: 'administracion', por: 'otro@enap.edu.co' })), false);
});

test('quien generó el balance siempre lo ve, aunque ya no lleve ese programa', () => {
  const cpadm = jefe('cpadm@enap.edu.co', ['administracion']);
  assert.equal(Boolean(T.puedeVer(cpadm, { programaId: 'mae-logistica', por: 'cpadm@enap.edu.co' })), true);
});

test('la administradora ve todo; el Decano ve solo lo que le enviaron', () => {
  assert.equal(Boolean(T.puedeVer(admin, { programaId: 'mae-logistica', por: 'x@enap.edu.co' })), true);
  const dec = jefe('dfin@enap.edu.co', []);
  assert.equal(Boolean(T.puedeVer(dec, { programaId: 'administracion', por: 'x@enap.edu.co' })), false);
  assert.equal(Boolean(T.puedeVer(dec, { programaId: 'administracion', por: 'x@enap.edu.co', dec: { correo: 'dfin@enap.edu.co' } })), true);
});

test('una cuenta fuera de la lista usa los programas de su facultad', () => {
  assert.deepEqual(T.programasDeFacultad('Administración').sort(), ['administracion', 'administracion-maritima', 'esp-logistica', 'mae-logistica']);
  assert.deepEqual(T.programasDeFacultad('Ingenieria').sort(), ['ing-electronica', 'ing-naval', 'mae-ing-naval']);
  assert.deepEqual(T.programasDeFacultad('Facultad desconocida'), []);
});

test('aviso del Decano: llega a quien generó el balance y, si fue la administradora, a los Jefes del programa', () => {
  assert.deepEqual(T.destinatariosJefe({ programaId: 'mae-logistica', por: 'cpadm@enap.edu.co' }), ['cpadm@enap.edu.co']);
  const d = T.destinatariosJefe({ programaId: 'mae-logistica', por: 'sea@enap.edu.co', deAdmin: true });
  assert.deepEqual(d.sort(), ['posfam@enap.edu.co', 'sea@enap.edu.co']);
  const cn = T.destinatariosJefe({ programaId: 'cn-infanteria', por: 'sea@enap.edu.co', deAdmin: true }).sort();
  assert.deepEqual(cn, ['cpmim@enap.edu.co', 'jpfim@enap.edu.co', 'sea@enap.edu.co']);
});

test('periodoDeBalance: usa la carpeta, o la fecha de creación (hora de Colombia: ene–jul es 1)', () => {
  assert.equal(T.periodoDeBalance({ ruta: '2026/2026-2/Administración/X - 1' }), '2026-2');
  assert.equal(T.periodoDeBalance({ creado: '2026-07-31T23:00:00-05:00' }), '2026-1');
  assert.equal(T.periodoDeBalance({ creado: '2026-08-01T01:00:00-05:00' }), '2026-2');
});

test('soloNombres: completar el nombre de una asignatura no cuenta como cambio en un balance firmado', () => {
  const a = { ediciones: { x: { nombre: 'Cálcu…', cred: 3 } }, firmas: { jefe: { huella: 'a' } } };
  const b = { ediciones: { x: { nombre: 'Cálculo', cred: 3 } }, firmas: { jefe: { huella: 'b' } } };
  assert.equal(T.soloNombres(a, b), true);
  b.ediciones.x.cred = 4;
  assert.equal(T.soloNombres(a, b), false);
});

test('el Decano no puede firmar más de 40 balances por tanda (el servidor lo rechaza)', async () => {
  const claves = Array.from({ length: 41 }, (_, i) => 'balance:x:' + i);
  await assert.rejects(() => T.A.firmarDecano({ email: 'dfin@enap.edu.co' }, claves), (e) => e.status === 400 && /40/.test(e.message));
});

test('correo al Decano: estudiantes agrupados por programa, con mayúscula inicial y en orden', () => {
  const h = T.listaPorPrograma([
    { prog: 'Maestría en Gestión Logística', nombre: 'QUIMBAYO CAÑÓN FABIÁN FERNANDO' },
    { prog: 'Administración', nombre: 'TORRES BUENO YERSON ALEJANDRO' },
    { prog: 'Maestría en Gestión Logística', nombre: 'GUERRA MERCADO LAURENT YOLIMA' }]);
  assert.ok(h.indexOf('Administración (1)') < h.indexOf('Maestría en Gestión Logística (2)'));
  assert.ok(h.indexOf('Guerra Mercado Laurent Yolima') < h.indexOf('Quimbayo Cañón Fabián Fernando'));
  assert.ok(!/QUIMBAYO/.test(h));
});

test('configuración de cuentas: solo la administradora, y se rechaza lo inválido antes de guardar', async () => {
  const admin = { email: 'sea@enap.edu.co', admin: true }, jefe = { email: 'cpadm@enap.edu.co', admin: false };
  await assert.rejects(() => T.A.leerCuentas(jefe), (e) => e.status === 403);
  await assert.rejects(() => T.A.guardarCuentas(jefe, '[]'), (e) => e.status === 403);
  await assert.rejects(() => T.A.guardarCuentas(admin, 'no es json'), (e) => e.status === 400);
  const fila = (o) => JSON.stringify([Object.assign({ email: 'x@enap.edu.co', facultad: 'Administración', programas: [] }, o)]);
  await assert.rejects(() => T.A.guardarCuentas(admin, fila({ email: 'x@gmail.com' })), (e) => e.status === 400 && /institucional/.test(e.message));
  await assert.rejects(() => T.A.guardarCuentas(admin, fila({ facultad: 'Inventada' })), (e) => e.status === 400);
  await assert.rejects(() => T.A.guardarCuentas(admin, JSON.stringify([{ email: 'a@enap.edu.co', facultad: 'Ingeniería' }, { email: 'A@enap.edu.co', facultad: 'Ingeniería' }])), (e) => e.status === 400 && /repetido/.test(e.message));
});

test('la configuración guardada manda sobre la lista del código, y quitar una cuenta le quita el acceso', () => {
  try {
    T.setCuentasCfg({ cuentas: { 'nuevo@enap.edu.co': { facultad: 'Ingeniería', programas: ['ing-naval'] }, 'cpadm@enap.edu.co': { facultad: 'Administración', programas: ['administracion'] } }, quitadas: ['jcley@enap.edu.co'] });
    const ef = T.cuentasEfectivas();
    assert.deepEqual(ef['nuevo@enap.edu.co'].programas, ['ing-naval']);
    assert.equal(ef['nuevo@enap.edu.co'].siempre, true);
    assert.deepEqual(ef['cpadm@enap.edu.co'].programas, ['administracion']);
    assert.equal(ef['jcley@enap.edu.co'], undefined);
    assert.deepEqual(ef['posfam@enap.edu.co'].programas, ['esp-logistica', 'mae-logistica']);   // lo no tocado sigue igual
  } finally { T.setCuentasCfg({ cuentas: {}, quitadas: [] }); }
});

/* La administradora no firma documentos reales: solo en modo de pruebas (autora, 06/12/2026) */
test('la administradora no puede firmar como Decano fuera del modo de pruebas', async () => {
  await assert.rejects(() => T.CTX.run({ prueba: false, correo: admin.email }, () => T.A.firmarDecano(admin, ['balance:x:1'])), (e) => e.status === 403 && /administradora/.test(e.message));
});

test('«Quitar mis firmas»: solo una administradora y fuera del modo de pruebas', async () => {
  await assert.rejects(() => T.CTX.run({ prueba: false, correo: 'a@enap.edu.co' }, () => T.A.quitarFirmasAdmin(jefe('a@enap.edu.co', ['administracion']), false)), (e) => e.status === 403);
  await assert.rejects(() => T.CTX.run({ prueba: true, correo: admin.email }, () => T.A.quitarFirmasAdmin(admin, false)), (e) => e.status === 403);
});

test('jefesPorPrograma: el nombre del Jefe de cada programa sale del registro de quienes han entrado', () => {
  const T = require('../../api/balances.js')._test;
  const r = T.jefesPorPrograma({ 'cpadm@enap.edu.co': { nombre: 'Ana Pérez' }, 'jdivmecanica@enap.edu.co': { nombre: 'Luis Gómez' } }, T.cuentasEfectivas());
  assert.equal(r['administracion'].nombre, 'Ana Pérez');
  assert.equal(r['ing-naval'].nombre, 'Luis Gómez');
  assert.equal(r['mae-oceanografia'], undefined);   // nadie registrado: no se inventa
});
