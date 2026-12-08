/* Pruebas del núcleo de Promedios. Se corren con:  node --test tests/promedios/*.test.js */
const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../../promedios/js/nucleo.js');

test('balance del SMA (Esp. Política y Estrategia Marítima): fechas, promedio impreso, créditos y programa sin el código', () => {
  const t = [
    'Nombre del Alumno        2621110009 ALARCON TORRES LUIS GABRIEL        Fecha de Elaboración:     04/12/2026',
    'Programa Académico:      111 ESPECIALIZACIÓN EN POLITICA Y ESTRATEGIA MARITIMA        Fecha de Terminación de Estudio:    2026-12-04',
    'AM603  CONTRATACION ADMINISTRATIVA   AM603   CONTRATACION ADMINISTRATIVA     1      9.600',
    'CN009  METODOLOGIA DE LA INVESTIGACIÓN   CN009   METODOLOGIA DE LA INVESTIGACIÓN     3      8.920',
    'Total de Creditos Aprobados   4', 'Promedio Condenado Acumulado      9.308'].join('\n');
  const r = N.parseBalance(t);
  assert.equal(r.nombreCompleto, 'ALARCON TORRES LUIS GABRIEL');
  assert.equal(r.programaTexto, 'ESPECIALIZACIÓN EN POLITICA Y ESTRATEGIA MARITIMA');
  assert.equal(N.programaDe(r.programaTexto).id, 'esp-politica');
  assert.equal(r.periodoTerminacion, '2026-2');
  assert.equal(r.promedioImpreso, 9.308); assert.equal(r.creditosImpresos, 4);
  assert.ok(r.fechaElaboracion && r.fechaElaboracion.getDate() === 4 && r.fechaElaboracion.getMonth() === 11);
});
