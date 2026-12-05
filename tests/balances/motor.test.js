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
  const r = M.agregarNotas(e, '2024 - 1\n1\tCB1\tCURSO BÁSICO DE COMANDO I\t3\t8\t8\t8\t8\t8,0\t0\t8,0\n2\tMAT1\tCálculo\t3\t8\t8\t8\t8\t8,0\t0\t8,0', 't');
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

test('«menos créditos» solo si el origen es de un grado inferior; el Curso Comando no va en observaciones', () => {
  const XLSX = require('../../balances/vendor/xlsx.full.min.js'), L = require('../../balances/lector-excel.js'), fs = require('fs');
  const lista = require('../../balances/programas.js').lista;
  const meta = lista.find(x => x.id === 'mae-logistica');
  const prog = L.parsePrograma(XLSX, XLSX.read(fs.readFileSync(__dirname + '/../../balances/Balance_Maestria_Gestion_Logistica.xlsm'), { type: 'buffer' }), meta);
  const mats = prog.items.filter(i => i.kind === 'mat');
  const e = M.nuevoEstado('mae-logistica', { apellidos: 'P', nombres: 'X', documento: '1', tipoDoc: 'CC' }, 't');
  M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Curso Comando', cod: mats[0].cod, nombre: 'A', crd: mats[0].cred, nota: '9,000', periodo: '2024 - 1' }, 't');
  M.agregarManual(e, { silencio: true, tipo: 'homologada', desde: 'Maestría en Ingeniería Naval', cod: mats[1].cod, nombre: 'B', crd: Math.max(1, mats[1].cred - 1), nota: '9,000', periodo: '2024 - 1' }, 't');
  const n = M.calcular(prog, e).notasAuto.join('\n');
  assert.doesNotMatch(n, /Curso Comando/);   // el Curso Comando es una especialización: se puede homologar a una maestría, no va en observaciones
  assert.doesNotMatch(n, /grado académico inferior/);
  assert.doesNotMatch(n, /con menos créditos/);   // la maestría de origen no es de grado inferior
});
