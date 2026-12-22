import { subYears } from 'date-fns'
import { formatChange, formatNumber } from '@/lib/format'
import { parsePointDate } from '@/features/economia/lib/range'
import { lastBcraPoint } from '@/features/economia/lib/bcra-series'
import type { TimeSeriesPoint } from '@/components/charts/TimeSeriesChart'
import type { BcraSeriePunto } from '@/types/bcra-series'
import type { InflacionPunto } from '@/types/economia'

export const TASAS_ACTIVAS_DAILY = [
  { slug: 'tasa-personales', name: 'Personales' },
  { slug: 'tasa-adelantos-empresas', name: 'Adelantos empresas' },
  { slug: 'tasa-baibar', name: 'BAIBAR' },
] as const

export const TASAS_ACTIVAS_MONTHLY = [
  { slug: 'tasa-adelantos', name: 'Adelantos' },
  { slug: 'tasa-documentos', name: 'Documentos' },
  { slug: 'tasa-hipotecarios', name: 'Hipotecarios' },
  { slug: 'tasa-hipotecarios-uva', name: 'Hipotecarios UVA' },
  { slug: 'tasa-prendarios', name: 'Prendarios' },
  { slug: 'tasa-personales-fija', name: 'Personales fija' },
  { slug: 'tasa-tarjetas', name: 'Tarjetas' },
] as const

export const TASAS_ACTIVAS_REAL_LINES = [
  { slug: 'tasa-personales-fija', name: 'Personales fija' },
  { slug: 'tasa-tarjetas', name: 'Tarjetas' },
  { slug: 'tasa-documentos', name: 'Documentos' },
] as const

export type TasaActivaSlug =
  | (typeof TASAS_ACTIVAS_DAILY)[number]['slug']
  | (typeof TASAS_ACTIVAS_MONTHLY)[number]['slug']

export interface TasaKpiStats {
  last: number | null
  lastDate: string | null
  deltaPrev: number | null
  delta1A: number | null
}

function findOnOrBefore(
  rows: BcraSeriePunto[],
  targetKey: string,
): BcraSeriePunto | null {
  let best: BcraSeriePunto | null = null
  for (const p of rows) {
    if (p.fecha <= targetKey) best = p
    else break
  }
  return best
}

/** Latest TNA, delta vs previous observation, and delta vs ~12 months ago. */
export function tasaKpiStats(rows: BcraSeriePunto[] | undefined): TasaKpiStats {
  const series = rows ?? []
  const last = lastBcraPoint(series)
  if (!last) {
    return { last: null, lastDate: null, deltaPrev: null, delta1A: null }
  }
  const prev = series.length >= 2 ? series[series.length - 2]! : null
  const anchor = parsePointDate(last.fecha)
  const yearAgo = anchor
    ? findOnOrBefore(series, subYears(anchor, 1).toISOString().slice(0, 10))
    : null
  return {
    last: last.valor,
    lastDate: last.fecha,
    deltaPrev: prev ? last.valor - prev.valor : null,
    delta1A:
      yearAgo && yearAgo.fecha !== last.fecha ? last.valor - yearAgo.valor : null,
  }
}

export function formatTna(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatNumber(value)}% TNA`
}

export function formatTnaPp(delta: number | null | undefined): string {
  if (delta == null || !Number.isFinite(delta)) return '—'
  return `${formatChange(delta)} pp`
}

export function tasaKpiFooter(stats: TasaKpiStats, dateLabel: string): string {
  const date = stats.lastDate ? dateLabel : '—'
  return `${date} · Δ obs. ${formatTnaPp(stats.deltaPrev)} · Δ 12 m ${formatTnaPp(stats.delta1A)}`
}

export function latestMonthlyBars(
  seriesBySlug: Record<string, BcraSeriePunto[] | undefined>,
): Array<{ label: string; value: number; fullLabel: string }> {
  const items: Array<{ label: string; value: number; fullLabel: string }> = []
  for (const line of TASAS_ACTIVAS_MONTHLY) {
    const last = lastBcraPoint(seriesBySlug[line.slug])
    if (!last || !Number.isFinite(last.valor)) continue
    items.push({
      label: line.name,
      value: last.valor,
      fullLabel: line.name,
    })
  }
  items.sort((a, b) => b.value - a.value)
  return items
}

/**
 * Approximate real annual rate from TNA and YoY inflation, both in percent:
 * (1 + TNA/100) / (1 + inflYoY/100) − 1, returned in percent.
 */
export function approxRealRate(tna: number, inflYoY: number): number {
  return ((1 + tna / 100) / (1 + inflYoY / 100) - 1) * 100
}

function monthKey(fecha: string): string {
  return fecha.slice(0, 7)
}

/** Align a monthly TNA series with YoY inflation on the same calendar month. */
export function realRateSeries(
  tnaRows: BcraSeriePunto[] | undefined,
  inflYoY: InflacionPunto[] | undefined,
): TimeSeriesPoint[] {
  if (!tnaRows?.length || !inflYoY?.length) return []
  const inflByMonth = new Map<string, number>()
  for (const p of inflYoY) {
    if (!Number.isFinite(p.valor)) continue
    inflByMonth.set(monthKey(p.fecha), p.valor)
  }
  const out: TimeSeriesPoint[] = []
  for (const p of tnaRows) {
    const infl = inflByMonth.get(monthKey(p.fecha))
    if (infl == null || !Number.isFinite(p.valor)) continue
    out.push({ date: p.fecha, value: approxRealRate(p.valor, infl) })
  }
  return out
}

export function inflationYoYPoints(
  inflYoY: InflacionPunto[] | undefined,
): TimeSeriesPoint[] {
  return (inflYoY ?? [])
    .filter((p) => Number.isFinite(p.valor))
    .map((p) => ({ date: p.fecha, value: p.valor }))
}
