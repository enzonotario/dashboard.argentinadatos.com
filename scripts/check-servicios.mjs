/**
 * Pure-function checks for Censo 2022 household services helpers.
 * Run: node --experimental-strip-types --no-warnings scripts/check-servicios.mjs
 */
import {
  DEFAULT_SERVICIOS_INDICADOR,
  barrioPuntoMeta,
  barriosOverlayEnabled,
  coberturaPercent,
  coberturaRows,
  defaultBarriosParam,
  defaultIndicadorParam,
  departamentoToVista,
  familiasPorMil,
  formatFamiliasPorMil,
  formatServiciosMapValue,
  formatServiciosPercent,
  indicadorAtIndex,
  indicadorCount,
  indicadorIndex,
  isCoberturaIndicador,
  provinciaToVista,
  rankingSortValue,
  resolveIndicadorId,
  unitIndicadorValue,
  valuesByUnitId,
} from '../src/features/territorio/lib/censo-servicios.ts'
import {
  parseMapSearch,
  serializeMapSearch,
  serviciosSearchDefaults,
  serviciosSearchSchema,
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

assertEqual(coberturaPercent(50, 200), 25, 'percent of households')
assertEqual(coberturaPercent(0, 100), 0, 'zero count is 0%')
assertEqual(coberturaPercent(10, 0), null, 'zero total is null')
assertEqual(coberturaPercent(10, null), null, 'missing total is null')
assertEqual(coberturaPercent(null, 10), null, 'missing count is null')

assertEqual(familiasPorMil(50, 1000), 50, 'familias per 1.000 households')
assertEqual(familiasPorMil(0, 200), 0, 'zero familias is 0')
assertEqual(familiasPorMil(10, 0), null, 'zero hogares is null')
assertEqual(familiasPorMil(null, 10), null, 'missing familias is null')

assertEqual(indicadorCount({ cloacas: 4 }, 'cloacas'), 4, 'known indicator count')
assertEqual(indicadorCount({ cloacas: 4 }, 'internet'), 0, 'missing indicator count is 0')
assertEqual(indicadorCount(undefined, 'cloacas'), 0, 'missing map count is 0')

assertEqual(resolveIndicadorId(undefined), 'cloacas', 'default indicator is cloacas')
assertEqual(resolveIndicadorId('internet'), 'internet', 'requested indicator is kept')
assertEqual(resolveIndicadorId('nope'), 'cloacas', 'unknown indicator falls back')
assertEqual(DEFAULT_SERVICIOS_INDICADOR, 'cloacas', 'exported default id')
assertEqual(defaultIndicadorParam('cloacas'), undefined, 'default omitted from URL')
assertEqual(defaultIndicadorParam('internet'), 'internet', 'non-default stays in URL')
assertEqual(indicadorIndex('cloacas'), 1, 'cloacas is the second picker item')
assertEqual(indicadorAtIndex(0)?.id, 'agua-red', 'slider index lookup')
assert(isCoberturaIndicador('gas-red'), 'gas-red is coverage')
assert(!isCoberturaIndicador('barrios-populares'), 'barrios is not coverage')

assertEqual(barriosOverlayEnabled(undefined), false, 'overlay defaults off')
assertEqual(barriosOverlayEnabled('1'), true, 'barrios=1 enables overlay')
assertEqual(barriosOverlayEnabled('0'), false, 'barrios=0 hides overlay')
assertEqual(defaultBarriosParam(false), undefined, 'default (hidden) overlay omitted from URL')
assertEqual(defaultBarriosParam(true), '1', 'shown overlay stays in URL')

const barrios = {
  fuente: 'RENABAP',
  pais: { barrios: 2, familias: 30 },
  provincias: [{ id: '06', nombre: 'Buenos Aires', barrios: 2, familias: 30 }],
  departamentos: [
    {
      id: '06427',
      nombre: 'La Matanza',
      provincia: { id: '06', nombre: 'Buenos Aires' },
      barrios: 2,
      familias: 30,
    },
  ],
}

const provincia = provinciaToVista(
  {
    id: '06',
    nombre: 'Buenos Aires',
    total: 200,
    indicadores: { cloacas: 50, internet: 80 },
  },
  barrios,
)
assertEqual(provincia.barrios, 2, 'province joins RENABAP barrio count')
assertEqual(provincia.familias, 30, 'province joins RENABAP families')

const depto = departamentoToVista(
  {
    id: '06007',
    nombre: 'Adolfo Alsina',
    provincia: { id: '06', nombre: 'Buenos Aires' },
    total: 100,
    indicadores: { cloacas: 20 },
  },
  barrios,
)
assertEqual(depto.barrios, 0, 'department without RENABAP rows is zero, not missing')

const matanza = departamentoToVista(
  {
    id: '06427',
    nombre: 'La Matanza',
    provincia: { id: '06', nombre: 'Buenos Aires' },
    total: 1000,
    indicadores: { cloacas: 400, internet: 700 },
  },
  barrios,
)
assertEqual(
  valuesByUnitId([matanza], 'cloacas'),
  { '06427': 40 },
  'coverage map values are percents',
)
assertEqual(
  unitIndicadorValue(matanza, 'familias-1000'),
  30,
  'familias per 1.000 uses household total',
)
assertEqual(unitIndicadorValue(matanza, 'barrios-populares'), 2, 'barrio count map value')

assertEqual(
  coberturaRows(matanza, [
    { id: 'cloacas', nombre: 'Hogares con cloacas' },
    { id: 'internet', nombre: 'Hogares con internet' },
  ]).map((row) => [row.id, row.hogares, row.porcentaje]),
  [
    ['cloacas', 400, 40],
    ['internet', 700, 70],
  ],
  'coverage rows follow indicator order',
)

assertEqual(formatServiciosPercent(10.14), '10,1 %', 'percent uses one decimal')
assertEqual(formatServiciosPercent(null), '—', 'missing percent')
assertEqual(formatFamiliasPorMil(12.34), '12,3 / 1.000', 'rate uses one decimal')
assertEqual(
  formatServiciosMapValue('cloacas', 61.25),
  '61,3 %',
  'map coverage formats as percent',
)
assertEqual(
  formatServiciosMapValue('barrios-populares', 12),
  '12',
  'map barrio count is an integer',
)

assert(
  rankingSortValue(10, 'cloacas') > rankingSortValue(40, 'cloacas'),
  'coverage ranking puts lower coverage first',
)
assert(
  rankingSortValue(40, 'barrios-populares') > rankingSortValue(10, 'barrios-populares'),
  'RENABAP ranking puts higher counts first',
)

assertEqual(
  barrioPuntoMeta(
    {
      id: '1',
      nombre: 'Monterrey I',
      lat: -34.4,
      lon: -58.8,
      familias: 44,
      departamentoId: '06638',
      provinciaId: '06',
    },
    'Pilar',
  ),
  'Pilar',
  'point tooltip uses department name',
)

assertEqual(
  parseMapSearch(serviciosSearchSchema, {}, serviciosSearchDefaults),
  serviciosSearchDefaults,
  'empty search uses defaults',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(serviciosSearchSchema, {}, serviciosSearchDefaults),
    serviciosSearchDefaults,
  ),
  {},
  'defaults omitted from URL',
)
assertEqual(
  parseMapSearch(
    serviciosSearchSchema,
    { ind: 'internet', nivel: 'provincias', barrios: 0, sel: 2 },
    serviciosSearchDefaults,
  ),
  {
    ind: 'internet',
    nivel: 'provincias',
    barrios: '0',
    sel: '2',
  },
  'valid params parse',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      serviciosSearchSchema,
      { ind: 'internet', nivel: 'provincias', barrios: '0', sel: '06' },
      serviciosSearchDefaults,
    ),
    serviciosSearchDefaults,
  ),
  { ind: 'internet', nivel: 'provincias', barrios: '0', sel: '06' },
  'non-defaults serialize',
)
assertEqual(
  parseMapSearch(
    serviciosSearchSchema,
    { nivel: 'municipios', barrios: 'maybe', sel: '' },
    serviciosSearchDefaults,
  ),
  serviciosSearchDefaults,
  'invalid nivel and barrios fall back',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      serviciosSearchSchema,
      { ind: 'cloacas', barrios: '1' },
      serviciosSearchDefaults,
    ),
    serviciosSearchDefaults,
  ),
  { ind: 'cloacas' },
  'default overlay flag omitted; explicit default indicator stays if provided',
)

console.log('check-servicios: ok')
