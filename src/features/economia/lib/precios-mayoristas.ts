import {
  fechaToChartDate,
  filterByEmaeRange,
  formatEmaeMes,
  formatSignedPct,
  lastNMeses,
  resolveMes,
  toggleSectorSelection,
  uniqueMeses,
  type EmaeHeatmapCell,
  type EmaeSectorRange,
} from '@/features/economia/lib/actividad-emae'
import type { FechaValor } from '@/types/economia'
import type {
  IccCatalogoItem,
  IccPunto,
  SipmAperturaPunto,
  SipmAperturaReciente,
  SipmCatalogoItem,
  SipmIndexId,
  SipmPunto,
} from '@/types/precios-mayoristas'

export {
  fechaToChartDate,
  filterByEmaeRange,
  formatEmaeMes,
  formatSignedPct,
  lastNMeses,
  resolveMes,
  toggleSectorSelection,
  uniqueMeses,
}

export type PreciosRange = Extract<EmaeSectorRange, '2A' | '5A' | 'MAX'>
export type VariacionMetric = 'mm' | 'yoy'

export const PRECIOS_RANGES = [
  { id: '2A', label: '2A' },
  { id: '5A', label: '5A' },
  { id: 'MAX', label: 'MAX' },
] as const

export const SIPM_INDEX_TABS = [
  { id: 'ipim', label: 'IPIM' },
  { id: 'ipib', label: 'IPIB' },
  { id: 'ipp', label: 'IPP' },
] as const

export const VARIACION_TABS = [
  { id: 'mm', label: 'Mensual' },
  { id: 'yoy', label: 'Interanual' },
] as const

export const PRECIOS_SOURCE_LABEL = 'ArgentinaDatos'
export const PRECIOS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (SIPM e ICC). El ICC se reexpresa con enero 2022 = 100.'
export const PRECIOS_NULL_LABEL = 's/d'
export const SIPM_DIVISION_MAX_SELECTED = 4
export const SIPM_HEATMAP_MONTHS = 24
export const SIPM_BAR_NIVEL = 'division'

/** Default evolution: Alimentos, Refinados, Químicos, Vehículos. */
export const SIPM_DIVISION_DEFAULT_IDS = [
  'division-15',
  'division-23',
  'division-24',
  'division-34',
] as const

export const ICC_GENERAL_ID = 'nivel-general'
export const ICC_MATERIALES_ID = '01'
export const ICC_MANO_OBRA_ID = '02'
export const ICC_GASTOS_ID = '03'

export interface MonthBarRow {
  id: string
  nombre: string
  nombreCorto: string
  valor: number | null
}

export function mesKey(fecha: string): string {
  return fecha.slice(0, 7)
}

export function isProvisional(
  row:
    | {
        estado?: string | null
        provisorio?: boolean
      }
    | null
    | undefined,
): boolean {
  if (!row) return false
  if (row.provisorio) return true
  const estado = row.estado?.toLowerCase()
  return estado === 'provisorio' || estado === 'provisional' || estado === 'preliminar'
}

export function formatNullablePct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return PRECIOS_NULL_LABEL
  return formatSignedPct(value)
}

export function sipmIndexRows(
  rows: readonly SipmPunto[],
  indice: SipmIndexId,
): SipmPunto[] {
  return rows.filter((row) => row.indice === indice)
}

export function latestSipmPoint(
  rows: readonly SipmPunto[],
  indice: SipmIndexId,
): SipmPunto | null {
  const series = sipmIndexRows(rows, indice)
  return series.at(-1) ?? null
}

export function sipmDivisiones(
  catalogo: readonly SipmCatalogoItem[] | undefined,
): SipmCatalogoItem[] {
  return (catalogo ?? []).filter((item) => item.nivel === SIPM_BAR_NIVEL)
}

export function iccCapitulosEItems(
  catalogo: readonly IccCatalogoItem[] | undefined,
): IccCatalogoItem[] {
  return (catalogo ?? []).filter(
    (item) => item.nivel === 'capitulo' || item.nivel === 'item',
  )
}

export function catalogoLabel(
  id: string,
  catalogo: readonly { id: string; nombre: string; nombreCorto: string }[] | undefined,
  fallback?: string,
): { nombre: string; nombreCorto: string } {
  const found = catalogo?.find((item) => item.id === id)
  return {
    nombre: found?.nombre ?? fallback ?? id,
    nombreCorto: found?.nombreCorto ?? fallback ?? id,
  }
}

export function metricValue(
  row: { variacionMensual?: number | null; variacionInteranual?: number | null },
  metric: VariacionMetric,
): number | null {
  const value = metric === 'mm' ? row.variacionMensual : row.variacionInteranual
  return value == null || !Number.isFinite(value) ? null : value
}

export function monthSipmDivisionRows(args: {
  rows: readonly SipmAperturaReciente[]
  catalogo: readonly SipmCatalogoItem[]
  fecha: string | null
  indice: SipmIndexId
  metric: VariacionMetric
}): MonthBarRow[] {
  if (!args.fecha) return []
  const byId = new Map(
    args.rows
      .filter(
        (row) =>
          row.fecha === args.fecha &&
          row.indice === args.indice &&
          row.nivel === SIPM_BAR_NIVEL,
      )
      .map((row) => [row.aperturaId, row]),
  )
  return args.catalogo.flatMap((item) => {
    const row = byId.get(item.id)
    if (!row) return []
    return [
      {
        id: item.id,
        nombre: item.nombre,
        nombreCorto: item.nombreCorto,
        valor: metricValue(row, args.metric),
      },
    ]
  })
}

export function monthIccCapituloRows(args: {
  rows: readonly IccPunto[]
  catalogo: readonly IccCatalogoItem[]
  fecha: string | null
  metric: VariacionMetric
}): MonthBarRow[] {
  if (!args.fecha) return []
  const byId = new Map(
    args.rows
      .filter((row) => row.fecha === args.fecha)
      .map((row) => [row.aperturaId, row]),
  )
  return args.catalogo.flatMap((item) => {
    const row = byId.get(item.id)
    return [
      {
        id: item.id,
        nombre: item.nombre,
        nombreCorto: item.nombreCorto,
        valor: row ? metricValue(row, args.metric) : null,
      },
    ]
  })
}

export function rankingByValor(rows: readonly MonthBarRow[]): MonthBarRow[] {
  return [...rows].sort((a, b) => {
    if (a.valor == null && b.valor == null) return a.nombreCorto.localeCompare(b.nombreCorto)
    if (a.valor == null) return 1
    if (b.valor == null) return -1
    return b.valor - a.valor
  })
}

export function heatmapSipmDivisionMm(args: {
  rows: readonly SipmAperturaReciente[]
  ids: readonly string[]
  meses: readonly string[]
  indice: SipmIndexId
}): EmaeHeatmapCell[] {
  const byKey = new Map(
    args.rows
      .filter((row) => row.indice === args.indice && row.nivel === SIPM_BAR_NIVEL)
      .map((row) => [`${row.aperturaId}|${row.fecha}`, row.variacionMensual ?? null]),
  )
  const cells: EmaeHeatmapCell[] = []
  for (const id of args.ids) {
    for (const fecha of args.meses) {
      cells.push({
        sectorId: id,
        fecha,
        value: byKey.get(`${id}|${fecha}`) ?? null,
      })
    }
  }
  return cells
}

export function iccSerie(
  rows: readonly IccPunto[],
  aperturaId: string,
): IccPunto[] {
  return rows.filter((row) => row.aperturaId === aperturaId)
}

export function latestIccPoint(
  rows: readonly IccPunto[],
  aperturaId: string,
): IccPunto | null {
  return iccSerie(rows, aperturaId).at(-1) ?? null
}

export function iccMetricSeries(
  rows: readonly IccPunto[],
  aperturaId: string,
  metric: VariacionMetric,
  range: PreciosRange,
): { date: string; value: number }[] {
  const points = iccSerie(rows, aperturaId)
    .map((row) => ({ fecha: row.fecha, value: metricValue(row, metric) }))
    .filter((point): point is { fecha: string; value: number } => point.value != null)
  return filterByEmaeRange(points, range).map((point) => ({
    date: fechaToChartDate(point.fecha),
    value: point.value,
  }))
}

export function sipmYoySeries(
  rows: readonly SipmPunto[],
  indice: SipmIndexId,
  range: PreciosRange,
): { date: string; value: number }[] {
  const points = sipmIndexRows(rows, indice)
    .filter((row) => row.variacionInteranual != null)
    .map((row) => ({
      fecha: row.fecha,
      value: row.variacionInteranual as number,
    }))
  return filterByEmaeRange(points, range).map((point) => ({
    date: fechaToChartDate(point.fecha),
    value: point.value,
  }))
}

export function ipcYoySeries(
  rows: readonly FechaValor[],
  range: PreciosRange,
): { date: string; value: number }[] {
  const points = rows.map((row) => ({ fecha: row.fecha, value: row.valor }))
  return filterByEmaeRange(points, range).map((point) => ({
    date: fechaToChartDate(point.fecha),
    value: point.value,
  }))
}

export function inflacionForMes(
  rows: readonly FechaValor[] | undefined,
  mes: string | null,
): number | null {
  if (!mes || !rows?.length) return null
  const found = rows.find((row) => mesKey(row.fecha) === mes)
  return found?.valor ?? null
}

export function sipmAperturaYoySeries(
  rows: readonly SipmAperturaPunto[],
  indice: SipmIndexId,
  range: PreciosRange,
): { date: string; value: number }[] {
  const points = rows
    .filter((row) => row.indice === indice && row.variacionInteranual != null)
    .map((row) => ({
      fecha: row.fecha,
      value: row.variacionInteranual as number,
    }))
  return filterByEmaeRange(points, range).map((point) => ({
    date: fechaToChartDate(point.fecha),
    value: point.value,
  }))
}

export function uniqueSipmMeses(
  rows: readonly SipmAperturaReciente[],
  indice: SipmIndexId,
): string[] {
  return uniqueMeses(
    rows.filter(
      (row) =>
        row.indice === indice &&
        row.nivel === SIPM_BAR_NIVEL &&
        row.variacionMensual != null,
    ),
  )
}

export function uniqueIccMeses(rows: readonly IccPunto[]): string[] {
  return uniqueMeses(
    rows.filter(
      (row) =>
        (row.nivel === 'capitulo' || row.nivel === 'item') &&
        row.variacionMensual != null,
    ),
  )
}
