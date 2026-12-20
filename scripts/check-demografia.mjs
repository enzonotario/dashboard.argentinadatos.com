/**
 * Pure-function checks for Censo 2022 demographic map helpers.
 * Run: node --experimental-strip-types --no-warnings scripts/check-demografia.mjs
 */
import {
  DEFAULT_DEMOGRAFIA_INDICADOR,
  ageBase,
  ageRows,
  ageShare,
  crecimientoPercent,
  defaultIndicadorParam,
  departamentoToVista,
  formatCrecimientoPercent,
  formatDemografiaMapValue,
  formatDemografiaValue,
  indicadorAtIndex,
  indicadorIndex,
  indiceMasculinidad,
  mapColorValue,
  provinciaToVista,
  rankingSortValue,
  resolveIndicadorId,
  unitIndicadorValue,
  valuesByUnitId,
} from '../src/features/territorio/lib/censo-poblacion.ts'
import {
  demografiaSearchDefaults,
  demografiaSearchSchema,
  parseMapSearch,
  serializeMapSearch,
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

assertClose(crecimientoPercent(120, 100), 20, 'growth percent')
assertClose(crecimientoPercent(80, 100), -20, 'population loss')
assertEqual(crecimientoPercent(100, 0), null, 'zero 2010 is null')
assertEqual(crecimientoPercent(100, null), null, 'missing 2010 is null')
assertEqual(crecimientoPercent(null, 100), null, 'missing 2022 is null')

assertEqual(
  ageBase({ poblacion0a14: 10, poblacion15a64: 20, poblacion65ymas: 5 }),
  35,
  'age base sums groups',
)
assertEqual(
  ageBase({ poblacion0a14: 10, poblacion15a64: null, poblacion65ymas: 5 }),
  null,
  'missing age group is null',
)
assertEqual(ageShare(10, 40), 25, 'age share percent')
assertEqual(ageShare(10, 0), null, 'zero age base is null')

assertEqual(indiceMasculinidad(95, 100), 95, 'masculinity index')
assertEqual(indiceMasculinidad(100, 0), null, 'zero women is null')
assertEqual(indiceMasculinidad(null, 10), null, 'missing men is null')

assertEqual(resolveIndicadorId(undefined), 'crecimiento', 'default indicator')
assertEqual(resolveIndicadorId('densidad'), 'densidad', 'requested indicator is kept')
assertEqual(resolveIndicadorId('nope'), 'crecimiento', 'unknown indicator falls back')
assertEqual(DEFAULT_DEMOGRAFIA_INDICADOR, 'crecimiento', 'exported default id')
assertEqual(defaultIndicadorParam('crecimiento'), undefined, 'default omitted from URL')
assertEqual(defaultIndicadorParam('densidad'), 'densidad', 'non-default stays in URL')
assertEqual(indicadorIndex('crecimiento'), 0, 'crecimiento is the first picker item')
assertEqual(indicadorAtIndex(1)?.id, 'densidad', 'slider index lookup')

const provincia = provinciaToVista({
  id: '02',
  nombre: 'CABA',
  poblacion: 120,
  poblacion2010: 100,
  varones: 48,
  mujeres: 52,
  poblacion0a14: 20,
  poblacion15a64: 70,
  poblacion65ymas: 10,
  superficieKm2: 200,
  densidad: 0.55,
  viviendas: 50,
})
assertEqual(provincia.provinciaId, '02', 'province vista keeps id')
assertClose(unitIndicadorValue(provincia, 'crecimiento'), 20, 'province growth')
assertClose(
  unitIndicadorValue(provincia, 'poblacion-65'),
  (10 / 100) * 100,
  '65+ share of age base',
)
assertClose(
  unitIndicadorValue(provincia, 'masculinidad'),
  (48 / 52) * 100,
  'province masculinity',
)
assertClose(
  mapColorValue(provincia, 'masculinidad'),
  (48 / 52) * 100 - 100,
  'map centers masculinity at 100',
)

const depto = departamentoToVista({
  id: '06218',
  nombre: 'Chascomús',
  provincia: { id: '06', nombre: 'Buenos Aires' },
  poblacion: 42452,
  poblacion2010: null,
  varones: 20000,
  mujeres: 22452,
  poblacion0a14: 8000,
  poblacion15a64: 28000,
  poblacion65ymas: 6000,
  superficieKm2: 1000,
  densidad: 42.452,
  viviendas: 18000,
})
assertEqual(depto.provinciaNombre, 'Buenos Aires', 'department vista keeps province')
assertEqual(
  unitIndicadorValue(depto, 'crecimiento'),
  null,
  'boundary change has no growth',
)
assertEqual(formatCrecimientoPercent(null), 'sin dato comparable', 'null growth label')
assert(
  formatCrecimientoPercent(10).includes('%'),
  'growth formatter includes percent sign',
)
assertEqual(
  formatDemografiaMapValue('masculinidad', -5),
  formatDemografiaValue('masculinidad', 95),
  'map formatter restores masculinity index',
)

{
  const growth = valuesByUnitId([provincia, depto], 'crecimiento')
  assertClose(growth['02'], 20, 'province growth in map values')
  assertEqual(growth['06218'], null, 'growth values keep null departments')
}

const edades = ageRows(provincia)
assertEqual(edades.length, 3, 'three age groups')
assertClose(edades[2]?.porcentaje, (10 / 100) * 100, '65+ share uses age base')

assert(rankingSortValue(null) < rankingSortValue(-50), 'nulls sort last')
assert(rankingSortValue(20) > rankingSortValue(5), 'higher values rank first')

assertEqual(
  parseMapSearch(demografiaSearchSchema, {}, demografiaSearchDefaults),
  demografiaSearchDefaults,
  'empty search uses defaults',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(demografiaSearchSchema, {}, demografiaSearchDefaults),
    demografiaSearchDefaults,
  ),
  {},
  'defaults omitted from URL',
)
assertEqual(
  parseMapSearch(
    demografiaSearchSchema,
    { ind: 'densidad', nivel: 'provincias', sel: 2 },
    demografiaSearchDefaults,
  ),
  { ind: 'densidad', nivel: 'provincias', sel: '2' },
  'valid params parse',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      demografiaSearchSchema,
      { ind: 'densidad', nivel: 'provincias', sel: '06' },
      demografiaSearchDefaults,
    ),
    demografiaSearchDefaults,
  ),
  { ind: 'densidad', nivel: 'provincias', sel: '06' },
  'non-defaults serialize',
)
assertEqual(
  parseMapSearch(
    demografiaSearchSchema,
    { nivel: 'municipios', sel: '' },
    demografiaSearchDefaults,
  ),
  demografiaSearchDefaults,
  'invalid nivel falls back',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      demografiaSearchSchema,
      { ind: 'crecimiento' },
      demografiaSearchDefaults,
    ),
    demografiaSearchDefaults,
  ),
  { ind: 'crecimiento' },
  'explicit default indicator stays if provided',
)

console.log('check-demografia: ok')
