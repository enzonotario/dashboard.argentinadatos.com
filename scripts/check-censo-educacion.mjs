/**
 * Pure-function checks for Censo 2022 education helpers.
 * Run: node --experimental-strip-types --no-warnings scripts/check-censo-educacion.mjs
 */
import {
  categoryAtIndex,
  categoryCount,
  categoryIndex,
  categoryPercent,
  defaultCategoryParam,
  distributionRows,
  formatEducacionPercent,
  orderedCategorias,
  resolveCategoryId,
  valuesByUnitId,
} from '../src/features/territorio/lib/censo-educacion.ts'
import {
  nivelEducativoSearchDefaults,
  nivelEducativoSearchSchema,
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

assertEqual(categoryPercent(25, 200), 12.5, 'percent of base population')
assertEqual(categoryPercent(0, 100), 0, 'zero count is 0%')
assertEqual(categoryPercent(10, 0), null, 'zero total is null')
assertEqual(categoryPercent(10, null), null, 'missing total is null')
assertEqual(categoryPercent(null, 10), null, 'missing count is null')

assertEqual(categoryCount({ a: 4 }, 'a'), 4, 'known category count')
assertEqual(categoryCount({ a: 4 }, 'b'), 0, 'missing category count is 0')
assertEqual(categoryCount(undefined, 'a'), 0, 'missing map count is 0')

const unordered = [
  { id: 'primario-completo', nombre: 'Primario completo' },
  { id: 'sin-instruccion', nombre: 'Sin instrucción' },
  { id: 'primario-completo', nombre: 'Duplicado' },
  { id: 'ignorado', nombre: 'Ignorado' },
]
assertEqual(
  orderedCategorias(unordered).map((row) => row.id),
  ['primario-completo', 'sin-instruccion', 'ignorado'],
  'ordering keeps first occurrence of each id',
)

assertEqual(
  resolveCategoryId(unordered, 'ignorado'),
  'ignorado',
  'requested category is kept',
)
assertEqual(
  resolveCategoryId(unordered, 'nope'),
  'primario-completo',
  'unknown category falls back when default is absent',
)
assertEqual(
  resolveCategoryId(unordered, undefined),
  'primario-completo',
  'missing default category falls back to first',
)
assertEqual(categoryIndex(unordered, 'ignorado'), 2, 'index follows ordered list')
assertEqual(categoryAtIndex(unordered, 1)?.id, 'sin-instruccion', 'slider index lookup')
assertEqual(
  defaultCategoryParam(unordered, 'primario-completo'),
  undefined,
  'fallback default omitted from URL',
)
assertEqual(
  defaultCategoryParam(unordered, 'ignorado'),
  'ignorado',
  'non-default category stays in URL',
)

const withDefault = [
  { id: 'nunca-asistio', nombre: 'Nunca asistió' },
  { id: 'universitario-completo', nombre: 'Universitario de grado completo' },
  { id: 'asiste', nombre: 'Asiste actualmente' },
  { id: 'sin-dato', nombre: 'Ignorado' },
]
assertEqual(
  resolveCategoryId(withDefault, undefined),
  'universitario-completo',
  'default category is universitario-completo',
)
assertEqual(
  defaultCategoryParam(withDefault, 'universitario-completo'),
  undefined,
  'universitario-completo omitted from URL',
)
assertEqual(
  defaultCategoryParam(withDefault, 'nunca-asistio'),
  'nunca-asistio',
  'non-default category stays in URL',
)

const unidad = {
  id: '02007',
  nombre: 'Comuna 1',
  provinciaId: '02',
  provinciaNombre: 'CABA',
  total: 200,
  categorias: { 'primario-completo': 50, ignorado: 10 },
}
assertEqual(
  valuesByUnitId([unidad], 'primario-completo'),
  { '02007': 25 },
  'map values are percents of the unit total',
)
assertEqual(
  distributionRows(unidad, unordered).map((row) => [
    row.id,
    row.personas,
    row.porcentaje,
  ]),
  [
    ['primario-completo', 50, 25],
    ['sin-instruccion', 0, 0],
    ['ignorado', 10, 5],
  ],
  'distribution follows category order and fills missing counts with 0',
)

assertEqual(formatEducacionPercent(10.14), '10,1 %', 'percent uses one decimal')
assertEqual(formatEducacionPercent(null), '—', 'missing percent')

assertEqual(
  parseMapSearch(nivelEducativoSearchSchema, {}, nivelEducativoSearchDefaults),
  nivelEducativoSearchDefaults,
  'empty search uses defaults',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(nivelEducativoSearchSchema, {}, nivelEducativoSearchDefaults),
    nivelEducativoSearchDefaults,
  ),
  {},
  'defaults omitted from URL',
)
assertEqual(
  parseMapSearch(
    nivelEducativoSearchSchema,
    { cat: 'universitario-completo', nivel: 'provincias', sel: 2 },
    nivelEducativoSearchDefaults,
  ),
  { cat: 'universitario-completo', nivel: 'provincias', sel: '2' },
  'valid params parse',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      nivelEducativoSearchSchema,
      { cat: 'universitario-completo', nivel: 'provincias', sel: '02' },
      nivelEducativoSearchDefaults,
    ),
    nivelEducativoSearchDefaults,
  ),
  { cat: 'universitario-completo', nivel: 'provincias', sel: '02' },
  'non-defaults serialize',
)
assertEqual(
  parseMapSearch(
    nivelEducativoSearchSchema,
    { nivel: 'municipios', sel: '' },
    nivelEducativoSearchDefaults,
  ),
  nivelEducativoSearchDefaults,
  'invalid nivel falls back',
)

console.log('check-censo-educacion: ok')
