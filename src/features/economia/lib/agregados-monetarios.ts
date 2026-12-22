import { subDays, subYears } from 'date-fns'
import { formatChange, formatNumber } from '@/lib/format'
import { parsePointDate } from '@/features/economia/lib/range'
import {
  findValueOnDate,
  formatStockArs,
  formatStockDelta,
  lastBcraPoint,
} from '@/features/economia/lib/bcra-series'
import type { TimeSeriesPoint } from '@/components/charts/TimeSeriesChart'
import type { BcraSeriePunto } from '@/types/bcra-series'
import type { CerPunto } from '@/types/ejecucion-provincial'

export const AGREGADOS_NOMINAL_LINES = [
  { slug: 'base-monetaria', name: 'Base monetaria' },
  { slug: 'm1', name: 'M1' },
  { slug: 'm2', name: 'M2' },
  { slug: 'm3', name: 'M3' },
] as const

export const AGREGADOS_REAL_LINES = AGREGADOS_NOMINAL_LINES

export interface MoneyKpiStats {
  last: number | null
  lastDate: string | null
  delta30d: number | null
  yoyRatio: number | null
}

export interface PercentKpiStats {
  last: number | null
  lastDate: string | null
  delta30d: number | null
}

function findOnOrBefore(
  rows: Array<{ fecha: string; valor: number }>,
  targetKey: string,
): { fecha: string; valor: number } | null {
  let best: { fecha: string; valor: number } | null = null
  for (const p of rows) {
    if (p.fecha <= targetKey) best = p
    else break
  }
  return best
}

function targetKeyDaysAgo(fecha: string, days: number): string | null {
  const anchor = parsePointDate(fecha)
  if (!anchor) return null
  return subDays(anchor, days).toISOString().slice(0, 10)
}

function targetKeyYearsAgo(fecha: string, years: number): string | null {
  const anchor = parsePointDate(fecha)
  if (!anchor) return null
  return subYears(anchor, years).toISOString().slice(0, 10)
}

/** Latest stock, 30-day change, and year-over-year ratio. */
export function moneyKpiStats(rows: BcraSeriePunto[] | undefined): MoneyKpiStats {
  const series = rows ?? []
  const last = lastBcraPoint(series)
  if (!last) {
    return { last: null, lastDate: null, delta30d: null, yoyRatio: null }
  }
  const key30 = targetKeyDaysAgo(last.fecha, 30)
  const key1y = targetKeyYearsAgo(last.fecha, 1)
  const prev30 = key30 ? findOnOrBefore(series, key30) : null
  const prev1y = key1y ? findOnOrBefore(series, key1y) : null
  const yoyRatio =
    prev1y && prev1y.fecha !== last.fecha && prev1y.valor !== 0
      ? last.valor / prev1y.valor - 1
      : null
  return {
    last: last.valor,
    lastDate: last.fecha,
    delta30d:
      prev30 && prev30.fecha !== last.fecha ? last.valor - prev30.valor : null,
    yoyRatio,
  }
}

/** Latest percent series and 30-day change in percentage points. */
export function percentKpiStats(
  rows: BcraSeriePunto[] | undefined,
): PercentKpiStats {
  const series = rows ?? []
  const last = lastBcraPoint(series)
  if (!last) {
    return { last: null, lastDate: null, delta30d: null }
  }
  const key30 = targetKeyDaysAgo(last.fecha, 30)
  const prev30 = key30 ? findOnOrBefore(series, key30) : null
  return {
    last: last.valor,
    lastDate: last.fecha,
    delta30d:
      prev30 && prev30.fecha !== last.fecha ? last.valor - prev30.valor : null,
  }
}

export function formatYoyRatio(ratio: number | null | undefined): string {
  if (ratio == null || !Number.isFinite(ratio)) return '—'
  return formatChange(ratio, { asPercent: true, asRatio: true })
}

export function formatPercentPoints(delta: number | null | undefined): string {
  if (delta == null || !Number.isFinite(delta)) return '—'
  return `${formatChange(delta)} pp`
}

export function moneyKpiFooter(
  stats: MoneyKpiStats,
  dateLabel: string,
): string {
  return `${dateLabel} · Δ 30 d ${formatStockDelta(stats.delta30d, 'ARS')} · YoY ${formatYoyRatio(stats.yoyRatio)}`
}

export function percentKpiFooter(
  stats: PercentKpiStats,
  dateLabel: string,
): string {
  return `${dateLabel} · Δ 30 d ${formatPercentPoints(stats.delta30d)}`
}

export function formatPercentKpi(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatNumber(value)}%`
}

/**
 * Deflate a nominal stock by CER and rebase to the latest CER observation
 * so the result stays in millions of pesos of the last date.
 */
export function deflateByCer(
  rows: BcraSeriePunto[] | undefined,
  cer: CerPunto[] | undefined,
): TimeSeriesPoint[] {
  if (!rows?.length || !cer?.length) return []
  const lastCer = lastCerPoint(cer)
  if (!lastCer || lastCer.valor === 0) return []
  const out: TimeSeriesPoint[] = []
  for (const p of rows) {
    const cerValue = findCerOnDate(cer, p.fecha)
    if (cerValue == null || cerValue === 0 || !Number.isFinite(p.valor)) continue
    out.push({ date: p.fecha, value: p.valor * (lastCer.valor / cerValue) })
  }
  return out
}

function lastCerPoint(cer: CerPunto[]): CerPunto | null {
  if (!cer.length) return null
  return cer[cer.length - 1]!
}

function findCerOnDate(cer: CerPunto[], fecha: string): number | null {
  const found = findOnOrBefore(cer, fecha)
  return found?.valor ?? null
}

/** Year-over-year percent change of a stock series. */
export function yoyGrowthSeries(
  rows: BcraSeriePunto[] | undefined,
): TimeSeriesPoint[] {
  if (!rows?.length) return []
  const out: TimeSeriesPoint[] = []
  for (const p of rows) {
    const key = targetKeyYearsAgo(p.fecha, 1)
    if (!key) continue
    const prev = findValueOnDate(rows, key)
    if (prev == null || prev === 0) continue
    out.push({ date: p.fecha, value: (p.valor / prev - 1) * 100 })
  }
  return out
}

export function formatMoneyKpi(value: number | null | undefined): string {
  return formatStockArs(value)
}
