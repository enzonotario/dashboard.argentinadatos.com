/**
 * Pure-function checks for Censo 2022 labor and pension map helpers.
 * Run: node --experimental-strip-types --no-warnings scripts/check-trabajo.mjs
 */
import {
  DEFAULT_TRABAJO_INDICADOR,
  defaultIndicadorParam,
  departamentoToVista,
  desocupacionPercent,
  formatTrabajoPercent,
  indicadorAtIndex,
  indicadorIndex,
  peaCount,
  provinciaToVista,
  rankingSortValue,
  resolveIndicadorId,
  sharePercent,
  unitIndicadorCount,
  unitIndicadorValue,
  valuesByUnitId,
} from '../src/features/territorio/lib/censo-trabajo.ts'
import {
  parseMapSearch,
  serializeMapSearch,
  trabajoSearchDefaults,
  trabajoSearchSchema,
} from '../src/components/map-explorer/map-search.ts'

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function assertEqual(actual, expected, message) {
  const left = JSON.stringify(actual)
  const right = JSON.stringify(expected)
  if (left !== right) {
    throw new Error(`${message}: got ${left}, want ${right}`)
  }
}

function assertClose(actual, expected, message, eps = 1e-9) {
  if (typeof actual !== 'number' || typeof expected !== 'number') {
    throw new Error(`${message}: expected numbers, got ${actual} and ${expected}`)
  }
  if (Math.abs(actual - expected) > eps) {
    throw new Error(`${message}: got ${actual}, want ${expected}`)
  }
}

assertEqual(peaCount(80, 20), 100, 'pea sums employed and unemployed')
assertEqual(peaCount(80, null), null, 'missing unemployed is null pea')
assertClose(desocupacionPercent(80, 20), 20, 'unemployment percent')
assertEqual(desocupacionPercent(0, 0), null, 'zero pea is null')
assertEqual(desocupacionPercent(null, 10), null, 'missing employed is null')
assertClose(sharePercent(25, 100), 25, 'share percent')
assertEqual(sharePercent(10, 0), null, 'zero base is null')
assertEqual(sharePercent(null, 100), null, 'missing count is null')
assertEqual(sharePercent(10, null), null, 'missing base is null')

assertEqual(resolveIndicadorId(undefined), 'desocupacion', 'default indicator')
assertEqual(
  resolveIndicadorId('tasa-empleo'),
  'tasa-empleo',
  'requested indicator is kept',
)
assertEqual(resolveIndicadorId('nope'), 'desocupacion', 'unknown indicator falls back')
assertEqual(DEFAULT_TRABAJO_INDICADOR, 'desocupacion', 'exported default id')
assertEqual(defaultIndicadorParam('desocupacion'), undefined, 'default omitted from URL')
assertEqual(
  defaultIndicadorParam('sin-cobertura'),
  'sin-cobertura',
  'non-default stays in URL',
)
assertEqual(indicadorIndex('desocupacion'), 0, 'desocupacion is the first picker item')
assertEqual(indicadorAtIndex(1)?.id, 'tasa-actividad', 'slider index lookup')

const provincia = provinciaToVista({
  id: '02',
  nombre: 'CABA',
  actividad: { base: 200, ocupados: 120, desocupados: 30, inactivos: 50 },
  prevision: { base: 250, perciben: 50, noPerciben: 200 },
  salud: {
    base: 250,
    obraSocialPrepaga: 150,
    programasEstatales: 25,
    sinCobertura: 75,
  },
})
assertEqual(provincia.provinciaId, '02', 'province vista keeps id')
assertClose(unitIndicadorValue(provincia, 'desocupacion'), 20, 'province unemployment')
assertClose(unitIndicadorValue(provincia, 'tasa-actividad'), 75, 'province activity rate')
assertClose(unitIndicadorValue(provincia, 'tasa-empleo'), 60, 'province employment rate')
assertClose(unitIndicadorValue(provincia, 'prevision'), 20, 'province pension share')
assertClose(
  unitIndicadorValue(provincia, 'sin-cobertura'),
  30,
  'province uninsured share',
)
assertClose(unitIndicadorValue(provincia, 'obra-social'), 60, 'province insured share')
assertEqual(unitIndicadorCount(provincia, 'desocupacion'), 30, 'unemployed count')
assertEqual(unitIndicadorCount(provincia, 'tasa-actividad'), 150, 'pea count')

const depto = departamentoToVista({
  id: '94028',
  nombre: 'Antártida Argentina',
  provincia: {
    id: '94',
    nombre: 'Tierra del Fuego, Antártida e Islas del Atlántico Sur',
  },
  actividad: { base: null, ocupados: null, desocupados: null, inactivos: null },
  prevision: { base: null, perciben: null, noPerciben: null },
  salud: {
    base: null,
    obraSocialPrepaga: null,
    programasEstatales: null,
    sinCobertura: null,
  },
})
assertEqual(
  depto.provinciaNombre.includes('Tierra del Fuego'),
  true,
  'null dept keeps province',
)
assertEqual(
  unitIndicadorValue(depto, 'desocupacion'),
  null,
  'null department has no unemployment',
)
assertEqual(
  unitIndicadorValue(depto, 'prevision'),
  null,
  'null department has no pension share',
)
assertEqual(formatTrabajoPercent(null), '—', 'null percent label')
assert(formatTrabajoPercent(8.5).includes('%'), 'percent formatter includes percent sign')

{
  const values = valuesByUnitId([provincia, depto], 'desocupacion')
  assertClose(values['02'], 20, 'province unemployment in map values')
  assertEqual(values['94028'], null, 'map values keep null departments')
}

assert(rankingSortValue(null) < rankingSortValue(-50), 'nulls sort last')
assert(rankingSortValue(20) > rankingSortValue(5), 'higher values rank first')

assertEqual(
  parseMapSearch(trabajoSearchSchema, {}, trabajoSearchDefaults),
  trabajoSearchDefaults,
  'empty search uses defaults',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(trabajoSearchSchema, {}, trabajoSearchDefaults),
    trabajoSearchDefaults,
  ),
  {},
  'defaults omitted from URL',
)
assertEqual(
  parseMapSearch(
    trabajoSearchSchema,
    { ind: 'sin-cobertura', nivel: 'provincias', sel: 2 },
    trabajoSearchDefaults,
  ),
  { ind: 'sin-cobertura', nivel: 'provincias', sel: '2' },
  'valid params parse',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      trabajoSearchSchema,
      { ind: 'sin-cobertura', nivel: 'provincias', sel: '06' },
      trabajoSearchDefaults,
    ),
    trabajoSearchDefaults,
  ),
  { ind: 'sin-cobertura', nivel: 'provincias', sel: '06' },
  'non-defaults serialize',
)
assertEqual(
  parseMapSearch(
    trabajoSearchSchema,
    { nivel: 'municipios', sel: '' },
    trabajoSearchDefaults,
  ),
  trabajoSearchDefaults,
  'invalid nivel falls back',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(trabajoSearchSchema, { ind: 'desocupacion' }, trabajoSearchDefaults),
    trabajoSearchDefaults,
  ),
  { ind: 'desocupacion' },
  'explicit default indicator stays if provided',
)

console.log('check-trabajo: ok')
