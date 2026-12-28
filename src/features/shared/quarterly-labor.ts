import type {
  TimeSeriesPoint,
  TimeSeriesTooltipItem,
} from '@/components/charts/TimeSeriesChart'
import { formatPeriodLong } from '@/lib/date-granularity'
import { escapeHtml, formatNumber, formatPp } from '@/lib/format'

export const YOY_LABEL = 'vs. mismo trimestre del año anterior'
export const INDEC_FOOTNOTE = 'Fuente: ArgentinaDatos, con datos de INDEC.'
export const NO_DATA = 'no dato'

const PERIOD_RE = /^(\d{4})-T([1-4])$/

export function formatQuarter(period: string | null | undefined): string {
  if (!period) return '—'
  return PERIOD_RE.test(period) ? formatPeriodLong(period, 'quarter') : period
}

/** Same quarter of the previous year. */
export function yearAgo(period: string): string {
  const match = PERIOD_RE.exec(period)
  return match ? `${Number(match[1]) - 1}-T${match[2]}` : period
}

/** First day of the quarter, so TimeSeriesChart reads it as a quarter. */
export function quarterDate(period: string): string {
  const match = PERIOD_RE.exec(period)
  if (!match) return period
  const month = String((Number(match[2]) - 1) * 3 + 1).padStart(2, '0')
  return `${match[1]}-${month}-01`
}

export function dateToQuarter(date: string): string {
  const month = Number(date.slice(5, 7))
  return `${date.slice(0, 4)}-T${Math.ceil(month / 3)}`
}

export function sortedPeriods(rows: readonly { periodo: string }[]): string[] {
  return [...new Set(rows.map((row) => row.periodo))].sort()
}

export function byPeriod<T extends { periodo: string }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => a.periodo.localeCompare(b.periodo))
}

export function isNumber(value: number | null | undefined): value is number {
  return value != null && Number.isFinite(value)
}

export function round1(value: number): number {
  const rounded = Math.round(value * 10) / 10
  return rounded === 0 ? 0 : rounded
}

/** Difference in percentage points between two rates. */
export function ppChange(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  return isNumber(current) && isNumber(previous) ? round1(current - previous) : null
}

/** Relative change in percent between two levels. */
export function pctChange(
  current: number | null | undefined,
  previous: number | null | undefined,
): number | null {
  if (!isNumber(current) || !isNumber(previous) || previous === 0) return null
  return round1(((current - previous) / previous) * 100)
}

export function formatRate(value: number | null | undefined, missing = NO_DATA): string {
  if (!isNumber(value)) return missing
  return `${formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
}

export function formatAxisRate(value: number): string {
  return `${formatNumber(value, { maximumFractionDigits: 1 })}%`
}

/** Values already expressed in thousands. */
export function formatThousands(
  value: number | null | undefined,
  missing = NO_DATA,
): string {
  if (!isNumber(value)) return missing
  return `${formatNumber(value, { maximumFractionDigits: 0 })} mil`
}

export function formatAxisThousands(value: number): string {
  return formatNumber(value, { maximumFractionDigits: 0 })
}

export function formatPpChange(value: number | null | undefined): string {
  return isNumber(value) ? formatPp(value) : NO_DATA
}

export function formatPctChange(value: number | null | undefined): string {
  if (!isNumber(value)) return NO_DATA
  const rounded = round1(value)
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${formatNumber(rounded, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
}

export function changeTone(
  value: number | null,
  invert = false,
): 'positive' | 'negative' | 'muted' {
  if (value == null || value === 0) return 'muted'
  return value > 0 !== invert ? 'positive' : 'negative'
}

/** Drops null observations so they are never drawn as zero. */
export function quarterPoints<T extends { periodo: string }>(
  rows: readonly T[],
  pick: (row: T) => number | null | undefined,
): TimeSeriesPoint[] {
  return byPeriod(rows).flatMap((row) => {
    const value = pick(row)
    return isNumber(value) ? [{ date: quarterDate(row.periodo), value }] : []
  })
}

/**
 * Keep the points inside `cutoff`, but never fewer than the latest `minimum`
 * quarters, so short ranges still draw a line.
 */
export function windowPoints(
  points: TimeSeriesPoint[],
  cutoff: string | null,
  minimum = 5,
): TimeSeriesPoint[] {
  if (!cutoff) return points
  const inside = points.filter((point) => point.date >= cutoff)
  return inside.length >= minimum ? inside : points.slice(-minimum)
}

export function quarterTooltip(
  format: (value: number) => string,
  statusOf: (period: string) => string | null,
  total?: boolean,
) {
  return (date: string, items: TimeSeriesTooltipItem[]) => {
    const period = dateToQuarter(date)
    const status = statusOf(period)
    const header = `${formatQuarter(period)}${status ? ` (${status})` : ''}`
    const lines = items.map((item) => `${item.seriesName}: ${format(item.value)}`)
    if (total && items.length > 1) {
      lines.push(`Total: ${format(items.reduce((sum, item) => sum + item.value, 0))}`)
    }
    return [header, ...lines].map(escapeHtml).join('<br/>')
  }
}
