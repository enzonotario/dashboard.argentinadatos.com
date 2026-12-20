import { formatNumber } from '@/lib/format'
import type { IpcSeriePunto } from '@/types/ipc'
import {
  CONSUMO_MEDIO_IDS,
  type ConsumoJurisdiccionMeta,
  type ConsumoMedioId,
  type ConsumoProvinciaPunto,
  type ConsumoVentasPunto,
} from '@/types/consumo'

export const CONSUMO_SOURCE_LABEL = 'ArgentinaDatos'
export const CONSUMO_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (Encuesta de supermercados y autoservicios mayoristas).'
export const CONSUMO_CONSTANTES_NOTE =
  'Las ventas a precios constantes solo se publican para el total nacional.'
export const CONSUMO_METODOLOGIA_URL =
  'https://www.indec.gob.ar/ftp/cuadros/economia/metodologia30_supermercados_mayoristas.pdf'

const MONTH_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const

export const CONSUMO_RUBRO_SHORT: Record<string, string> = {
  bebidas: 'Bebidas',
  almacen: 'Almacén',
  panaderia: 'Panadería',
  lacteos: 'Lácteos',
  carnes: 'Carnes',
  'verduleria-fruteria': 'Verdulería',
  'alimentos-preparados-rotiseria': 'Rotisería',
  'limpieza-perfumeria': 'Limpieza',
  'indumentaria-calzado-textiles': 'Indumentaria',
  'electronicos-hogar': 'Electrónicos',
  otros: 'Otros',
}

export const CONSUMO_MEDIO_LABEL: Record<ConsumoMedioId, string> = {
  efectivo: 'Efectivo',
  debito: 'Débito',
  credito: 'Crédito',
  otros: 'Otros',
}

export const CONSUMO_MEDIO_COLOR: Record<ConsumoMedioId, string> = {
  efectivo: '#d97706',
  debito: '#2563eb',
  credito: '#7c3aed',
  otros: '#0f766e',
}

export const CONSUMO_MAP_METRICS = ['porBoca', 'porM2', 'yoy'] as const
export type ConsumoMapMetric = (typeof CONSUMO_MAP_METRICS)[number]

export const CONSUMO_MAP_METRIC_LABEL: Record<ConsumoMapMetric, string> = {
  porBoca: 'Por boca',
  porM2: 'Por m²',
  yoy: 'Interanual',
}

export const CONSUMO_CHART_METRICS = ['serie', 'interanual'] as const
export type ConsumoChartMetric = (typeof CONSUMO_CHART_METRICS)[number]

const BA_PARTS = new Set(['gba-24', 'resto-buenos-aires'])

export function sortByFecha<T extends { fecha: string }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export function fechaToPeriodo(fecha: string): string {
  return fecha.slice(0, 7)
}

export function periodoToFecha(periodo: string): string {
  return /^\d{4}-\d{2}$/.test(periodo) ? `${periodo}-01` : periodo
}

/** KPI / map period label: "sep 2026". */
export function formatConsumoPeriodo(fechaOrPeriodo: string | null | undefined): string {
  if (!fechaOrPeriodo) return '—'
  const periodo = fechaOrPeriodo.slice(0, 7)
  const match = /^(\d{4})-(\d{2})$/.exec(periodo)
  if (!match) return fechaOrPeriodo
  const month = MONTH_SHORT[Number(match[2]) - 1]
  return month ? `${month} ${match[1]}` : periodo
}

export function pctChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null
  }
  return ((current - previous) / Math.abs(previous)) * 100
}

export function sharePct(part: number | null | undefined, total: number): number | null {
  if (part == null || !Number.isFinite(part) || !Number.isFinite(total) || total === 0) {
    return null
  }
  return (part / total) * 100
}

export function formatSignedPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatNumber(value)} %`
}

export function formatSharePct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatNumber(value, { maximumFractionDigits: 1 })} %`
}

/**
 * Compact ARS labels for amounts published in thousands of pesos.
 * Converts miles → pesos before scaling.
 */
export function formatConsumoPesos(miles: number): string {
  if (!Number.isFinite(miles)) return '—'
  const pesos = miles * 1000
  const abs = Math.abs(pesos)
  const sign = pesos < 0 ? '-' : ''
  if (abs >= 1e12) {
    return `${sign}$${formatNumber(abs / 1e12, { maximumFractionDigits: 2 })} B`
  }
  if (abs >= 1e9) {
    return `${sign}$${formatNumber(abs / 1e9, { maximumFractionDigits: 1 })} mil M`
  }
  if (abs >= 1e6) {
    return `${sign}$${formatNumber(abs / 1e6, { maximumFractionDigits: 1 })} M`
  }
  return `${sign}$${formatNumber(abs, { maximumFractionDigits: 0 })}`
}

export function lastVentas(rows: readonly ConsumoVentasPunto[]): ConsumoVentasPunto | null {
  if (!rows.length) return null
  return sortByFecha(rows).at(-1) ?? null
}

export function ventasAtOffset(
  rows: readonly ConsumoVentasPunto[],
  fecha: string,
  monthsBack: number,
): ConsumoVentasPunto | null {
  const sorted = sortByFecha(rows)
  const index = sorted.findIndex((row) => row.fecha === fecha)
  if (index < 0) return null
  return sorted[index - monthsBack] ?? null
}

export function ventasYoY(
  rows: readonly ConsumoVentasPunto[],
  field: 'ventasCorrientes' | 'ventasConstantes',
): number | null {
  const last = lastVentas(rows)
  if (!last || last[field] == null) return null
  const previous = ventasAtOffset(rows, last.fecha, 12)
  if (!previous || previous[field] == null) return null
  return pctChange(last[field]!, previous[field]!)
}

export function onlineShare(row: ConsumoVentasPunto | null): number | null {
  if (!row) return null
  const online = row.canal.online
  const salon = row.canal.salon
  if (online == null || salon == null) return null
  return sharePct(online, online + salon)
}

export function medioShare(
  row: ConsumoVentasPunto | null,
  medio: ConsumoMedioId,
): number | null {
  if (!row) return null
  const values = CONSUMO_MEDIO_IDS.map((id) => row.mediosDePago[id])
  if (values.some((value) => value == null || !Number.isFinite(value))) return null
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  return sharePct(row.mediosDePago[medio] ?? null, total)
}

export function uniquePeriodos(rows: readonly { fecha: string }[]): string[] {
  return [...new Set(rows.map((row) => fechaToPeriodo(row.fecha)))].sort()
}

export function resolvePeriodo(
  requested: string | undefined,
  rows: readonly { fecha: string }[],
): string | null {
  const periodos = uniquePeriodos(rows)
  if (requested && periodos.includes(requested)) return requested
  return periodos.at(-1) ?? null
}

export function constantIndexSeries(
  rows: readonly ConsumoVentasPunto[],
  baseYear = 2017,
): Array<{ fecha: string; value: number }> {
  const sorted = sortByFecha(rows)
  const baseRows = sorted.filter(
    (row) =>
      row.fecha.startsWith(String(baseYear)) &&
      row.ventasConstantes != null &&
      Number.isFinite(row.ventasConstantes),
  )
  if (!baseRows.length) return []
  const base =
    baseRows.reduce((sum, row) => sum + row.ventasConstantes!, 0) / baseRows.length
  if (base === 0) return []
  return sorted.flatMap((row) => {
    if (row.ventasConstantes == null || !Number.isFinite(row.ventasConstantes)) {
      return []
    }
    return [{ fecha: row.fecha, value: (row.ventasConstantes / base) * 100 }]
  })
}

export function yoyConstantSeries(
  rows: readonly ConsumoVentasPunto[],
): Array<{ fecha: string; value: number }> {
  const sorted = sortByFecha(rows)
  const points: Array<{ fecha: string; value: number }> = []
  for (let i = 0; i < sorted.length; i += 1) {
    const row = sorted[i]!
    const previous = sorted[i - 12]
    if (row.ventasConstantes == null || previous?.ventasConstantes == null) continue
    const change = pctChange(row.ventasConstantes, previous.ventasConstantes)
    if (change == null) continue
    points.push({ fecha: row.fecha, value: change })
  }
  return points
}

export function movingAverage(
  points: readonly { fecha: string; value: number }[],
  window = 12,
): Array<{ fecha: string; value: number }> {
  const out: Array<{ fecha: string; value: number }> = []
  for (let i = window - 1; i < points.length; i += 1) {
    const slice = points.slice(i - window + 1, i + 1)
    if (slice.length < window) continue
    const avg = slice.reduce((sum, point) => sum + point.value, 0) / window
    out.push({ fecha: points[i]!.fecha, value: avg })
  }
  return out
}

export function rubroShares12m(
  rows: readonly ConsumoVentasPunto[],
): Array<{ id: string; label: string; share: number; total: number }> {
  const last12 = sortByFecha(rows).slice(-12)
  const totals = new Map<string, number>()
  let grand = 0
  for (const row of last12) {
    for (const [id, value] of Object.entries(row.rubros)) {
      if (value == null || !Number.isFinite(value)) continue
      totals.set(id, (totals.get(id) ?? 0) + value)
      grand += value
    }
  }
  if (grand === 0) return []
  return [...totals.entries()]
    .map(([id, total]) => ({
      id,
      label: CONSUMO_RUBRO_SHORT[id] ?? id,
      share: (total / grand) * 100,
      total,
    }))
    .sort((a, b) => b.share - a.share)
}

export function rubroYoyNominal(
  rows: readonly ConsumoVentasPunto[],
): Array<{ id: string; label: string; yoy: number }> {
  const last = lastVentas(rows)
  if (!last) return []
  const previous = ventasAtOffset(rows, last.fecha, 12)
  if (!previous) return []
  const ids = new Set([...Object.keys(last.rubros), ...Object.keys(previous.rubros)])
  const out: Array<{ id: string; label: string; yoy: number }> = []
  for (const id of ids) {
    const current = last.rubros[id]
    const prior = previous.rubros[id]
    if (current == null || prior == null) continue
    const yoy = pctChange(current, prior)
    if (yoy == null) continue
    out.push({ id, label: CONSUMO_RUBRO_SHORT[id] ?? id, yoy })
  }
  return out.sort((a, b) => b.yoy - a.yoy)
}

export function ipcNacionalVia(
  series: readonly IpcSeriePunto[],
  periodo: string | null,
): number | null {
  if (!periodo) return null
  const row = series.find(
    (item) =>
      item.regionId === 'nacional' &&
      item.aperturaId === 'ipc-0' &&
      item.periodo === periodo &&
      item.via != null &&
      Number.isFinite(item.via),
  )
  return row?.via ?? null
}

export function medioShareSeries(
  rows: readonly ConsumoVentasPunto[],
): Record<ConsumoMedioId, Array<{ fecha: string; value: number }>> {
  const series = {
    efectivo: [] as Array<{ fecha: string; value: number }>,
    debito: [] as Array<{ fecha: string; value: number }>,
    credito: [] as Array<{ fecha: string; value: number }>,
    otros: [] as Array<{ fecha: string; value: number }>,
  }
  for (const row of sortByFecha(rows)) {
    const values = CONSUMO_MEDIO_IDS.map((id) => row.mediosDePago[id])
    if (values.some((value) => value == null || !Number.isFinite(value))) continue
    const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
    if (total === 0) continue
    for (const id of CONSUMO_MEDIO_IDS) {
      series[id].push({
        fecha: row.fecha,
        value: ((row.mediosDePago[id] ?? 0) / total) * 100,
      })
    }
  }
  return series
}

export function onlineShareSeries(
  rows: readonly ConsumoVentasPunto[],
): Array<{ fecha: string; value: number }> {
  return sortByFecha(rows).flatMap((row) => {
    const share = onlineShare(row)
    return share == null ? [] : [{ fecha: row.fecha, value: share }]
  })
}

export interface ConsumoProvinciaAgg {
  id: string
  ventasCorrientes: number | null
  bocas: number | null
  superficie: number | null
}

function addNullable(a: number | null, b: number | null): number | null {
  if (a == null && b == null) return null
  return (a ?? 0) + (b ?? 0)
}

/** Roll INDEC jurisdictions up to province ids (BA = GBA-24 + rest). */
export function aggregateProvincias(
  rows: readonly ConsumoProvinciaPunto[],
  jurisdicciones: readonly ConsumoJurisdiccionMeta[],
  fecha: string,
): ConsumoProvinciaAgg[] {
  const metaById = new Map(jurisdicciones.map((item) => [item.id, item]))
  const byProv = new Map<string, ConsumoProvinciaAgg>()
  for (const row of rows) {
    if (row.fecha !== fecha) continue
    const meta = metaById.get(row.jurisdiccionId)
    const provinciaId =
      meta?.provinciaId ??
      (BA_PARTS.has(row.jurisdiccionId) ? '06' : row.jurisdiccionId)
    const current = byProv.get(provinciaId) ?? {
      id: provinciaId,
      ventasCorrientes: null,
      bocas: null,
      superficie: null,
    }
    current.ventasCorrientes = addNullable(current.ventasCorrientes, row.ventasCorrientes)
    current.bocas = addNullable(current.bocas, row.bocas)
    current.superficie = addNullable(current.superficie, row.superficie)
    byProv.set(provinciaId, current)
  }
  return [...byProv.values()]
}

export function provinciaMetricValue(
  current: ConsumoProvinciaAgg,
  previous: ConsumoProvinciaAgg | undefined,
  metric: ConsumoMapMetric,
): number | null {
  if (metric === 'porBoca') {
    if (
      current.ventasCorrientes == null ||
      current.bocas == null ||
      current.bocas === 0
    ) {
      return null
    }
    return current.ventasCorrientes / current.bocas
  }
  if (metric === 'porM2') {
    if (
      current.ventasCorrientes == null ||
      current.superficie == null ||
      current.superficie === 0
    ) {
      return null
    }
    return current.ventasCorrientes / current.superficie
  }
  if (
    current.ventasCorrientes == null ||
    previous?.ventasCorrientes == null
  ) {
    return null
  }
  return pctChange(current.ventasCorrientes, previous.ventasCorrientes)
}

export function mapValuesByProvincia(opts: {
  rows: readonly ConsumoProvinciaPunto[]
  jurisdicciones: readonly ConsumoJurisdiccionMeta[]
  fecha: string
  metric: ConsumoMapMetric
}): Record<string, number | null> {
  const current = aggregateProvincias(opts.rows, opts.jurisdicciones, opts.fecha)
  const previousFecha = `${Number(opts.fecha.slice(0, 4)) - 1}${opts.fecha.slice(4)}`
  const previous = new Map(
    aggregateProvincias(opts.rows, opts.jurisdicciones, previousFecha).map((row) => [
      row.id,
      row,
    ]),
  )
  const values: Record<string, number | null> = {}
  for (const row of current) {
    values[row.id] = provinciaMetricValue(row, previous.get(row.id), opts.metric)
  }
  return values
}

export function provinciaDisplayName(
  provinciaId: string,
  jurisdicciones: readonly ConsumoJurisdiccionMeta[],
): string {
  if (provinciaId === '06') return 'Buenos Aires'
  return (
    jurisdicciones.find((item) => item.provinciaId === provinciaId)?.nombre ??
    provinciaId
  )
}
