import { IPC_APERTURA, IPC_REGION_IDS, type IpcApertura, type IpcRegionId } from '@/types/ipc'
import {
  IPC_REGION_LABEL,
  formatPeriodoMes,
  lookupIpc,
  metricValue,
  ponderacionDe,
  type IpcIndex,
} from '@/features/economia/lib/ipc'
import { formatNumber } from '@/lib/format'

export const ALIMENTOS_SOURCE_LABEL = 'ArgentinaDatos'
export const ALIMENTOS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (Índice de precios al consumidor).'

export const ALIMENTOS_DIVISION_ID = 'coicop-argentina-2019-01'

export const ALIMENTOS_GROUP_IDS = [
  'coicop-argentina-2019-01-1',
  'coicop-argentina-2019-01-2',
] as const

export const ALIMENTOS_CLASS_IDS = [
  'coicop-argentina-2019-01-1-1',
  'coicop-argentina-2019-01-1-2',
  'coicop-argentina-2019-01-1-4',
  'coicop-argentina-2019-01-1-5',
  'coicop-argentina-2019-01-1-6',
  'coicop-argentina-2019-01-1-7',
  'coicop-argentina-2019-01-1-8',
  'coicop-argentina-2019-01-2-1',
  'coicop-argentina-2019-01-2-2',
] as const

export type AlimentosClassId = (typeof ALIMENTOS_CLASS_IDS)[number]
export type AlimentosMetric = 'vm' | 'via'
export type AlimentosSerieMetric = 'via' | 'indice'

export const ALIMENTOS_SHORT_LABEL: Record<string, string> = {
  [ALIMENTOS_DIVISION_ID]: 'Alimentos y bebidas',
  'coicop-argentina-2019-01-1': 'Alimentos',
  'coicop-argentina-2019-01-2': 'Bebidas no alcohólicas',
  'coicop-argentina-2019-01-1-1': 'Pan y cereales',
  'coicop-argentina-2019-01-1-2': 'Carnes',
  'coicop-argentina-2019-01-1-4': 'Lácteos y huevos',
  'coicop-argentina-2019-01-1-5': 'Aceites',
  'coicop-argentina-2019-01-1-6': 'Frutas',
  'coicop-argentina-2019-01-1-7': 'Verduras',
  'coicop-argentina-2019-01-1-8': 'Azúcar y dulces',
  'coicop-argentina-2019-01-2-1': 'Café, té y yerba',
  'coicop-argentina-2019-01-2-2': 'Aguas y gaseosas',
}

export const ALIMENTOS_DEFAULT_SERIES_IDS = [
  ALIMENTOS_DIVISION_ID,
  'coicop-argentina-2019-01-1-2',
  'coicop-argentina-2019-01-1-7',
  'coicop-argentina-2019-01-1-1',
] as const

export const ALIMENTOS_SERIES_COLORS: Record<string, string> = {
  [ALIMENTOS_DIVISION_ID]: '#2563eb',
  'coicop-argentina-2019-01-1-1': '#d97706',
  'coicop-argentina-2019-01-1-2': '#dc2626',
  'coicop-argentina-2019-01-1-4': '#0f766e',
  'coicop-argentina-2019-01-1-5': '#ca8a04',
  'coicop-argentina-2019-01-1-6': '#16a34a',
  'coicop-argentina-2019-01-1-7': '#65a30d',
  'coicop-argentina-2019-01-1-8': '#db2777',
  'coicop-argentina-2019-01-2-1': '#7c3aed',
  'coicop-argentina-2019-01-2-2': '#0891b2',
}

/** Heatmap columns: class series exist only for the six IPC regions. */
export const ALIMENTOS_HEAT_REGION_IDS = IPC_REGION_IDS.filter(
  (id): id is Exclude<IpcRegionId, 'nacional'> => id !== 'nacional',
)

export const ALIMENTOS_CLASES_NACIONAL_NOTE =
  'INDEC publica grupos y clases de alimentos y bebidas por región. El total nacional está disponible para la división, no para cada rubro.'

export const ALIMENTOS_INCIDENCIA_NOTE =
  'Incidencia ≈ variación mensual × ponderación. En la división: (ponderación de la clase / ponderación de Alimentos y bebidas) × vm. En el nivel general: (ponderación de la clase / 100) × vm. Las ponderaciones son las de diciembre 2016. Las clases publicadas no cubren el 100 % de la división. Si falta la ponderación o la variación, se muestra —.'

export interface AlimentosRubroRow {
  aperturaId: string
  descripcion: string
  shortLabel: string
  codigo: string
  vm: number | null
  via: number | null
  vmPrev: number | null
  deltaVm: number | null
}

export interface AlimentosIncidenciaRow {
  aperturaId: string
  descripcion: string
  shortLabel: string
  vm: number | null
  ponderacion: number | null
  pesoDivision: number | null
  incidenciaDivision: number | null
  incidenciaGeneral: number | null
}

export interface AlimentosHeatCell {
  aperturaId: string
  regionId: IpcRegionId
  value: number | null
  general: number | null
}

export function alimentosLabel(
  aperturaId: string,
  aperturas: readonly IpcApertura[],
): string {
  const catalog = aperturas.find((item) => item.id === aperturaId)?.descripcion
  return ALIMENTOS_SHORT_LABEL[aperturaId] ?? catalog ?? aperturaId
}

export function alimentosDescripcion(
  aperturaId: string,
  aperturas: readonly IpcApertura[],
): string {
  return (
    aperturas.find((item) => item.id === aperturaId)?.descripcion ??
    ALIMENTOS_SHORT_LABEL[aperturaId] ??
    aperturaId
  )
}

export function previousPeriodo(
  periodos: readonly string[],
  periodo: string,
): string | null {
  const index = periodos.indexOf(periodo)
  if (index <= 0) return null
  return periodos[index - 1] ?? null
}

export function regionHasClases(
  index: IpcIndex,
  regionId: string,
  periodo: string,
): boolean {
  return ALIMENTOS_CLASS_IDS.some((id) => {
    const row = lookupIpc(index, periodo, regionId, id)
    return metricValue(row, 'vm') != null || metricValue(row, 'via') != null
  })
}

export function rubrosDelPeriodo(args: {
  aperturas: readonly IpcApertura[]
  index: IpcIndex
  periodo: string
  regionId: string
}): AlimentosRubroRow[] {
  const prev = previousPeriodo(args.index.periodos, args.periodo)
  const byId = new Map(args.aperturas.map((item) => [item.id, item]))
  return ALIMENTOS_CLASS_IDS.map((aperturaId) => {
    const apertura = byId.get(aperturaId)
    const punto = lookupIpc(args.index, args.periodo, args.regionId, aperturaId)
    const prevPunto = prev
      ? lookupIpc(args.index, prev, args.regionId, aperturaId)
      : undefined
    const vm = metricValue(punto, 'vm')
    const vmPrev = metricValue(prevPunto, 'vm')
    return {
      aperturaId,
      descripcion: apertura?.descripcion ?? alimentosDescripcion(aperturaId, args.aperturas),
      shortLabel: alimentosLabel(aperturaId, args.aperturas),
      codigo: apertura?.codigo ?? aperturaId,
      vm,
      via: metricValue(punto, 'via'),
      vmPrev,
      deltaVm: vm != null && vmPrev != null ? vm - vmPrev : null,
    }
  })
}

export function rubroQueMasSubio(
  rows: readonly AlimentosRubroRow[],
): AlimentosRubroRow | null {
  const ranked = rows.filter((row) => row.vm != null)
  if (!ranked.length) return null
  return ranked.reduce((best, row) => (row.vm! > best.vm! ? row : best))
}

/** Largest drop in monthly inflation versus the previous month. */
export function rubroQueMasFreno(
  rows: readonly AlimentosRubroRow[],
): AlimentosRubroRow | null {
  const ranked = rows.filter((row) => row.deltaVm != null)
  if (!ranked.length) return null
  return ranked.reduce((best, row) => (row.deltaVm! < best.deltaVm! ? row : best))
}

export function incidenciasPorRubro(args: {
  aperturas: readonly IpcApertura[]
  index: IpcIndex
  periodo: string
  regionId: string
}): AlimentosIncidenciaRow[] {
  const byId = new Map(args.aperturas.map((item) => [item.id, item]))
  const division = byId.get(ALIMENTOS_DIVISION_ID)
  const divisionWeight = ponderacionDe(division, args.regionId)

  return ALIMENTOS_CLASS_IDS.map((aperturaId) => {
    const apertura = byId.get(aperturaId)
    const punto = lookupIpc(args.index, args.periodo, args.regionId, aperturaId)
    const vm = metricValue(punto, 'vm')
    const ponderacion = ponderacionDe(apertura, args.regionId)
    const pesoDivision =
      ponderacion != null && divisionWeight != null && divisionWeight !== 0
        ? ponderacion / divisionWeight
        : null
    return {
      aperturaId,
      descripcion:
        apertura?.descripcion ?? alimentosDescripcion(aperturaId, args.aperturas),
      shortLabel: alimentosLabel(aperturaId, args.aperturas),
      vm,
      ponderacion,
      pesoDivision,
      incidenciaDivision:
        vm != null && pesoDivision != null ? pesoDivision * vm : null,
      incidenciaGeneral: vm != null && ponderacion != null ? (ponderacion / 100) * vm : null,
    }
  })
}

export function heatmapRubroRegion(args: {
  index: IpcIndex
  periodo: string
  metric: AlimentosMetric
  regionIds: readonly IpcRegionId[]
}): AlimentosHeatCell[] {
  const cells: AlimentosHeatCell[] = []
  for (const aperturaId of ALIMENTOS_CLASS_IDS) {
    for (const regionId of args.regionIds) {
      const punto = lookupIpc(args.index, args.periodo, regionId, aperturaId)
      const general = lookupIpc(
        args.index,
        args.periodo,
        regionId,
        IPC_APERTURA.nivelGeneral,
      )
      cells.push({
        aperturaId,
        regionId,
        value: metricValue(punto, args.metric),
        general: metricValue(general, args.metric),
      })
    }
  }
  return cells
}

export function serieAlimentos(args: {
  index: IpcIndex
  aperturaId: string
  regionId: string
  metric: AlimentosSerieMetric
}): Array<{ fecha: string; value: number }> {
  return (args.index.byApertura.get(args.aperturaId) ?? [])
    .filter((row) => row.regionId === args.regionId)
    .slice()
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .flatMap((row) => {
      const value = args.metric === 'indice' ? row.indice : row.via
      if (value == null || !Number.isFinite(value)) return []
      const fecha = /^\d{4}-\d{2}$/.test(row.periodo) ? `${row.periodo}-01` : row.periodo
      return [{ fecha, value }]
    })
}

export function formatSignedPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatNumber(value)} %`
}

export function formatPp(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatNumber(value)} pp`
}

export function regionLabel(regionId: IpcRegionId): string {
  return IPC_REGION_LABEL[regionId]
}

export function periodoLabel(periodo: string | null | undefined): string {
  return formatPeriodoMes(periodo)
}
