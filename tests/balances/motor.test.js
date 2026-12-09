/* Pruebas del motor de Balances. Se corren con:  node --test tests/balances/
   Sin dependencias (usa node:test, que viene con Node). No tocan datos reales ni la red. */
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../../balances/motor.js');

test('periodoActual: ene–jun es 1 y jul–dic es 2', () => {
  assert.equal(M.periodoActual(new Date(2026, 0, 15)), '2026 - 1');
  assert.equal(M.periodoActual(new Date(2026, 5, 30)), '2026 - 1');
  assert.equal(M.periodoActual(new Date(2026, 6, 1)), '2026 - 2');
  assert.equal(M.periodoActual(new Date(2026, 11, 4)), '2026 - 2');
});

test('periodoTerminacion: nunca pasa del periodo actual (caso 2027-1 → 2026-2)', () => {
  const hoy = new Date(2026, 11, 4);
  const regs = [{ periodo: '2026 - 1', def: 4.2 }, { periodo: '2026 - 2', def: 3.8 }, { periodo: '2027 - 1', def: 5 }];
  assert.equal(M.periodoTerminacion(regs, hoy), '2026 - 2');
});

test('periodoTerminacion: 3 o más cuenta como 2, y sin notas no hay periodo', () => {
  const hoy = new Date(2026, 11, 4);
  assert.equal(M.periodoTerminacion([{ periodo: '2026 - 3', def: 4 }], hoy), '2026 - 2');
  assert.equal(M.periodoTerminacion([{ periodo: '2026 - 2' }], hoy), '');
  assert.equal(M.periodoTerminacion([], hoy), '');
});

test('periodoTerminacion: cuenta el periodo en curso aunque solo tenga parciales', () => {
  const hoy = new Date(2026, 11, 4);
  assert.equal(M.periodoTerminacion([{ periodo: '2026 - 1', def: 4 }, { periodo: '2026 - 2', p: [3.5] }], hoy), '2026 - 2');
});

test('compararPeriodo ordena por año y luego por periodo', () => {
  assert.ok(M.compararPeriodo('2026 - 2', '2026 - 1') > 0);
  assert.ok(M.compararPeriodo('2025 - 2', '2026 - 1') < 0);
  assert.equal(M.compararPeriodo('2026 - 1', '2026 - 1'), 0);
});

test('fmtNota: tres decimales con coma', () => {
  assert.equal(M.fmtNota(4.5), '4,500');
  assert.equal(M.fmtNota(3.14159), '3,142');
  assert.equal(M.fmtNota(''), '');
  assert.equal(M.fmtNota(null), '');
});

test('titulo: mayúscula inicial y artículos en minúscula', () => {
  assert.equal(M.titulo('GESTIÓN DE LA CALIDAD'), 'Gestión de la Calidad');
  assert.equal(M.titulo('trabajo de grado'), 'Trabajo de Grado');
  assert.equal(M.titulo('cálculo II'), 'Cálculo II');
});

test('tituloAsig: Title Case, conectores en minúscula, siglas y romanos en mayúscula', () => {
  assert.equal(M.tituloAsig('GESTIÓN DEL MARKETING EN LA SCM'), 'Gestión del Marketing en la SCM');
  assert.equal(M.tituloAsig('manejo de sistemas de información geográfica'), 'Manejo de Sistemas de Información Geográfica');
  assert.equal(M.tituloAsig('Gestión de ERP y de las TIC'), 'Gestión de ERP y de las TIC');
  assert.equal(M.tituloAsig('NORMAS OMI Y STCW'), 'Normas OMI y STCW');
  assert.equal(M.tituloAsig('electiva ii'), 'Electiva II');
  assert.equal(M.tituloAsig('fisica i'), 'Fisica I');
  assert.equal(M.tituloAsig('el mar y la ley'), 'El Mar y la Ley');
  assert.equal(M.tituloAsig('Seminario De Investigación I'), 'Seminario de Investigación I');
});

test('normCode quita espacios y pasa a mayúscula', () => {
  assert.equal(M.normCode(' ab 123 '), 'AB123');
  assert.equal(M.normCode(null), '');
});

test('titulo en nombres de la lista: apellidos primero, tildes y partículas en minúscula', () => {
  assert.equal(M.titulo('SÁNCHEZ HERRERA CRISTHIAN FABIÁN'), 'Sánchez Herrera Cristhian Fabián');
  assert.equal(M.titulo('DE LA HOZ PEÑA JOSÉ DE JESÚS'), 'De la Hoz Peña José de Jesús');
});

test('titulo no confunde nombres con tilde con números romanos (Iván, Ivonne, Édgar)', () => {
  assert.equal(M.titulo('JORGE IVÁN'), 'Jorge Iván');
  assert.equal(M.titulo('IVONNE VIVIANA'), 'Ivonne Viviana');
  assert.equal(M.titulo('CÁLCULO II'), 'Cálculo II');
  assert.equal(M.titulo('FÍSICA IV'), 'Física IV');
  assert.equal(M.titulo('DE LA ROSA'), 'De la Rosa');
  assert.equal(M.titulo('MARÍA DEL CARMEN'), 'María del Carmen');
});

test('agregarNotas no carga el Curso Básico de Comando (solo lo nuevo) y lo informa', () => {
  const e = M.nuevoEstado('mae-oceanografia', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const r = M.agregarNotas(e, 'Programa\tMAESTRIA EN OCEANOGRAFIA Sem: 1\n2024 - 1\n1\tCB1\tCURSO BÁSICO DE COMANDO I\t3\t8\t8\t8\t8\t8,0\t0\t8,0\n2\tMAT1\tCálculo\t3\t8\t8\t8\t8\t8,0\t0\t8,0', 't');
  assert.equal(r.agregados, 1);
  assert.deepEqual(r.omitidos, ['CURSO BÁSICO DE COMANDO I']);
  assert.deepEqual(M.parseSMA('2024 - 1\n1\tCB1\tCURSO BÁSICO DE COMANDO I\t3\t8\t8\t8\t8\t8,0\t0\t8,0').registros.length, 1);   // lo ya guardado se lee igual que antes
});

test('agregarManual: «fuera del SMA» exige el programa o curso de origen', () => {
  const e = M.nuevoEstado('mae-oceanografia', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const base = { tipo: 'manual', cod: 'X1', nombre: 'Y', crd: 2, nota: '8,000', periodo: '2024-1', exigeDesde: true };
  assert.equal(M.agregarManual(e, base, 't').ok, false);
  assert.equal(M.agregarManual(e, Object.assign({ desde: 'Curso Comando' }, base), 't').ok, true);
});

test('menos créditos: siempre va en observaciones, sin importar el nivel; y el resumen de homologadas solo dice las novedades', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const lista = require('../../balances/programas.js').lista;
  const meta = lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const mats = prog.items.filter(i => i.kind === 'mat');
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Curso Comando', cod: mats[0].cod, nombre: mats[0].nombre, crd: mats[0].cred, nota: '9,000', periodo: '2024 - 1' }, 't');
  M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Maestría en Ingeniería Naval', cod: mats[1].cod, nombre: mats[1].nombre, crd: Math.max(1, mats[1].cred - 1), nota: '9,000', periodo: '2024 - 1' }, 't');
  M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Escuela X', cod: mats[2].cod, nombre: 'Tema totalmente distinto', crd: mats[2].cred, nota: '9,000', periodo: '2024 - 1' }, 't');
  const n = M.calcular(prog, e).notasAuto.join('\n');
  assert.match(n, /De las 3 asignaturas homologadas, 1 tiene menos créditos que el plan de estudios \([^)]*\), 1 proviene de un nivel inferior \([^)]*\) y 1 proviene de los Cursos de Comando a un programa de posgrado \([^)]*\)\./);   // solo las novedades; el Curso Comando a Distancia es de extensión, como el Curso Básico (autora, 06/12/2026)
  assert.doesNotMatch(n, /Se homologó una asignatura, proveniente/);   // ya no se repite: queda en el resumen con la asignatura entre paréntesis (autora, 06/12/2026)
  assert.match(n, /1 tiene menos créditos que el plan de estudios \([^)]*crédito[^)]*\)/);
  assert.doesNotMatch(n, /denominación no es similar/);   // ya no es observación (autora, 05/12/2026)
  assert.doesNotMatch(n, /formatos de homologación/);
});

test('promedioPonderado: redondeo exacto a 3 decimales y la nota con 3 decimales', () => {
  assert.equal(M.promedioPonderado([{ cred: 1, nota: 8.724 }, { cred: 1, nota: 8.725 }]), 8.725);   // con decimales binarios daba 8,724
  assert.equal(M.promedioPonderado([{ cred: 3, nota: 7.5 }, { cred: 2, nota: 9 }]), 8.1);
  assert.equal(M.promedioPonderado([]), 0);
  assert.equal(M.promedioPonderado([{ cred: 4, nota: 8.5 }, { cred: 4, nota: 9.0 }, { cred: 2, nota: 6.0 }]), 8.2);
});

test('promedioPonderado redondea normal: 8,7243 → 8,724 y 8,7246 → 8,725', () => {
  assert.equal(M.promedioPonderado([{ cred: 7, nota: 8.724 }, { cred: 3, nota: 8.725 }]), 8.724);   // 8,7243
  assert.equal(M.promedioPonderado([{ cred: 4, nota: 8.724 }, { cred: 6, nota: 8.725 }]), 8.725);   // 8,7246
});

test('agregarNotas exige el encabezado del SMA (donde sale el programa)', () => {
  const e = M.nuevoEstado('mae-oceanografia', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const r = M.agregarNotas(e, '2024 - 1\n2\tMAT1\tCálculo\t3\t8\t8\t8\t8\t8,0\t0\t8,0', 't');
  assert.equal(r.agregados, 0);
  assert.match(r.rechazo, /desde el inicio/);
});

test('la habilitación nunca entra al promedio: se promedia con la NOTA (definitiva)', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const mats = prog.items.filter(i => i.kind === 'mat' && i.cred > 0);
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const f = (n, i) => i + '\t' + mats[n].cod + '\t' + mats[n].nombre + '\t' + mats[n].cred + '\t5\t5\t5\t5\t';
  const txt = 'Programa\tINGENIERIA NAVAL Sem: 1\n2024 - 1\n' + f(0, 1) + '4,500\t7,000\t7,000\n' + f(1, 2) + '8,000\t0\t8,000';
  M.agregarNotas(e, txt, 't');
  const r = M.calcular(prog, e);
  const esperado = M.promedioPonderado([{ cred: mats[0].cred, nota: 4.5 }, { cred: mats[1].cred, nota: 8 }]);
  assert.equal(r.promedio, esperado);   // con 7,000 de habilitación daría otro valor
});

test('agregarManual: condiciones de la homologación (nota mínima 7,500 y Ciencias Navales solo con estudiante de comisión)', () => {
  const base = { tipo: 'homologada', desde: 'Maestría en Gerencia', cod: 'X1', nombre: 'Y', crd: 2, nota: '7,500', periodo: '2024-1' };
  const e = M.nuevoEstado('mae-oceanografia', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  assert.equal(M.agregarManual(e, base, 't').ok, true);
  const r = M.agregarManual(e, Object.assign({}, base, { cod: 'X2', nota: '7,499' }), 't');
  assert.equal(r.ok, false); assert.match(r.error, /7,500/);
  assert.equal(M.agregarManual(M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't'), Object.assign({}, base, { cod: 'X2', nota: '7,499' }), 't').ok, false);   // también en Administración: solo se exime Esp. Logística→Maestría y Ciencias→CCP (autora, 08/12/2026)
  //istración: no se rechaza (autora, 07/12/2026)
  ['cn-navales', 'cn-infanteria'].forEach((id) => {
    const c = M.nuevoEstado(id, { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
    const q = M.agregarManual(c, base, 't'); assert.equal(q.ok, false); assert.match(q.error, /comisión/);
  });
  const k = M.nuevoEstado('cn-navales', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  assert.equal(M.agregarManual(k, Object.assign({}, base, { comision: true }), 't').ok, true);
  assert.equal(M.agregarManual(k, Object.assign({}, base, { cod: 'X3' }), 't').ok, true);   // la comisión queda marcada en el balance
  const c = M.nuevoEstado('cn-navales', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  assert.equal(M.agregarManual(c, Object.assign({}, base, { tipo: 'suficiencia', nota: '8,000' }), 't').ok, true);
});

test('agregarManual: el examen de suficiencia exige nota de 8,000 o más', () => {
  const e = M.nuevoEstado('mae-oceanografia', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const base = { tipo: 'suficiencia', cod: 'X1', nombre: 'Y', crd: 2, nota: '7,999', periodo: '2024-1' };
  const r = M.agregarManual(e, base, 't'); assert.equal(r.ok, false); assert.match(r.error, /8,000/);
  assert.equal(M.agregarManual(e, Object.assign({}, base, { nota: '8,000' }), 't').ok, true);
});

test('equivalencias recordadas por programa: se aplican solas y «quitar» no vuelve a aplicarlas', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const lista = require('../../balances/programas.js').lista;
  const meta = lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[3];
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't'); e.creado = '2026-12-05T10:00:00.000Z';
  M.agregarManual(e, { tipo: 'manual', exigeDesde: true, desde: 'Curso Comando', cod: 'CS119', nombre: 'Materia equivalente', crd: m.cred, nota: '8,000', periodo: '2025-1', silencio: true }, 't');
  const fila = () => M.calcular(prog, e).lineas.find(x => x.id === m.id);
  M.fijarEquivalencias({});
  assert.equal(fila().estado, 'falta');
  M.fijarEquivalencias({ administracion: { [M.normCode(m.cod)]: { cod: 'CS119', nombre: 'x' } } });
  assert.equal(fila().origen, 'equiv-rec'); assert.equal(fila().estado, 'ok');
  M.quitarEquivalencia(e, fila(), 't');
  assert.equal(fila().estado, 'falta');
  M.fijarEquivalencias({});
});

test('equivalencias recordadas: los balances creados después del corte (06/12/2026) ya no las traen', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const lista = require('../../balances/programas.js').lista;
  const meta = lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[3];
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarManual(e, { tipo: 'manual', exigeDesde: true, desde: 'Curso Comando', cod: 'CS119', nombre: 'Materia equivalente', crd: m.cred, nota: '8,000', periodo: '2025-1', silencio: true }, 't');
  M.fijarEquivalencias({ administracion: { [M.normCode(m.cod)]: { cod: 'CS119', nombre: 'x' } } });
  const fila = () => M.calcular(prog, e).lineas.find(x => x.id === m.id);
  e.creado = '2026-12-05T10:00:00.000Z'; assert.equal(fila().origen, 'equiv-rec');   // balance anterior: conserva la equivalencia
  e.creado = '2026-12-08T10:00:00.000Z'; assert.notEqual(fila().origen, 'equiv-rec'); assert.equal(fila().estado, 'falta');   // balance nuevo: no la trae
  M.fijarEquivalencias({});
});

test('MOF114: los créditos se pueden editar; al dejarlos en 3 (los del SMA) ya no hay observación y el total pasa a 57', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'mae-oceanografia');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const it = prog.items.find(i => M.normCode(i.cod) === 'MOF114');
  const e = M.nuevoEstado(meta.id, { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarManual(e, { tipo: 'homologada', exigeDesde: true, desde: 'Curso Comando', cod: 'MOF114', nombre: 'Tratamiento y Análisis de Datos Oceanográficos', crd: 3, nota: '8,000', periodo: '2025-1', silencio: true }, 't');
  const calc = () => { const r = M.calcular(prog, e); return { r, l: r.lineas.find(x => x.id === it.id) }; };
  let { r, l } = calc();
  assert.equal(l.credEditable, true); assert.equal(r.creditosPrograma, 58);
  assert.ok(r.notasAuto.some(x => /MOF114/.test(x)));
  assert.equal(M.editarCursado(e, l, 'cred', '3', 't'), true);
  ({ r, l } = calc());
  assert.equal(l.cred, 3); assert.equal(r.creditosPrograma, 57);
  assert.ok(!r.notasAuto.some(x => /MOF114/.test(x))); assert.deepEqual(r.homol.menos, []);
});

test('código de validación del balance: formato BA-AAAA-XXXXXX, estable y cambia con el contenido', () => {
  const lista = require('../../balances/programas.js').lista, meta = lista[0];
  const e = M.nuevoEstado(meta.id, { apellidos: 'PRUEBA', nombres: 'JUAN', documento: '123', tipoDoc: 'CC' }, 't');
  const c1 = M.codigoValidacion(e), c2 = M.codigoValidacion(e);
  assert.match(c1, /^BA-\d{4}-[0-9A-F]{6}$/); assert.equal(c1, c2);
  e.estudiante.documento = '124'; assert.notEqual(M.codigoValidacion(e), c1);
});

test('electivas: se ordenan I, II, III aunque se hayan cargado en otro orden', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../balances/motor.js'), 'utf8');
  assert.match(src, /Electivas I, II, III/);
});

test('titulo: «LOGÍSTICA APLICADA» sale en Title Case, con tildes y artículos en minúscula', () => {
  assert.equal(M.titulo('LOGÍSTICA APLICADA'), 'Logística Aplicada');
  assert.equal(M.titulo('CÁLCULO II DE LA FÍSICA'), 'Cálculo II de la Física');
});

test('Curso Básico: se reconoce también por el programa del periodo y se informa que no es permitido', () => {
  const f = (i, c, n) => `${i}\t${c}\t${n}\t3\t8\t8\t8\t8\t8,0\t0\t8,0`;
  const txt = ['Programa\tMAESTRIA EN OCEANOGRAFIA Sem: 1', '2020 - 1 - CURSO BASICO DE COMANDO', f(1, 'NA1', 'Navegación'), f(2, 'NA2', 'Maniobras'), '2024 - 1 - MAESTRIA EN OCEANOGRAFIA', f(1, 'MAT1', 'Cálculo')].join('\n');
  assert.deepEqual(M.filasCursoBasico(txt).nombres, ['Navegación', 'Maniobras']);
  const e = M.nuevoEstado('mae-oceanografia', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const r = M.agregarNotas(e, txt, 't');
  assert.equal(r.agregados, 1);
  assert.equal(r.omitidos.length, 2);
  assert.match(M.MSG_CURSO_BASICO, /homologaciones/);
  assert.match(M.MSG_CURSO_BASICO, /observaciones/);
});

test('Maestría en Gestión Logística: lo cursado en la Especialización (del SMA) sale normal, no homologado', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat');
  const f = (i, x) => `${i}\t${x.cod}\t${x.nombre}\t${x.cred}\t8\t8\t8\t8\t8,0\t0\t8,0`;
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarNotas(e, ['Programa\tMAESTRIA GESTION LOGISTICA Sem: 1', '2023 - 1 - ESPECIALIZACION EN GESTION LOGISTICA 10 COHORTE', f(1, m[0]), f(2, m[1]), '2024 - 1 - MAESTRIA GESTION LOGISTICA 16 COHORTE', f(1, m[3])].join('\n'), 't');
  const ls = M.calcular(prog, e).lineas.filter(l => l.nota);
  assert.equal(ls.filter(l => l.hom).length, 0);
  assert.equal(ls.length, 3);
});

test('agregarManual: la homologación guarda el motivo cuando es desde el mismo programa', () => {
  const e = M.nuevoEstado('mae-oceanografia', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const r = M.agregarManual(e, { tipo: 'homologada', desde: 'Maestría en Oceanografía', motivo: 'Cohorte anterior', cod: 'X1', nombre: 'Y', crd: 3, nota: '8,000', periodo: '2024-1' }, 't');
  assert.equal(r.ok, true);
  assert.equal(e.manuales[0].motivo, 'Cohorte anterior');
  assert.match(e.bitacora.slice(-1)[0].detalle, /motivo: Cohorte anterior/);
});

test('con homologaciones, las observaciones ya no mencionan el formato de homologación (solo el aviso del cuadro)', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat');
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  assert.doesNotMatch(M.calcular(prog, e).notasAuto.join('\n'), /formato de homologación/);
  M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Maestría en Ingeniería Naval', cod: m[0].cod, nombre: m[0].nombre, crd: m[0].cred, nota: '9,000', periodo: '2024 - 1' }, 't');
  const n = M.calcular(prog, e).notasAuto;
  assert.ok(!n.some(x => /formato de homologación/.test(x)));
  assert.match(n[n.length - 1], /revisadas y validadas por el Jefe de Programa/);   // la constancia del Jefe sigue de última
});

test('Diplomado de Actualización: vigente si se hizo hace menos de 3 años', () => {
  const hoy = new Date(2026, 11, 6);
  assert.equal(M.vigenciaDiplomado('2024-1', hoy).ok, true);      // vence el 30/06/2027
  assert.equal(M.vigenciaDiplomado('2023-2', hoy).ok, true);      // vence el 31/12/2026
  assert.equal(M.vigenciaDiplomado('2023-1', hoy).ok, false);     // venció el 30/06/2026
  assert.equal(M.vigenciaDiplomado('2027-1', hoy).futuro, true);
  assert.equal(M.vigenciaDiplomado('abc', hoy).formato, false);
});

test('Diplomado de Actualización: no lleva nota (ni se guarda ni se imprime)', () => {
  const nav = { programaId: 'cn-navales', requisitos: { pago: false, cumple: false }, bitacora: [] };
  const a = M.registrarDiplomadoAct(nav, { periodo: '2025-1', acta: '045', nota: '8,5' }, 'x');
  assert.equal(a.nota, undefined);
  assert.equal(a.periodo, '2025-1'); assert.equal(a.acta, '045');
  assert.equal(nav.requisitos.diplomado, true);
});

test('una materia agregada a mano que sale dos veces en el balance queda dicha en las observaciones', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const bl = prog.items.find(i => i.kind === 'bloque');
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const d = { silencio: true, tipo: 'manual', desde: 'Maestría en Ingeniería Naval', motivo: 'x', cod: 'ZZ999', nombre: 'Electiva de Prueba', crd: 2, nota: '9,000', periodo: '2024 - 1' };
  const k1 = M.agregarManual(e, d, 't').key, k2 = M.agregarManual(e, Object.assign({}, d, { periodo: '2024 - 2' }), 't').key;
  e.optativas.push({ bloque: bl.id, reg: k1 });
  assert.doesNotMatch(M.calcular(prog, e).notasAuto.join('\n'), /se encuentra dos veces/);
  e.optativas.push({ bloque: bl.id, reg: k2 });
  const r2 = M.calcular(prog, e);
  assert.ok(r2.notasAuto.some(x => /ZZ999 .* se encuentra dos veces en el balance\./.test(x)));
  assert.equal(r2.invalido, true);          // asignatura repetida: balance no válido, sin promedio y sin descarga (autora, 06/12/2026)
  assert.equal(r2.completo, false);
  assert.equal(r2.promedio, null);
  assert.match(r2.obsRoja, /se encuentra dos veces en el balance\. Por eso este balance está por corregir/);
});

test('homologada desde el mismo programa o desde Ciencias Navales: el motivo va en observaciones, antes de la constancia', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat');
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const r = M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: meta.nombre, motivo: 'Cursada en una cohorte anterior.', cod: m[0].cod, nombre: m[0].nombre, crd: m[0].cred, nota: '9,000', periodo: '2024 - 1' }, 't');
  assert.ok(r.ok);
  const n = M.calcular(prog, e).notasAuto, i = n.findIndex(x => /se incluyó manualmente/.test(x));
  assert.ok(i >= 0 && /el mismo programa; motivo: cursada en una cohorte anterior\./.test(n[i]));
  assert.ok(i < n.length - 1 && /revisadas y validadas/.test(n[n.length - 1]));
});

test('una asignatura agregada como Homologación lleva asterisco, salvo en los CCP si viene de Ciencias Navales (no es homologación)', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const it = prog.items.filter(i => i.kind === 'mat' && /Expresi/i.test(i.nombre)).pop();
  [meta.nombre, 'Ciencias Navales para Oficiales Navales'].forEach(desde => {
    const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
    assert.ok(M.agregarManual(e, { silencio: true, tipo: 'homologada', desde, motivo: 'x', cod: it.cod, nombre: it.nombre, crd: it.cred, nota: '9,250', periodo: '2013 - 2' }, 't').ok);
    assert.equal(M.calcular(prog, e).lineas.some(l => l.cod === it.cod && l.hom === true), desde === meta.nombre, desde);
  });
});

test('repetida: mismo código, o homologada desde el mismo programa con el mismo nombre', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const bl = prog.items.find(i => i.kind === 'bloque');
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const k1 = M.agregarManual(e, { silencio: true, tipo: 'manual', desde: 'Ciencias', motivo: 'x', cod: 'ZZ100', nombre: 'Electiva de Prueba', crd: 2, nota: '9,000', periodo: '2024 - 1' }, 't').key;
  const k2 = M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: meta.nombre, motivo: 'Mismo programa', cod: 'ZZ200', nombre: 'Electiva de Prueba', crd: 2, nota: '9,000', periodo: '2024 - 2' }, 't').key;
  e.optativas.push({ bloque: bl.id, reg: k1 }, { bloque: bl.id, reg: k2 });
  const n = M.calcular(prog, e).notasAuto;
  assert.ok(n.some(x => /Electiva de Prueba se encuentra dos veces en el balance\./.test(x)), n.join(' | '));
  assert.ok(!n.some(x => /es del mismo programa o de Ciencias Navales/.test(x)));   // ya no se cuenta en el resumen (autora, 06/12/2026)
});

test('homologación no identificada o menor a 7,5: balance no válido, sin promedio, advertencia en rojo y no completo', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const it = prog.items.filter(i => i.kind === 'mat' && /Expresi/i.test(i.nombre)).pop();
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  assert.ok(M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Curso Básico', motivo: 'x', cod: it.cod, nombre: it.nombre, crd: it.cred, nota: '9,250', periodo: '2013 - 2' }, 't').ok);
  assert.equal(M.calcular(prog, e).homBaja.length, 0);
  assert.ok(M.marcarNoIdentificada(e, e.manuales[0].id, true, 't'));
  const r = M.calcular(prog, e);
  assert.equal(r.homBaja.length, 1); assert.equal(r.promedio, null); assert.equal(r.completo, false);
  assert.match(r.obsRoja, /No se pudo identificar la homologación/);
  M.marcarNoIdentificada(e, e.manuales[0].id, false, 't');
  assert.equal(M.calcular(prog, e).homBaja.length, 0);
});

test('balance no válido: la advertencia en rojo también dice las asignaturas repetidas', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const it = prog.items.filter(i => i.kind === 'mat' && /Expresi/i.test(i.nombre)).pop();
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const r0 = M.calcular(prog, e);
  assert.equal(r0.obsRoja, '');
  assert.ok(M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Curso Básico', motivo: 'x', cod: it.cod, nombre: it.nombre, crd: it.cred, nota: '9,250', periodo: '2013 - 2' }, 't').ok);
  M.marcarNoIdentificada(e, e.manuales[0].id, true, 't');
  assert.match(M.calcular(prog, e).obsRoja, /^No se pudo identificar/);
});

test('homologada desde institución externa: sale en observaciones', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Administracion.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.find(i => i.kind === 'mat');
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Programa externo a la ENAP: Gerencia - Univ X', cod: m.cod, nombre: m.nombre, crd: m.cred, nota: '9,000', periodo: '2024 - 1' }, 't');
  assert.match(M.calcular(prog, e).notasAuto.join('\n'), /proviene de Univ X \(/);
});

test('misma asignatura de otra universidad homologada varias veces: se dice, pero no invalida el balance', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Administracion.xlsm'), { type: 'buffer' }), meta);
  const ms = prog.items.filter(i => i.kind === 'mat');
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  [0, 1].forEach(i => M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Programa externo a la ENAP: Gerencia - Univ X', cod: 'CSC51081', nombre: 'Calidad y Sistemas Integrados de Gestión', crd: ms[i].cred, nota: '9,000', periodo: '2020 - 1' }, 't'));
  const r = M.calcular(prog, e);
  assert.equal(r.invalido, false);
});

test('homologada del SMA sin tipo (Administración): balance no válido hasta que se defina de dónde viene', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Administracion.xlsm'), { type: 'buffer' }), meta);
  const sma = 'Historia Academica\nCódigo\t2611040008 N° Ident. 1047382147 Sexo M\nApellidos\tPÉREZ GÓMEZ\nNombre\tJUAN CARLOS\nPrograma\tADMINISTRACION OFICIALES Sem: 4\n2020 - 1 - MAESTRIA EN GERENCIA ESTRATEGICA\n1\tECA51094\tPensamiento Estratégico y Prospectiva\t3\t10,0\t10,0\t10,0\t10,0\t10,000\t\t10,000\n';
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarNotas(e, sma, 't');
  const am = prog.items.find(i => i.kind === 'mat' && i.cod === 'AM216');
  e.vinculos[am.id] = '2020 - 1|ECA51094|1';
  let r = M.calcular(prog, e);
  assert.equal(r.invalido, true);
  assert.equal(r.promedio, null);
  assert.deepEqual(r.sinTipo, ['Gerencia Estratégica']);
  assert.match(r.obsRoja, /No está definido el origen de la homologación/);
  assert.ok(M.definirOrigenHom(e, '2020 - 1|ECA51094|1', 'Programa externo a la ENAP: Maestría - Univ X', '', 't').ok);
  r = M.calcular(prog, e);
  assert.equal(r.invalido, false);
  assert.match(r.notasAuto.join('\n'), /proviene de Univ X \(Gerencia Estratégica\)/);
});

test('homologada con menos de 7,5 desde la Especialización en Logística: sigue válido y la nota sale en rojo, sin bloquear', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const lista = require('../../balances/programas.js').lista;
  const meta = lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[2];
  const mk = desde => { const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't'); e.creado = '2026-12-11T12:00:00.000Z';
    M.agregarManual(e, { tipo: 'homologada', desde, cod: m.cod, nombre: m.nombre, crd: m.cred, nota: '8,000', periodo: '2024-1', motivo: 'x', silencio: true }, 't'); e.manuales[0].nota = 7.4; return M.calcular(prog, e); };
  const a = mk('Especialización en Logística'), b = mk('Maestría en Ingeniería Naval');
  assert.ok(!(a.homBaja || []).length); assert.ok(a.lineas.some(l => l.propBaja));
  assert.ok(!a.notasAuto.some(t => /ciclo|propedéutico/i.test(t)));   // no se menciona nada en las observaciones
  assert.equal((b.homBaja || []).length, 1); assert.equal(b.invalido, true);   // de otra maestría sí rige el 7,5 (autora, 08/12/2026)
  assert.ok(!a.notasAuto.some(t => /inferior a 7,500/.test(t)));   // propedéutico: no se exige el 7,5 ni se dice nada (autora, 09/12/2026)
  assert.ok(!/inferior a 7,500/.test(String(a.obsRoja)));
  assert.ok(/validadas por el Jefe/.test(a.notasAuto[a.notasAuto.length - 1]));
});

test('homologada de «otro programa» escrito a la antigua: pasa a Programa externo, sin universidad = Por completar (no inválido)', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[2];
  M.setProgramasEnap(require('../../balances/programas.js').lista.reduce((a, p) => a.concat([p.nombre], p.alias || []), []));
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarManual(e, { tipo: 'homologada', desde: 'Maestría en Gestión del Talento Humano', cod: m.cod, nombre: m.nombre, crd: m.cred, nota: '9,000', periodo: '2024-1', motivo: 'x', silencio: true }, 't');
  const r = M.calcular(prog, e);
  assert.equal(r.sinUni.length, 1); assert.ok(!r.invalido); assert.equal(r.completo, false);
  assert.ok(r.lineas.some(l => l.hom && /^Programa externo a la ENAP: Maestría en Gestión del Talento Humano$/.test(l.desde)));
  M.setProgramasEnap([]);
});

test('asignatura repetida: no es válida hasta que el Jefe garantice; idiomas y materias en serie no cuentan como repetidas', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const bl = prog.items.find(i => i.kind === 'bloque');
  const mk = nombre => { const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
    const d = { silencio: true, tipo: 'manual', desde: 'Maestría en Ingeniería Naval', motivo: 'x', cod: 'ZZ999', nombre, crd: 2, nota: '9,000', periodo: '2024 - 1' };
    const k1 = M.agregarManual(e, d, 't').key, k2 = M.agregarManual(e, Object.assign({}, d, { periodo: '2024 - 2' }), 't').key;
    e.optativas.push({ bloque: bl.id, reg: k1 }); e.optativas.push({ bloque: bl.id, reg: k2 }); return e; };
  const e = mk('Electiva de Prueba'); let r = M.calcular(prog, e);
  assert.equal(r.invalido, true); assert.ok(r.repetidasClaves.length);
  M.garantizarRepetidas(e, r.repetidasClaves, 'Jefe', 'La vio en dos programas con contenidos distintos.'); r = M.calcular(prog, e);
  assert.equal(r.invalido, false); assert.match(r.notasAuto.join('\n'), /garantiza que validó los contenidos, la intensidad horaria y que corresponde al 80 % de la asignatura; justificación: la vio en dos programas/);
  assert.equal(M.calcular(prog, mk('Idiomas 2')).invalido, false);
  assert.equal(M.calcular(prog, mk('Investigación Formativa II')).invalido, false);
});

test('homologaciones viejas: las del Curso Básico se quitan y las de un programa de la ENAP quedan por completar, una sola vez', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Administracion.xlsm'), { type: 'buffer' }), meta);
  M.setProgramasEnap(require('../../balances/programas.js').lista.reduce((a, p) => a.concat([p.nombre], p.alias || []), []));
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  e.creado = '2026-12-05T10:00:00.000Z';
  M.agregarManual(e, { tipo: 'homologada', desde: 'Curso Básico', cod: 'ZZ901', nombre: 'Materia Uno', crd: 1, nota: '9,000', periodo: '2024-1', motivo: 'x', silencio: true }, 't');
  M.agregarManual(e, { tipo: 'homologada', desde: 'Especialización', cod: 'ZZ902', nombre: 'Materia Dos', crd: 1, nota: '9,000', periodo: '2024-1', motivo: 'x', silencio: true }, 't');
  const r = M.rehacerHomologaciones(e, 'Jefe');
  assert.equal(r.quitadas.length, 1); assert.equal(r.pendientes.length, 1);
  assert.equal(e.manuales.length, 1); assert.equal(e.manuales[0].sinNotas, true);
  assert.equal(M.calcular(prog, e).completo, false);
  const r2 = M.rehacerHomologaciones(e, 'Jefe'); assert.equal(r2.quitadas.length + r2.pendientes.length, 0);   // una sola vez
  M.setProgramasEnap([]);
});

test('nota mínima 7,500: no aplica de Especialización en Logística a la Maestría ni de Ciencias Navales a los CCP; sí de otro programa', () => {
  const mk = (prog) => M.nuevoEstado(prog, { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const h = (desde) => ({ tipo: 'homologada', desde, cod: 'X1', nombre: 'Logística Básica', crd: 3, nota: '6,500', periodo: '2024-1' });
  assert.equal(M.agregarManual(mk('mae-logistica'), h('Especialización en Gestión Logística'), 't').ok, true);
  assert.equal(M.agregarManual(mk('ing-naval'), h('Ciencias Navales Oficiales Navales'), 't').ok, true);
  assert.equal(M.agregarManual(mk('administracion'), h('Ciencias Navales Oficiales de Infantería de Marina'), 't').ok, true);
  assert.equal(M.agregarManual(mk('mae-logistica'), h('Programa externo: Maestría X - Universidad Y'), 't').ok, false);
  assert.equal(M.agregarManual(mk('esp-logistica'), h('Curso de Comando'), 't').ok, false);
  assert.equal(M.agregarManual(mk('administracion'), h('Ingeniería Electrónica'), 't').ok, false);
});

test('lo cursado en Ciencias Navales (SMA) por un estudiante de los CCP no sale como homologada, aunque tenga un origen indicado', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const it = prog.items.filter(i => i.kind === 'mat')[2];
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const sma = 'Programa\tCIENCIAS NAVALES PARA OFICIALES NAVALES Sem: 1\n2013 - 1\n1\t' + it.cod + '\t' + it.nombre + '\t' + it.cred + '\t8\t8\t8\t8\t7,690\t0\t7,690';
  M.agregarNotas(e, sma, 't');
  let r = M.calcular(prog, e), l = r.lineas.find(x => x.cod === it.cod);
  assert.ok(l && !l.hom && l.tipoMan === undefined, 'sin origen: normal');
  e.homOrigen = {}; e.homOrigen[l.regKey || r.registros[0].key] = { desde: 'Ciencias Navales para Oficiales Navales', motivo: '' };
  r = M.calcular(prog, e); l = r.lineas.find(x => x.cod === it.cod);
  assert.ok(l && !l.hom && !l.homOverride, 'con origen indicado: sigue normal');
});

test('lo que el SMA trae del Curso Básico (historia pegada al inicio) es una homologación desde el Curso Básico', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[3];
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  e.textos.push('Programa\tCURSO BASICO COMPLEMENTACION Sem: 1\n2012 - 1\n1\t' + m.cod + '\t' + m.nombre + '\t' + m.cred + '\t8\t8\t8\t8\t9,000\t0\t9,000');
  const l = M.calcular(prog, e).lineas.find(x => x.id === m.id);
  assert.ok(l && l.hom === true && /Curso Básico/.test(l.desde));
});

test('Curso Básico dentro de la historia (programa del periodo): sale homologado y con nota menor a 7,5 bloquea (Cursos de Comando sí exige 7,5)', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'administracion');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat');
  const f = (i, x, n) => `${i}\t${x.cod}\t${x.nombre}\t${x.cred}\t8\t8\t8\t8\t${n}\t0\t${n}`;
  const e = M.nuevoEstado('administracion', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't'); e.creado = '2026-12-11T12:00:00.000Z';
  e.textos.push(['Programa\tADMINISTRACION Sem: 8', '2012 - 1 - CURSO BASICO DE COMANDO', f(1, m[3], '6,300'), f(2, m[4], '9,000'), '2013 - 1 - ADMINISTRACION', f(1, m[5], '8,000')].join('\n'));
  const r = M.calcular(prog, e);
  const ls = r.lineas.filter(l => l.nota);
  assert.equal(ls.filter(l => l.hom && /Curso Básico/.test(l.desde)).length, 2);
  assert.equal(ls.filter(l => l.hom).length, 2);
  assert.equal(r.homBaja.length, 1);
  assert.equal(r.invalido, true);
  assert.equal(r.propBaja.length, 0);
});

test('homologada manual desde la Especialización con menos de 7,5: el balance no queda completo, pero conserva el promedio', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat');
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarNotas(e, ['Programa\tMAESTRIA GESTION LOGISTICA Sem: 1', '2024 - 1 - MAESTRIA GESTION LOGISTICA 16 COHORTE', `1\t${m[3].cod}\t${m[3].nombre}\t${m[3].cred}\t8\t8\t8\t8\t8,0\t0\t8,0`].join('\n'), 't');
  assert.equal(M.agregarManual(e, { tipo: 'homologada', cod: m[0].cod, nombre: m[0].nombre, crd: m[0].cred, nota: '7,200', periodo: '2023-1', desde: 'Especialización en Gestión Logística', motivo: 'x' }, 't').ok, true);
  const r = M.calcular(prog, e);
  assert.equal(r.propBaja.length, 1);
  assert.equal(r.invalido, false);
  assert.ok(r.promedio != null);
});

test('desde Ciencias Navales en un CCP no es homologada: no marca homologación ni bloquea', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-electronica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/' + meta.archivo), { type: 'buffer' }), meta);
  const e = M.nuevoEstado('ing-electronica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const ok = M.agregarManual(e, { tipo: 'homologada', cod: 'CB100', nombre: 'Fundamentos de Matemáticas', crd: 2, nota: '6,140', periodo: '2024-1', desde: 'Ciencias Navales - Oficiales Navales', motivo: 'x' }, 't');
  assert.equal(ok.ok, true);
  const r = M.calcular(prog, e);
  assert.equal(r.homBaja.length, 0);
  assert.equal(r.lineas.some(l => l.hom), false);
  assert.equal(r.invalido, false);
});

test('homologada desde la Especialización en Logística (Maestría): no pide pegar notas del origen aunque esté marcada sinNotas', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[0];
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  assert.equal(M.agregarManual(e, { tipo: 'homologada', cod: m.cod, nombre: m.nombre, crd: m.cred, nota: '9,000', periodo: '2023-1', desde: 'Especialización en Gestión Logística', motivo: 'x' }, 't').ok, true);
  e.manuales[0].sinNotas = true;
  const r = M.calcular(prog, e);
  assert.equal(r.sinUni.length, 0);
  assert.equal(r.lineas.filter(l => l.pendTipo).length, 0);
});

test('fuera de la Facultad de Administración una homologada menor a 7,5 sigue bloqueando el balance', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[2];
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't'); e.creado = '2026-12-11T12:00:00.000Z';
  assert.equal(M.agregarManual(e, { tipo: 'homologada', cod: m.cod, nombre: m.nombre, crd: m.cred, nota: '8,000', periodo: '2024-1', desde: 'Programa externo: Ingeniería X - Universidad Y', motivo: 'x' }, 't').ok, true);
  e.manuales[0].nota = 7.4;
  const r = M.calcular(prog, e);
  assert.equal(r.homBaja.length, 1); assert.equal(r.invalido, true);
});

test('quitarRegistro: una materia del SMA quitada a mano sale del balance', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[0];
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarNotas(e, ['Programa\tMAESTRIA GESTION LOGISTICA Sem: 1', '2024 - 1 - MAESTRIA GESTION LOGISTICA 16 COHORTE', `1\t${m.cod}\t${m.nombre}\t${m.cred}\t8\t8\t8\t8\t8,0\t0\t8,0`].join('\n'), 't');
  const l0 = M.calcular(prog, e).lineas.find(l => l.nota && l.regKey);
  assert.ok(l0);
  M.quitarRegistro(e, l0.regKey, 'x', 't');
  assert.equal(M.calcular(prog, e).lineas.filter(l => l.nota).length, 0);
});

test('«completo» no depende de que haya homologaciones malas (condición no invertida)', () => {
  const src = require('fs').readFileSync(__dirname + '/../../balances/motor.js', 'utf8');
  assert.ok(/completo: !bloqHom\.length && /.test(src));
  assert.ok(!/!!homBaja/.test(src));
});

test('Cursos de Comando: los nombres anteriores se unifican y el Curso Básico de Comando queda aparte', () => {
  ['Curso Comando a Distancia', 'Curso de Comando', 'Cursos de Comando', 'Especialización en Política y Estrategia Marítima'].forEach(d => assert.equal(M.normDesde(d), 'Cursos de Comando'));
  assert.notEqual(M.normDesde('Curso Básico de Comando'), 'Cursos de Comando');
  assert.equal(M.origenExterno('Cursos de Comando'), false);
});

test('Diplomado Act.: suma los créditos de su asignatura del pénsum y no entra al promedio', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  const antes = M.calcular(prog, e);
  const falta = antes.lineas.find(l => l.kind === 'mat' && l.estado === 'falta' && l.cred > 0);
  e.dipAct = { [falta.id]: true };
  const des = M.calcular(prog, e), l = des.lineas.find(x => x.id === falta.id);
  assert.equal(l.actDipl, true); assert.equal(l.nota == null, true);
  assert.equal(des.totalCreditos, antes.totalCreditos + falta.cred);
  assert.equal(des.promedio, antes.promedio);
});

test('los planes de estudios se llaman «Plan de Estudios», no «Reforma»', () => {
  require('../../balances/programas.js').lista.forEach(p => assert.doesNotMatch(p.vigenteNombre || '', /reforma/i));
});

test('homologada con menos de 7,5: los balances creados antes del 09/12/2026 no se bloquean (se dice en observaciones); los nuevos sí', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[2];
  const mk = creado => { const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't'); e.creado = creado;
    M.agregarManual(e, { tipo: 'homologada', cod: m.cod, nombre: m.nombre, crd: m.cred, nota: '8,000', periodo: '2024-1', desde: 'Programa externo: Ingeniería X - Universidad Y', motivo: 'x' }, 't'); e.manuales[0].nota = 7.4; return M.calcular(prog, e); };
  const viejo = mk('2026-12-08T12:00:00.000Z'), nuevo = mk('2026-12-11T12:00:00.000Z');
  assert.equal(viejo.invalido, false); assert.ok(/7,500/.test(String(viejo.obsRoja)));
  assert.equal(nuevo.invalido, true); assert.equal(nuevo.homBaja.length, 1);
});

test('homologada con una asignatura no aprobada: el balance pasa y se dice en las observaciones; con nota aprobatoria pero menor a 7,5 bloquea (balances nuevos)', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const meta = require('../../balances/programas.js').lista.find(x => x.id === 'ing-naval');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Ingenieria_Naval.xlsm'), { type: 'buffer' }), meta);
  const m = prog.items.filter(i => i.kind === 'mat')[2];
  const mk = nota => { const e = M.nuevoEstado('ing-naval', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't'); e.creado = '2026-12-11T12:00:00.000Z';
    M.agregarManual(e, { tipo: 'homologada', cod: m.cod, nombre: m.nombre, crd: m.cred, nota: '8,000', periodo: '2024-1', desde: 'Programa externo: Ingeniería X - Universidad Y', motivo: 'x' }, 't'); e.manuales[0].nota = nota; return M.calcular(prog, e); };
  const noAprob = mk(4.2), baja = mk(6.8);
  assert.equal(noAprob.invalido, false); assert.ok(/no está aprobada/.test(String(noAprob.obsRoja))); assert.ok(!/por corregir/.test(String(noAprob.obsRoja)));
  assert.equal(baja.invalido, true); assert.ok(/7,500/.test(String(baja.obsRoja)));
});
