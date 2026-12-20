/**
 * Pure-function checks for EPH poverty and labor map helpers.
 * Run: node --experimental-strip-types --no-warnings scripts/check-eph.mjs
 */
import {
  DEFAULT_EPH_INDICADOR,
  aglomeradosFromSnapshot,
  defaultIndicadorParam,
  defaultPeriodoParam,
  departamentoToAglomeradoId,
  departamentosDeAglomerado,
  formatEphPercent,
  formatPeriodo,
  indicadorAtIndex,
  indicadorIndex,
  latestPeriodo,
  provinciaNombre,
  provinciaPromedioDesdeAglomerados,
  rankingSortValue,
  resolveIndicadorId,
  resolvePeriodo,
  uniquePeriodos,
  unidadToVista,
  valorEnPeriodo,
  valuesByDepartamento,
  indicadorOption,
  indexSeriesByUnidadPeriodo,
} from '../src/features/territorio/lib/eph-mapa.ts'
import {
  ephSearchDefaults,
  ephSearchSchema,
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

assertEqual(resolveIndicadorId(undefined), 'pobreza-personas', 'default indicator')
assertEqual(
  resolveIndicadorId('desocupacion'),
  'desocupacion',
  'requested indicator is kept',
)
assertEqual(resolveIndicadorId('nope'), 'pobreza-personas', 'unknown indicator falls back')
assertEqual(DEFAULT_EPH_INDICADOR, 'pobreza-personas', 'exported default id')
assertEqual(defaultIndicadorParam('pobreza-personas'), undefined, 'default omitted from URL')
assertEqual(
  defaultIndicadorParam('subocupacion'),
  'subocupacion',
  'non-default stays in URL',
)
assertEqual(indicadorIndex('pobreza-personas'), 0, 'pobreza is the first picker item')
assertEqual(indicadorAtIndex(3)?.id, 'desocupacion', 'slider index lookup')
assertEqual(indicadorOption('tasa-empleo').higherIsWorse, false, 'employment is not worse-high')
assertEqual(indicadorOption('pobreza-personas').palette, 'greenToRed', 'poverty uses warm palette')

assertEqual(formatPeriodo('2026-S1'), '1.º semestre 2026', 'semester label')
assertEqual(formatPeriodo('2026-T3'), '3.º trimestre 2026', 'quarter label')
assertEqual(formatPeriodo(null), '—', 'missing period label')
assertEqual(formatEphPercent(null), '—', 'null percent label')
assert(formatEphPercent(32.3).includes('%'), 'percent formatter includes percent sign')

assertEqual(
  uniquePeriodos([
    { periodo: '2024-S2' },
    { periodo: '2024-S1' },
    { periodo: '2024-S2' },
  ]),
  ['2024-S1', '2024-S2'],
  'unique sorted periods',
)
assertEqual(latestPeriodo(['2016-S2', '2026-S1']), '2026-S1', 'latest period is last')
assertEqual(
  resolvePeriodo('2020-S1', ['2016-S2', '2020-S1', '2026-S1']),
  '2020-S1',
  'known period kept',
)
assertEqual(resolvePeriodo('1999-S1', ['2016-S2', '2026-S1']), '2026-S1', 'unknown falls to latest')
assertEqual(resolvePeriodo(undefined, ['2026-S1']), '2026-S1', 'missing uses latest')
assertEqual(defaultPeriodoParam('2026-S1', '2026-S1'), undefined, 'latest omitted from URL')
assertEqual(defaultPeriodoParam('2020-S1', '2026-S1'), '2020-S1', 'older period stays in URL')

assertEqual(provinciaNombre('06'), 'Buenos Aires', 'province id lookup')
assertEqual(
  provinciaNombre(null, ['06007', '82084']),
  'Buenos Aires · Santa Fe',
  'cross-province aglomerado names',
)

const bahia = unidadToVista({
  id: '03',
  nombre: 'Bahía Blanca - Cerri',
  tipo: 'aglomerado',
  provinciaId: '06',
  lat: -38.72,
  lon: -62.27,
  departamentos: ['06056'],
  ultimo: {
    periodo: '2026-S1',
    pobrezaPersonas: 26.6,
    pobrezaHogares: 20.5,
    indigenciaPersonas: 6.2,
    indigenciaHogares: 4.5,
  },
})
assertEqual(bahia.provinciaNombre, 'Buenos Aires', 'vista keeps province name')

const snapshot = aglomeradosFromSnapshot([
  {
    id: '00',
    nombre: 'Total 31 aglomerados urbanos',
    tipo: 'total',
    provinciaId: null,
    lat: null,
    lon: null,
    departamentos: [],
    ultimo: {
      periodo: '2026-S1',
      pobrezaPersonas: 32.3,
      pobrezaHogares: 24.4,
      indigenciaPersonas: 7.5,
      indigenciaHogares: 5.6,
    },
  },
  {
    id: 'gba',
    nombre: 'Gran Buenos Aires',
    tipo: 'region',
    provinciaId: null,
    lat: null,
    lon: null,
    departamentos: [],
    ultimo: {
      periodo: '2026-S1',
      pobrezaPersonas: 30,
      pobrezaHogares: 22,
      indigenciaPersonas: 7,
      indigenciaHogares: 5,
    },
  },
  {
    id: '03',
    nombre: 'Bahía Blanca - Cerri',
    tipo: 'aglomerado',
    provinciaId: '06',
    lat: -38.72,
    lon: -62.27,
    departamentos: ['06056'],
    ultimo: {
      periodo: '2026-S1',
      pobrezaPersonas: 26.6,
      pobrezaHogares: 20.5,
      indigenciaPersonas: 6.2,
      indigenciaHogares: 4.5,
    },
  },
  {
    id: '32',
    nombre: 'Ciudad Autónoma de Buenos Aires',
    tipo: 'aglomerado',
    provinciaId: '02',
    lat: -34.6,
    lon: -58.37,
    departamentos: ['02007', '02014'],
    ultimo: {
      periodo: '2026-S1',
      pobrezaPersonas: 18.1,
      pobrezaHogares: 13.2,
      indigenciaPersonas: 4.1,
      indigenciaHogares: 3.0,
    },
  },
])
assertEqual(
  snapshot.map((row) => row.id),
  ['03', '32'],
  'snapshot keeps only aglomerados',
)

const deptoIndex = departamentoToAglomeradoId(snapshot)
assertEqual(deptoIndex.get('06056'), '03', 'department maps to aglomerado')
assertEqual(deptoIndex.get('02007'), '32', 'caba department maps to caba aglomerado')
assertEqual(deptoIndex.get('06999'), undefined, 'unknown department is outside EPH')
assertEqual(departamentosDeAglomerado(snapshot, '32'), ['02007', '02014'], 'aglomerado departments')

const pobrezaSeries = [
  {
    aglomeradoId: '03',
    periodo: '2026-S1',
    anio: 2026,
    semestre: 1,
    pobrezaPersonas: 26.6,
    pobrezaHogares: 20.5,
    indigenciaPersonas: 6.2,
    indigenciaHogares: 4.5,
  },
  {
    aglomeradoId: '32',
    periodo: '2026-S1',
    anio: 2026,
    semestre: 1,
    pobrezaPersonas: 18.1,
    pobrezaHogares: 13.2,
    indigenciaPersonas: 4.1,
    indigenciaHogares: 3.0,
  },
  {
    aglomeradoId: '00',
    periodo: '2026-S1',
    anio: 2026,
    semestre: 1,
    pobrezaPersonas: 32.3,
    pobrezaHogares: 24.4,
    indigenciaPersonas: 7.5,
    indigenciaHogares: 5.6,
  },
]
const trabajoSeries = [
  {
    aglomeradoId: '03',
    periodo: '2026-T3',
    anio: 2026,
    trimestre: 3,
    actividad: 46.9,
    empleo: 42.6,
    desocupacion: 9.1,
    empleoInformal: null,
    subocupacion: 6.6,
  },
]
const pobrezaIndex = indexSeriesByUnidadPeriodo(pobrezaSeries)
const trabajoIndex = indexSeriesByUnidadPeriodo(trabajoSeries)
assertClose(
  valorEnPeriodo(
    '03',
    '2026-S1',
    indicadorOption('pobreza-personas'),
    pobrezaIndex,
    trabajoIndex,
  ),
  26.6,
  'poverty value from series',
)
assertClose(
  valorEnPeriodo(
    '03',
    '2026-T3',
    indicadorOption('desocupacion'),
    pobrezaIndex,
    trabajoIndex,
  ),
  9.1,
  'unemployment value from series',
)
assertEqual(
  valorEnPeriodo(
    '03',
    '2025-S2',
    indicadorOption('pobreza-personas'),
    pobrezaIndex,
    trabajoIndex,
  ),
  null,
  'missing period is null',
)

const values = valuesByDepartamento(snapshot, (id) =>
  valorEnPeriodo(id, '2026-S1', indicadorOption('pobreza-personas'), pobrezaIndex, trabajoIndex),
)
assertClose(values['06056'], 26.6, 'department inherits aglomerado poverty')
assertClose(values['02007'], 18.1, 'caba commune inherits caba poverty')
assertEqual(values['06999'], undefined, 'outside departments stay unpainted')

assert(rankingSortValue(null) < rankingSortValue(-50), 'nulls sort last')
assert(rankingSortValue(20) > rankingSortValue(5), 'higher values rank first')

const og = provinciaPromedioDesdeAglomerados([
  {
    tipo: 'aglomerado',
    provinciaId: '06',
    departamentos: ['06056'],
    value: 20,
  },
  {
    tipo: 'aglomerado',
    provinciaId: '06',
    departamentos: ['06357'],
    value: 30,
  },
  {
    tipo: 'aglomerado',
    provinciaId: null,
    departamentos: ['06007', '82084'],
    value: 10,
  },
])
const ba = og.find((row) => row.id === '06')
assertClose(ba?.value, 20, 'province average includes cross-province aglomerado')

assertEqual(
  parseMapSearch(ephSearchSchema, {}, ephSearchDefaults),
  ephSearchDefaults,
  'empty search uses defaults',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(ephSearchSchema, {}, ephSearchDefaults),
    ephSearchDefaults,
  ),
  {},
  'defaults omitted from URL',
)
assertEqual(
  parseMapSearch(
    ephSearchSchema,
    { ind: 'desocupacion', periodo: '2025-T4', sel: 3 },
    ephSearchDefaults,
  ),
  { ind: 'desocupacion', periodo: '2025-T4', sel: '3' },
  'valid params parse',
)
assertEqual(
  serializeMapSearch(
    parseMapSearch(
      ephSearchSchema,
      { ind: 'desocupacion', periodo: '2025-T4', sel: '03' },
      ephSearchDefaults,
    ),
    ephSearchDefaults,
  ),
  { ind: 'desocupacion', periodo: '2025-T4', sel: '03' },
  'non-defaults serialize',
)
assertEqual(
  parseMapSearch(ephSearchSchema, { periodo: '2025', sel: '' }, ephSearchDefaults),
  ephSearchDefaults,
  'invalid period falls back',
)

console.log('check-eph: ok')
