/**
 * Pure-function checks for IPC contribution, regional mapping and real wages.
 * Run: node --experimental-strip-types --no-warnings scripts/check-ipc.mjs
 */
import {
  CONTRIBUTION_METHOD_APROX,
  CONTRIBUTION_METHOD_INCIDENCIA,
  aperturasMasFinas,
  contribucionAproximada,
  incidenciasPorDivision,
  indexIpcSeries,
  lookupIpc,
  rankingAperturas,
  regionForDepartamento,
  valuesByDepartamento,
} from '../src/features/economia/lib/ipc.ts'
import {
  SALARIO_REAL_BASE_DEFAULT,
  indiceSalarioReal,
  rebaseIndice,
  resolveBasePeriodo,
  serieSalarioReal,
  variacionInteranual,
  ipcNacionalPorPeriodo,
} from '../src/features/economia/lib/salario-real.ts'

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

assertEqual(contribucionAproximada(2, 25), 0.5, 'vm × ponderación / 100')
assertEqual(contribucionAproximada(null, 25), null, 'null vm')
assertClose(indiceSalarioReal(200, 100), 2, 'salario / ipc')
assertEqual(indiceSalarioReal(200, 0), null, 'ipc cero')
assertClose(rebaseIndice(50, 25), 200, 'rebase 100')
assertClose(variacionInteranual(110, 100), 10, 'via real')

assertEqual(
  regionForDepartamento({ nombre: 'Comuna 1', provinciaId: '02' }),
  'gba',
  'CABA → GBA',
)
assertEqual(
  regionForDepartamento({ nombre: 'La Matanza', provinciaId: '06' }),
  'gba',
  'partido GBA',
)
assertEqual(
  regionForDepartamento({ nombre: 'Tandil', provinciaId: '06' }),
  'pampeana',
  'resto de BA → Pampeana',
)
assertEqual(
  regionForDepartamento({ nombre: 'Rosario', provinciaId: '82' }),
  'pampeana',
  'Santa Fe → Pampeana',
)
assertEqual(
  regionForDepartamento({ nombre: 'Capital', provinciaId: '50' }),
  'cuyo',
  'Mendoza → Cuyo',
)

const aperturas = [
  {
    id: 'ipc-0',
    clasificador: 'IPC',
    nivel: 'Nivel General',
    codigo: '0',
    descripcion: 'Nivel General',
    padreId: null,
    ponderaciones: { nacional: 100 },
  },
  {
    id: 'coicop-argentina-2019-01',
    clasificador: 'COICOP Argentina 2019',
    nivel: 'División',
    codigo: '01',
    descripcion: 'Alimentos',
    padreId: 'ipc-0',
    ponderaciones: { nacional: 40 },
  },
  {
    id: 'coicop-argentina-2019-02',
    clasificador: 'COICOP Argentina 2019',
    nivel: 'División',
    codigo: '02',
    descripcion: 'Bebidas',
    padreId: 'ipc-0',
    ponderaciones: { nacional: 60 },
  },
  {
    id: 'coicop-argentina-2019-01-1',
    clasificador: 'COICOP Argentina 2019',
    nivel: 'Grupo',
    codigo: '01.1',
    descripcion: 'Alimentos grupo',
    padreId: 'coicop-argentina-2019-01',
    ponderaciones: { gba: 20 },
  },
]

const series = [
  {
    periodo: '2026-11',
    regionId: 'nacional',
    aperturaId: 'ipc-0',
    indice: 200,
    vm: 2,
    via: 30,
    vacum: 20,
  },
  {
    periodo: '2026-11',
    regionId: 'nacional',
    aperturaId: 'coicop-argentina-2019-01',
    indice: 210,
    vm: 1,
    via: 20,
    vacum: 10,
  },
  {
    periodo: '2026-11',
    regionId: 'nacional',
    aperturaId: 'coicop-argentina-2019-02',
    indice: 190,
    vm: 3,
    via: 40,
    vacum: 25,
  },
  {
    periodo: '2026-11',
    regionId: 'gba',
    aperturaId: 'ipc-0',
    indice: 180,
    vm: 1.5,
    via: 28,
    vacum: 18,
  },
  {
    periodo: '2026-11',
    regionId: 'gba',
    aperturaId: 'coicop-argentina-2019-01-1',
    indice: 170,
    vm: 1.2,
    via: 22,
    vacum: 12,
  },
  {
    periodo: '2025-11',
    regionId: 'nacional',
    aperturaId: 'ipc-0',
    indice: 150,
    vm: 2.5,
    via: 40,
    vacum: 30,
  },
]

const index = indexIpcSeries(series)
assertEqual(lookupIpc(index, '2026-11', 'nacional', 'ipc-0')?.vm, 2, 'lookup')

const contrib = incidenciasPorDivision({
  aperturas,
  index,
  periodo: '2026-11',
  regionId: 'nacional',
})
assertEqual(contrib.metodo, CONTRIBUTION_METHOD_APROX, 'método aproximado')
const sum = contrib.rows.reduce((acc, row) => acc + row.contribucion, 0)
assertClose(sum, 2, 'contribuciones normalizadas suman vm general', 1e-9)

const published = incidenciasPorDivision({
  aperturas,
  index: indexIpcSeries([
    ...series,
    {
      periodo: '2026-11',
      regionId: 'nacional',
      aperturaId: 'coicop-argentina-2019-01',
      indice: 210,
      vm: 1,
      via: 20,
      vacum: 10,
      incidencia: 0.4,
    },
  ]),
  periodo: '2026-11',
  regionId: 'nacional',
})
assertEqual(published.metodo, CONTRIBUTION_METHOD_INCIDENCIA, 'usa incidencia publicada')

const rankingNacional = rankingAperturas({
  aperturas,
  index,
  periodo: '2026-11',
  regionId: 'nacional',
})
assertEqual(
  rankingNacional.map((r) => r.aperturaId),
  ['coicop-argentina-2019-01', 'coicop-argentina-2019-02'],
  'nacional rankea divisiones',
)
const rankingGba = rankingAperturas({
  aperturas,
  index,
  periodo: '2026-11',
  regionId: 'gba',
})
assertEqual(
  rankingGba.map((r) => r.aperturaId),
  ['coicop-argentina-2019-01-1'],
  'GBA rankea el nivel más fino',
)
assertEqual(
  aperturasMasFinas(aperturas, new Set(['coicop-argentina-2019-01'])).map((a) => a.id),
  ['coicop-argentina-2019-01'],
  'hoja cuando no hay hijos',
)

const mapValues = valuesByDepartamento({
  departamentos: [
    { id: '02007', nombre: 'Comuna 1', provinciaId: '02' },
    { id: '06427', nombre: 'La Matanza', provinciaId: '06' },
    { id: '06791', nombre: 'Tandil', provinciaId: '06' },
  ],
  index,
  periodo: '2026-11',
  aperturaId: 'ipc-0',
  metric: 'vm',
})
assertEqual(mapValues['02007'], 1.5, 'CABA usa GBA')
assertEqual(mapValues['06427'], 1.5, 'partido GBA')
assertEqual(mapValues['06791'], null, 'Tandil sin serie pampeana en fixture')

const salarios = [
  {
    periodo: '2023-11',
    total: { indice: 100, vm: 1, via: 10, vacum: 10 },
    privadoRegistrado: { indice: 100, vm: 1, via: 10, vacum: 10 },
    publico: { indice: 100, vm: 1, via: 10, vacum: 10 },
    noRegistrado: { indice: 100, vm: 1, via: 10, vacum: 10 },
  },
  {
    periodo: '2024-11',
    total: { indice: 180, vm: 1, via: 80, vacum: 70 },
    privadoRegistrado: { indice: 180, vm: 1, via: 80, vacum: 70 },
    publico: { indice: 180, vm: 1, via: 80, vacum: 70 },
    noRegistrado: { indice: 180, vm: 1, via: 80, vacum: 70 },
  },
]
const ipcRows = [
  {
    periodo: '2023-11',
    regionId: 'nacional',
    aperturaId: 'ipc-0',
    indice: 100,
    vm: 10,
    via: 100,
    vacum: 90,
  },
  {
    periodo: '2024-11',
    regionId: 'nacional',
    aperturaId: 'ipc-0',
    indice: 150,
    vm: 2,
    via: 50,
    vacum: 40,
  },
  {
    periodo: '2026-11',
    regionId: 'nacional',
    aperturaId: 'ipc-0',
    indice: 200,
    vm: 2,
    via: 30,
    vacum: 20,
  },
]
const ipcByPeriodo = ipcNacionalPorPeriodo(ipcRows)
assertEqual(
  resolveBasePeriodo(undefined, salarios, ipcByPeriodo),
  SALARIO_REAL_BASE_DEFAULT,
  'base default nov 2023',
)
const real = serieSalarioReal({
  salarios,
  ipcByPeriodo,
  sector: 'total',
  basePeriodo: '2023-11',
})
assertEqual(real.length, 2, 'alinea por período; IPC extra no entra')
assertClose(real[0].realRebased, 100, 'base = 100')
assertClose(real[1].real, 180 / 150, 'índice real')
assertClose(real[1].realRebased, ((180 / 150) / (100 / 100)) * 100, 'rebase')
assertClose(real[1].realVia, ((180 / 150) / (100 / 100) - 1) * 100, 'via real')

console.log('check-ipc: ok')
