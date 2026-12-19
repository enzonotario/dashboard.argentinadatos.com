/**
 * Parse/serialize checks for map explorer URL filters.
 * Run: node --experimental-strip-types --no-warnings scripts/check-map-search.mjs
 */
import {
  delitosSearchDefaults,
  delitosSearchSchema,
  mapaFiscalSearchDefaults,
  mapaFiscalSearchSchema,
  mapaGastoSearchDefaults,
  mapaGastoSearchSchema,
  parseMapSearch,
  parsePathAndSearch,
  serializeMapSearch,
  validateMapSearch,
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

const emptyFiscal = parseMapSearch(mapaFiscalSearchSchema, {}, mapaFiscalSearchDefaults)
assertEqual(emptyFiscal, mapaFiscalSearchDefaults, 'fiscal empty search uses defaults')
assertEqual(
  serializeMapSearch(emptyFiscal, mapaFiscalSearchDefaults),
  {},
  'fiscal defaults omitted from URL',
)

const fiscal = parseMapSearch(
  mapaFiscalSearchSchema,
  {
    anio: '2020',
    unidad: 'habitante',
    categoria: 'gastos',
    medida: 'gastoPersonal',
    sel: 66,
    panel: 'mapa-fiscal-provincial',
  },
  mapaFiscalSearchDefaults,
)
assertEqual(
  fiscal,
  {
    anio: 2020,
    unidad: 'habitante',
    categoria: 'gastos',
    medida: 'gastoPersonal',
    sel: '66',
  },
  'fiscal valid params parse',
)
assertEqual(
  serializeMapSearch(fiscal, mapaFiscalSearchDefaults),
  {
    anio: 2020,
    unidad: 'habitante',
    categoria: 'gastos',
    medida: 'gastoPersonal',
    sel: '66',
  },
  'fiscal non-defaults serialize',
)

const fiscalInvalid = parseMapSearch(
  mapaFiscalSearchSchema,
  { anio: 'nope', unidad: 'perCapita', categoria: 'foo', medida: 'bar', sel: '' },
  mapaFiscalSearchDefaults,
)
assertEqual(
  fiscalInvalid,
  mapaFiscalSearchDefaults,
  'fiscal invalid values fall back to defaults',
)

const gasto = parseMapSearch(
  mapaGastoSearchSchema,
  { unidad: 'constantes', medida: 'vigente' },
  mapaGastoSearchDefaults,
)
assertEqual(
  serializeMapSearch(gasto, mapaGastoSearchDefaults),
  { unidad: 'constantes', medida: 'vigente' },
  'gasto serialize keeps non-defaults and omits default unidad habitante when unchanged',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(mapaGastoSearchSchema, {}, mapaGastoSearchDefaults),
    mapaGastoSearchDefaults,
  ),
  {},
  'gasto defaults omitted',
)
assertEqual(
  parseMapSearch(
    mapaGastoSearchSchema,
    { unidad: 'USD', medida: 'pagado' },
    mapaGastoSearchDefaults,
  ),
  mapaGastoSearchDefaults,
  'gasto invalid fallback',
)

const delitos = parseMapSearch(
  delitosSearchSchema,
  { anio: 2020, tipo: 1, metrica: 'tasa', nivel: 'provincias', sel: 66 },
  delitosSearchDefaults,
)
assertEqual(
  delitos,
  {
    anio: 2020,
    tipo: '1',
    metrica: 'tasa',
    nivel: 'provincias',
    sel: '66',
  },
  'delitos verification URL parses',
)
assertEqual(
  serializeMapSearch(delitos, delitosSearchDefaults),
  {
    anio: 2020,
    tipo: '1',
    metrica: 'tasa',
    nivel: 'provincias',
    sel: '66',
  },
  'delitos non-defaults serialize',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      delitosSearchSchema,
      { tipo: 'todos', metrica: 'hechos' },
      delitosSearchDefaults,
    ),
    delitosSearchDefaults,
  ),
  {},
  'delitos default tipo/metrica omitted',
)
assertEqual(
  parseMapSearch(
    delitosSearchSchema,
    { metrica: 'ratio', nivel: 'municipios', anio: -1 },
    delitosSearchDefaults,
  ),
  delitosSearchDefaults,
  'delitos invalid fallback',
)

const validated = validateMapSearch(
  delitosSearchSchema,
  delitosSearchDefaults,
)({
  panel: 'mapa-delitos',
  anio: '2020',
  tipo: '1',
})
assert(validated.panel === 'mapa-delitos', 'validate keeps panel')
assert(validated.anio === 2020, 'validate keeps anio')
assert(validated.tipo === '1', 'validate coerces tipo')
assert(validated.metrica === 'hechos', 'validate fills default metrica')

const embedPath = parsePathAndSearch('/territorio/delitos?anio=2020&tipo=1&sel=66')
assert(embedPath.pathname === '/territorio/delitos', 'embed path pathname')
assertEqual(
  parseMapSearch(delitosSearchSchema, embedPath.search, delitosSearchDefaults).sel,
  '66',
  'embed path query forwards sel',
)

console.log('check-map-search: ok')
