/*!
 * Portal de Servicios Digitales Estadística — Escuela Naval de Cadetes "Almirante Padilla"
 * Autora y desarrolladora: CAMARGO MARTÍNEZ BEYTY PATRICIA — Oficina de Estadística
 * Derechos morales de autor reservados (Ley 23 de 1982, art. 30). Este aviso de autoría no debe eliminarse ni alterarse.
 */
/* Programas con plantilla de Balance Académico.
   Los Excel viven en ../balances/ y siguen siendo la fuente de verdad (el portal también los enlaza). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BalanceProgramas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Programas habilitados: todos los que tienen plantilla. La Especialización en Política y Estrategia Marítima
     no se genera aquí (sigue manual, ver MANUALES). */
  var LISTA = [
    { id: 'administracion',        archivo: 'Balance_Administracion.xlsm',                              nombre: 'Administración',                                      nivel: 'pregrado',  alias: ['Administración'] },
    { id: 'administracion-maritima', archivo: 'Balance_Administracion_Maritima.xlsm',                   nombre: 'Administración Marítima',                             nivel: 'pregrado',  alias: ['Administración Marítima'], correcciones: [{ cod: 'AM308', nombre: 'Control de Almacenes' }] },
    { id: 'cn-maquinas', vigenteNombre: 'Plan de Estudios 2025-1',           archivo: 'Balance_Ciencias_Nauticas_Maquinas.xlsm',                  nombre: 'Ciencias Náuticas para Oficiales Mercantes de Máquinas', nivel: 'pregrado', alias: ['Ciencias Náuticas Mercantes de Máquinas', 'Ciencias Náuticas para Oficiales Mercantes de Máquinas'] },
    { id: 'cn-puente', vigenteNombre: 'Plan de Estudios 2025-2',             archivo: 'Balance_Ciencias_Nauticas_Puente.xlsm',                    nombre: 'Ciencias Náuticas para Oficiales Mercantes de Puente',   nivel: 'pregrado', alias: ['Ciencias Náuticas Oficiales Mercantes', 'Ciencias Náuticas para Oficiales Mercantes de Puente'] },
    { id: 'cn-infanteria', vigenteNombre: 'Plan de Estudios 2024-2', archivo: 'Balance_Ciencias_Navales_Oficiales_Infanteria_Marina.xlsm', nombre: 'Ciencias Navales para Oficiales de Infantería de Marina', nivel: 'pregrado', alias: ['Ciencias Navales Infantería de Marina', 'Ciencias Navales para Oficiales de Infantería de Marina'] },
    { id: 'cn-navales', vigenteNombre: 'Plan de Estudios 2024-1', archivo: 'Balance_Ciencias_Navales_Oficiales_Navales.xlsm',          nombre: 'Ciencias Navales para Oficiales Navales',                nivel: 'pregrado', alias: ['Ciencias Navales Oficiales Navales', 'Ciencias Navales para Oficiales Navales'] },
    { id: 'esp-logistica',         archivo: 'Balance_Especializacion_Gestion_Logistica.xlsm',           nombre: 'Especialización en Logística',                   nivel: 'posgrado', alias: ['Especialización en Gestión Logística', 'Especialización en Gestion Logistica'] },
    { id: 'ing-electronica', vigenteNombre: 'Plan de Estudios 2021-1',       archivo: 'Balance_Ingenieria_Electronica.xlsm',                      nombre: 'Ingeniería Electrónica',                                 nivel: 'pregrado', alias: ['Ingeniería Electrónica'] },
    { id: 'ing-naval', vigenteNombre: 'Plan de Estudios 2025-1',             archivo: 'Balance_Ingenieria_Naval.xlsm',                            nombre: 'Ingeniería Naval',                                       nivel: 'pregrado', alias: ['Ingeniería Naval'] },
    { id: 'mae-logistica',         archivo: 'Balance_Maestria_Gestion_Logistica.xlsm',                  nombre: 'Maestría en Gestión Logística',                          nivel: 'posgrado', alias: ['Maestría en Gestión Logística', 'Maestría en Logística'] },
    { id: 'mae-ing-naval', vigenteNombre: 'Plan de Estudios 2025-2',         archivo: 'Balance_Maestria_Ingenieria_Naval.xltm',                   nombre: 'Maestría en Ingeniería Naval',                           nivel: 'posgrado', alias: ['Maestría en Ingeniería Naval'] },
    { id: 'mae-oceanografia',      archivo: 'Balance_Maestria_Oceanografia.xlsm',                       nombre: 'Maestría en Oceanografía',                               nivel: 'posgrado', correcciones: [{ cod: 'MOF305', codNuevo: 'MOF114', nombre: 'Tratamiento y Análisis de Datos Oceanográficos' }], totalCreditos: 58, maxElectivas: 6, sinEquivalencia: ['MOF114'], creditosAvisar: ['MOF114'], creditosEditables: ['MOF114'], alias: ['Maestría en Oceanografía'] },
    { id: 'oceanografia-fisica', vigenteNombre: 'Plan de Estudios 2022-1',   archivo: 'Balance_Oceanografia_Fisica.xlsm',                         nombre: 'Oceanografía Física',                                    nivel: 'pregrado', alias: ['Oceanografía Física'] }
  ];

  /* Siguen cargando el balance a mano (no se genera aquí). */
  var MANUALES = [
    'Especialización en Política y Estrategia Marítima',
    'Doctorado en Ciencias del Mar'
  ];

  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
  }
  function porId(id) { return LISTA.filter(function (p) { return p.id === id; })[0] || null; }
  function porNombre(n) {
    var x = norm(n);
    if (!x) return null;
    for (var i = 0; i < LISTA.length; i++) {
      if (norm(LISTA[i].nombre) === x) return LISTA[i];
      for (var j = 0; j < LISTA[i].alias.length; j++) if (norm(LISTA[i].alias[j]) === x) return LISTA[i];
    }
    return null;
  }
  /* Programa a partir de como lo escribe el SMA (sin tildes, en mayúsculas, a veces abreviado). */
  var VACIAS = { DE: 1, DEL: 1, EN: 1, LA: 1, EL: 1, Y: 1, PARA: 1, LOS: 1, LAS: 1 };
  function tokens(n) { return norm(n).split(' ').filter(function (w) { return w && !VACIAS[w]; }); }
  function porTextoSMA(n) {
    var exacto = porNombre(n); if (exacto) return exacto;
    var t = tokens(n); if (!t.length) return null;
    var mejor = null, mejorN = 0, empate = false;
    LISTA.forEach(function (p) {
      [p.nombre].concat(p.alias).forEach(function (a) {
        var ta = tokens(a);
        if (ta.length && ta.every(function (w) { return t.indexOf(w) >= 0; })) {
          if (ta.length > mejorN) { mejor = p; mejorN = ta.length; empate = false; } else if (ta.length === mejorN && mejor !== p) empate = true;
        }
      });
    });
    return empate ? null : mejor;
  }
  /* Orden en que se muestran los programas en la lista (el que pidió la Oficina de Estadística). */
  var ORDEN = ['cn-navales', 'cn-infanteria', 'cn-puente', 'cn-maquinas', 'administracion', 'administracion-maritima', 'ing-electronica', 'ing-naval', 'oceanografia-fisica', 'esp-logistica', 'mae-oceanografia', 'mae-ing-naval', 'mae-logistica'];
  function activos() { return LISTA.slice().sort(function (a, b) { var x = ORDEN.indexOf(a.id), y = ORDEN.indexOf(b.id); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }); }
  function estaActivo(p) { return !!p && LISTA.indexOf(p) >= 0; }
  /* Facultad que dice el certificado. Solo están las confirmadas por la Oficina de Estadística; el resto queda vacío
     (el certificado no se genera) hasta que se complete aquí: 'id-del-programa': 'Nombre de la facultad'. */
  var FACULTADES = { 'administracion': 'Administración', 'administracion-maritima': 'Administración', 'esp-logistica': 'Administración', 'mae-logistica': 'Administración',
    'oceanografia-fisica': 'Oceanografía', 'mae-oceanografia': 'Oceanografía', 'ing-naval': 'Ingeniería', 'ing-electronica': 'Ingeniería', 'mae-ing-naval': 'Ingeniería',
    'cn-puente': 'Marina Mercante', 'cn-maquinas': 'Marina Mercante', 'cn-infanteria': 'Infantería de Marina', 'cn-navales': 'Ciencias Navales' };
  function facultadDe(id) { return FACULTADES[id] || ''; }
  function esManual(n) { var x = norm(n); return MANUALES.some(function (m) { return norm(m) === x; }); }

  return { facultadDe: facultadDe, lista: LISTA, porTextoSMA: porTextoSMA, activos: activos, estaActivo: estaActivo, manuales: MANUALES, porId: porId, porNombre: porNombre, esManual: esManual };
});
