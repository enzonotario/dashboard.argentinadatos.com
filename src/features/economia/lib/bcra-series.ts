import { formatArsPrice, formatChange, formatMillionScale } from '@/lib/format'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import type { BcraSeriePunto } from '@/types/bcra-series'
import type { TimeSeriesPoint, TimeSeriesSeries } from '@/components/charts/TimeSeriesChart'

export const BCRA_SERIES_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de BCRA.'

/** Bandas cambiarias start date (BCRA regime). */
export const BANDAS_SINCE = '2025-04-14'

export const DEPOSITOS_PESOS_BY_TYPE = [
  {
    slug: 'depositos-cuentas-corrientes-pesos',
    name: 'Cuentas corrientes',
  },
  {
    slug: 'depositos-cajas-ahorro-pesos',
    name: 'Cajas de ahorro',
  },
  {
    slug: 'depositos-plazo-fijo-tradicional-pesos',
    name: 'Plazo fijo tradicional',
  },
  {
    slug: 'depositos-plazo-fijo-uva-pesos',
    name: 'Plazo fijo UVA',
  },
] as const

export const DEPOSITOS_USD_LINES = [
  { slug: 'depositos-privados-usd', name: 'Total privados' },
  { slug: 'depositos-cajas-ahorro-usd', name: 'Cajas de ahorro' },
  { slug: 'depositos-plazo-fijo-usd', name: 'Plazo fijo' },
] as const

export const PRESTAMOS_PESOS_BY_LINE = [
  { slug: 'prestamos-adelantos-pesos', name: 'Adelantos' },
  { slug: 'prestamos-documentos-pesos', name: 'Documentos' },
  { slug: 'prestamos-hipotecarios-pesos', name: 'Hipotecarios' },
  { slug: 'prestamos-prendarios-pesos', name: 'Prendarios' },
  { slug: 'prestamos-personales-pesos', name: 'Personales' },
  { slug: 'prestamos-tarjetas-pesos', name: 'Tarjetas' },
  { slug: 'prestamos-otros-pesos', name: 'Otros' },
] as const

export function toChartPoints(rows: BcraSeriePunto[] | undefined): TimeSeriesPoint[] {
  return (rows ?? []).map((p) => ({ date: p.fecha, value: p.valor }))
}

export function lastBcraPoint(
  rows: BcraSeriePunto[] | undefined,
): BcraSeriePunto | null {
  if (!rows?.length) return null
  return rows[rows.length - 1]!
}

export function findValueOnDate(
  rows: BcraSeriePunto[] | undefined,
  fecha: string,
): number | null {
  if (!rows?.length) return null
  let best: number | null = null
  for (const p of rows) {
    if (p.fecha <= fecha) best = p.valor
    else break
  }
  return best
}

/** Align series to a shared date list; missing points stay null via chart. */
export function alignSeriesOnDates(
  dates: string[],
  rows: BcraSeriePunto[] | undefined,
): TimeSeriesPoint[] {
  if (!rows?.length) return []
  const byDate = new Map(rows.map((p) => [p.fecha, p.valor]))
  const out: TimeSeriesPoint[] = []
  for (const date of dates) {
    const value = byDate.get(date)
    if (value != null && Number.isFinite(value)) out.push({ date, value })
  }
  return out
}

export function unionFechas(
  ...seriesList: Array<BcraSeriePunto[] | undefined>
): string[] {
  const set = new Set<string>()
  for (const rows of seriesList) {
    for (const p of rows ?? []) set.add(p.fecha)
  }
  return [...set].sort()
}

export function bandWidthPoints(
  inferior: BcraSeriePunto[] | undefined,
  superior: BcraSeriePunto[] | undefined,
): TimeSeriesPoint[] {
  const dates = unionFechas(inferior, superior)
  const out: TimeSeriesPoint[] = []
  for (const date of dates) {
    const lo = findValueOnDate(inferior, date)
    const hi = findValueOnDate(superior, date)
    if (lo == null || hi == null) continue
    out.push({ date, value: hi - lo })
  }
  return out
}

export function buildBandasChartSeries(opts: {
  inferior: BcraSeriePunto[] | undefined
  superior: BcraSeriePunto[] | undefined
  mayorista: BcraSeriePunto[] | undefined
  minorista: BcraSeriePunto[] | undefined
  showMinorista: boolean
  bandColor: string
}): TimeSeriesSeries[] {
  const { inferior, superior, mayorista, minorista, showMinorista, bandColor } =
    opts
  const dates = unionFechas(inferior, superior)
  const base = alignSeriesOnDates(dates, inferior)
  const width = bandWidthPoints(inferior, superior)
  const piso = toChartPoints(inferior)
  const techo = toChartPoints(superior)
  const mayor = toChartPoints(mayorista)
  const minor = toChartPoints(minorista)

  const series: TimeSeriesSeries[] = [
    {
      id: 'banda-base',
      name: '',
      type: 'area',
      stack: 'banda',
      data: base,
      color: bandColor,
      areaOpacity: 0,
      lineOpacity: 0,
      hideInLegend: true,
      z: 1,
    },
    {
      id: 'banda',
      name: '',
      type: 'area',
      stack: 'banda',
      data: width,
      color: bandColor,
      areaOpacity: 0.28,
      lineOpacity: 0,
      hideInLegend: true,
      z: 1,
    },
    {
      id: 'banda-inferior',
      name: 'Piso',
      type: 'line',
      data: piso,
      lineWidth: 1,
      lineOpacity: 0.7,
      z: 2,
    },
    {
      id: 'banda-superior',
      name: 'Techo',
      type: 'line',
      data: techo,
      lineWidth: 1,
      lineOpacity: 0.7,
      z: 2,
    },
    {
      id: 'mayorista',
      name: 'Mayorista',
      type: 'line',
      data: mayor,
      lineWidth: 2,
      z: 4,
    },
  ]
  if (showMinorista) {
    series.push({
      id: 'minorista',
      name: 'Minorista',
      type: 'line',
      data: minor,
      lineWidth: 1.5,
      lineOpacity: 0.85,
      z: 3,
    })
  }
  return series
}

export function bandasKpis(
  mayorista: BcraSeriePunto[] | undefined,
  inferior: BcraSeriePunto[] | undefined,
  superior: BcraSeriePunto[] | undefined,
) {
  const lastMayor = lastBcraPoint(mayorista)
  const fecha = lastMayor?.fecha
  const mayor = lastMayor?.valor ?? null
  const piso =
    fecha != null ? findValueOnDate(inferior, fecha) : lastBcraPoint(inferior)?.valor ?? null
  const techo =
    fecha != null ? findValueOnDate(superior, fecha) : lastBcraPoint(superior)?.valor ?? null

  const distanciaTecho =
    mayor != null && techo != null && mayor !== 0 ? techo / mayor - 1 : null
  const posicionBanda =
    mayor != null && piso != null && techo != null && techo !== piso
      ? (mayor - piso) / (techo - piso)
      : null

  return {
    fecha: fecha ?? lastBcraPoint(superior)?.fecha ?? null,
    mayorista: mayor,
    techo,
    piso,
    distanciaTecho,
    posicionBanda,
  }
}

export function formatBandPercent(ratio: number | null): string {
  if (ratio == null || !Number.isFinite(ratio)) return '—'
  return formatChange(ratio, { asPercent: true, asRatio: true })
}

export function formatFxKpi(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatArsPrice(value)
}

export function stockStats(rows: BcraSeriePunto[] | undefined) {
  return computeSeriesStats(toDatedValues(rows ?? []))
}

export function formatStockArs(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatMillionScale(value)} ARS`
}

export function formatStockUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatMillionScale(value)} USD`
}

export function formatStockDelta(
  delta: number | null | undefined,
  currency: 'ARS' | 'USD',
): string {
  if (delta == null || !Number.isFinite(delta)) return '—'
  const sign = delta > 0 ? '+' : ''
  return `${sign}${formatMillionScale(delta)} ${currency}`
}

export function kpiStockFooter(
  stats: ReturnType<typeof stockStats>,
  currency: 'ARS' | 'USD',
): string {
  return `Δ 1M ${formatStockDelta(stats.delta1M, currency)} · Δ 1A ${formatStockDelta(stats.delta1A, currency)}`
}

/** Convert stacked absolute series to share-of-total (%) per date. */
export function toShareSeries(
  series: Array<{ id: string; name: string; data: TimeSeriesPoint[] }>,
): TimeSeriesSeries[] {
  const totals = new Map<string, number>()
  for (const s of series) {
    for (const p of s.data) {
      totals.set(p.date, (totals.get(p.date) ?? 0) + p.value)
    }
  }
  return series.map((s) => ({
    id: s.id,
    name: s.name,
    type: 'area' as const,
    stack: 'share',
    data: s.data
      .map((p) => {
        const total = totals.get(p.date) ?? 0
        if (total === 0) return null
        return { date: p.date, value: (p.value / total) * 100 }
      })
      .filter((p): p is TimeSeriesPoint => p != null),
  }))
}

/** Privados préstamos / depósitos ratio on shared dates. */
export function loanDepositRatio(
  prestamos: BcraSeriePunto[] | undefined,
  depositos: BcraSeriePunto[] | undefined,
): TimeSeriesPoint[] {
  const dates = unionFechas(prestamos, depositos)
  const out: TimeSeriesPoint[] = []
  for (const date of dates) {
    const p = findValueOnDate(prestamos, date)
    const d = findValueOnDate(depositos, date)
    if (p == null || d == null || d === 0) continue
    out.push({ date, value: (p / d) * 100 })
  }
  return out
}
