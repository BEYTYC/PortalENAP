# Antigüedades ENAP — reglas de negocio

Reglas definidas por la Oficina de Estadística, vigentes al 2026-11-16.
Si el código difiere de este documento, preguntar antes de cambiar cualquiera de los dos.
Funcionamiento técnico: `antiguedades/LEEME.md`.

## Qué hace
Calcula cada semestre el orden de antigüedad de los estudiantes y, aparte, el
escalafonamiento de los 4.2. Muestra una vista consultable y genera el Excel
"BD Antigüedades" y los certificados de escalafonamiento.

## Fuentes
- Todas las Notas del periodo: se carga desde la web; quien carga elige el periodo.
  Trae también notas militares y novedades. Es el mismo archivo que usa Concesiones.
- CONGLOMERADO y Bajas y Ascensos: OneDrive de Estadística, lectura directa.
- El histórico guardado es la base; no se vuelve a subir.
- Si el PDF de notas académicas difiere del Excel, gana el PDF.

## Cálculo
- Promedio final: 50 % académica ponderada, 20 % aptitud naval, 20 % disciplina,
  10 % cultura física.
- Los promedios siempre se ponderan por créditos.
- El factor de ponderación multiplica la nota académica y sale del promedio del
  semestre anterior. Aplica a 4.1, 4.2 y Escalafonamiento.
- Factor de ponderación del periodo **2027-1** (autora, 29/12/2026), por especialidad: SPO 1,01464 · SPE 1,02454 · SPA 1,01234 · LA 1,00235 · ING 1,04440 · IM 1,00000 · MM 1,03854 · MC 1,00621. Está en `F2027_1` (`antiguedades/index.html`) y solo rige cuando el periodo cargado es 2027-1 y el estudiante está en 4.1, 4.2 o Escalafonamiento (también Mercantes MM y MC, que antes no llevaban factor). Los periodos anteriores no cambian: siguen con el factor de su base.
- El promedio usa la nota con la que se perdió la materia, no la de habilitación.
- Los puestos los calcula el módulo. Revisar siempre valores imposibles (p. ej. 68/51).

## Estados
- Repitente: baja una promoción y se ordena allí por promedio final.
- Aplazado: conserva la nota, va en lista aparte sin puesto.
- Refuerzo: sin nota académica; promedio solo con la nota militar.
- Comisión: sin notas militares durante la comisión (no es faltante). Sale de primero
  solo en la certificación final de escalafonamiento.
- Aptitud psicofísica o pendiente de Sanidad Naval: sale del ranking, reintegro manual.
- Retirado: se define con Bajas y Ascensos. Aparece en la búsqueda, no en los listados.
- Cambio de especialidad entre semestres: se registra como novedad.
- Reprobado se escribe con R mayúscula. Semestre actual: fila "En curso".

## Mercantes (MC/MM)
- Pestaña propia, solo métricas académicas, sin nada militar. Grado PLT.
- No son distinguidos; sí pueden tener Excelencia Académica.
- Notas que tengan en Naval o Infante no cuentan (cambio de programa).
- En escalafonamiento van en listado aparte.
- Cálculo (02/12/2026, autora): el promedio académico se pondera por los créditos de cada fila
  (incluye repeticiones 1.1A, 1.2A…), sin factor de ponderación y sin el curso 4.2. Aptitud naval,
  disciplina y cultura física son promedio simple. Promedio final = 50/20/20/10.
- La base trae en la fila 4.1 el acumulado con ponderación. Para los 7 Mercantes del periodo 2026-1 la nota
  académica de 4.1 se toma de la base entregada por la autora (02/12/2026), identificada por huella del código
  (sin nombres ni códigos en el repo); para cualquier otro caso el Portal recupera la nota real (acumulado ÷ factor).
- El premio de «primer puesto» de Mercantes se reasigna al Mercante que quede primero.

## Vista y descarga
- La vista agrupa por curso cursado (ganaron y perdieron juntos) con resumen del curso.
- El Excel se organiza por programa a cursar el siguiente semestre.
- Pestañas por semestre terminado (1.1 … 4.1) y Escalafonamiento 4.2 con subpestañas
  4.2, PR, CDPRIM y CDPRON cuando existan.
- Al abrir, siempre el último periodo. Las listas se ordenan por columna.
- Diferencia menor al 2 % frente al periodo anterior se muestra como igual (gris).

## Distinciones
- Medalla de Alumno Distinguido: académica ≥ 8,5; aptitud naval ≥ 9,0; cultura física
  ≥ 8,5; disciplina = 10; ningún componente < 8,5; ninguna materia < 7,5; sin sanciones.
- Medalla de Excelencia Académica: académica ≥ 9,2 y todas las materias ≥ 8,0.
- En Escalafonamiento sí se muestran Distinguidos y Excelencia (pedido de la autora, 29/12/2026), calculados con estas reglas y solo si hay nota mínima de asignatura. Novedad "En riesgo" para quien
  tenga algo por debajo de 6.

## Premios (solo 4.2; navales e infantes; los PR tienen su placa)
- Acumulados de todos los semestres.
- Materias navales = códigos CN; infantería = IM; legislación = CS112, CS103, CS118,
  CS171, CS119, AM601, ponderado por créditos.
- Los premios que decide una persona o el Batallón quedan "Por designar".

## Certificados de escalafonamiento
- Distintos por especialidad (NAV-IM, CDPRIM, PR, Extranjero).
- Especialidad impresa: SPA/SPE/SPO = ESP; ING = EIN; LA = LADM; IM = CIM.
- El lugar de expedición no se guarda: sale vacío y en amarillo para completarlo.
- Las cédulas verificadas (ciudad de expedición y nombres contrastados) se guardan en
  SharePoint (`cedulas-verificadas.json`), nunca en el repositorio.
- PR, CDPRIM, CDPRON y CEXTIM terminan como escalafonados.

## Regla permanente
Nunca dejar a nadie por fuera. Quien aparezca en una fuente y no en otra se muestra
como salvedad, verificando en Conglomerado (nuevo) y en Bajas (retirado).

- Nota (03/12/2026): despliegue reintentado tras el límite diario de Vercel; sin cambios de reglas.

## Pestaña «Sel. Especialidad» del Excel de descarga (12/12/2026)
- Va solo con los estudiantes que carga un administrador en Administración › «Selección de especialidad» (Excel con la hoja «3.1»: una fila por estudiante y bloques de semestre Créd., Acad, AN, Disc., Cul. F). Las notas son las de ese archivo; el módulo no agrega a nadie. Se guarda en SharePoint (`Antiguedades/seleccion.json`), nunca en el repositorio; uno nuevo reemplaza al anterior. Solo la reciben quienes pueden descargar el Excel.
- Todo con fórmulas: ACAD (Σ nota × créditos ÷ Σ créditos, sin factor de ponderación), APT. NAV, DISCIP y C.FIS (promedio simple), PROMEDIO FINAL (50/20/20/10) y PUESTO (1 + cuántos tienen mayor promedio final; empates comparten puesto). Comprobado contra el promedio final del archivo entregado: diferencia menor a 1e-14.
- Comisión: en la selección de especialidad quien tenga «Comisión» en ESTADO sí ocupa puesto según su promedio final, igual que los demás (autora, 12/12/2026). Se conserva la marca en ESTADO.
- Pestaña «Cómo se calcula (Sel. Esp.)»: explica solo este cálculo (no el del resto del Excel).
- Formato común del Portal: escudo y botón del Portal, primeras 5 filas bloqueadas (el escudo queda dentro), encabezado azul marino, fila de fuente.
- La pestaña general «Cómo se calculó» ya no va en la descarga (autora, 12/12/2026); queda solo «Cómo se calcula (Sel. Esp.)». Las pestañas por semestre (incluida la 3.1) conservan sus fórmulas.

- En la descarga de la vista de Escalafonamiento solo se añade la pestaña «Sel. Especialidad» (con los estudiantes de la selección y sus fórmulas), sin hoja de explicación. En la pantalla (vista de Escalafonamiento) hay un chip «3.1» que abre la selección de especialidad con puesto y promedios (solo si hay selección cargada y el usuario puede descargar).

- Orden de semestres en «Editar» (ADMIN, 14/12/2026): en «Notas por semestre» cada fila tiene ▲▼ y el código del semestre editable. Sirve para fichas cuyo historial quedó en otro orden (p. ej. quien perdió 2.1 y pasó a 1.2 por falta de cupo: 1.1, 1.2, 2.1A, 1.2, 2.1, 2.2). La «A» marca el semestre reprobado; los periodos se asignan en el orden resultante. No cambia ninguna nota; queda en el historial de ediciones.
