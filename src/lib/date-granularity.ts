import { formatDate } from '@/lib/format'

export type DateGranularity = 'day' | 'month' | 'quarter' | 'year'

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

const DAY_MS = 86_400_000
const DATE_ONLY_RE = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/
const HAS_TIME_RE = /T\d{2}:\d{2}/

interface Ymd {
  y: number
  m: number
  d: number
}

function parseYmd(value: string): Ymd | null {
  const key = value.length >= 10 && value[4] === '-' ? value.slice(0, 10) : value
  const parts = DATE_ONLY_RE.exec(value.length === 7 ? value : key)
  if (!parts) return null
  const y = Number(parts[1])
  const m = Number(parts[2])
  const d = parts[3] != null ? Number(parts[3]) : 1
  if (!Number.isFinite(y) || m < 1 || m > 12 || d < 1 || d > 31) return null
  return { y, m, d }
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function isMonthStart(p: Ymd): boolean {
  return p.d === 1
}

function isMonthEnd(p: Ymd): boolean {
  return p.d === daysInMonth(p.y, p.m)
}

function uniqueSortedDates(dates: readonly string[]): string[] {
  return Array.from(new Set(dates.filter((d) => Boolean(d)))).sort()
}

function medianGapDays(dates: readonly string[]): number | null {
  const times = dates
    .map((d) => Date.parse(d.length === 7 ? `${d}-01` : d.slice(0, 10)))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b)
  if (times.length < 2) return null
  const gaps = times.slice(1).map((t, i) => (t - times[i]!) / DAY_MS)
  gaps.sort((a, b) => a - b)
  return gaps[Math.floor(gaps.length / 2)] ?? null
}

function quarterIndex(p: Ymd, useMonthEnd: boolean): number | null {
  if (useMonthEnd) {
    if (p.m === 3 || p.m === 6 || p.m === 9 || p.m === 12) return p.m / 3
    return null
  }
  if (p.m === 1 || p.m === 4 || p.m === 7 || p.m === 10) return (p.m - 1) / 3 + 1
  return null
}

/**
 * Infer observation frequency from category dates.
 * Monthly series are dated on day 01 or on the last day of the month, with a
 * median gap of about one month. Daily series keep mixed calendar days.
 */
export function detectDateGranularity(dates: readonly string[]): DateGranularity {
  const unique = uniqueSortedDates(dates)
  if (unique.length === 0) return 'day'
  if (unique.some((d) => HAS_TIME_RE.test(d))) return 'day'

  const parsed = unique.map(parseYmd)
  if (parsed.some((p) => p == null)) return 'day'
  const points = parsed as Ymd[]

  const allStart = points.every(isMonthStart)
  const allEnd = points.every(isMonthEnd)
  if (!allStart && !allEnd) return 'day'

  const median = medianGapDays(unique)
  if (median == null) return 'month'

  if (median >= 300) return 'year'
  if (median >= 70 && median < 120) {
    const useMonthEnd = allEnd && !allStart
    const allQuarter = points.every((p) => quarterIndex(p, useMonthEnd) != null)
    if (allQuarter) return 'quarter'
  }
  if (median >= 28 && median < 70) return 'month'
  return 'day'
}

export function isMonthlySeries(dates: readonly string[]): boolean {
  return detectDateGranularity(dates) === 'month'
}

/** Month + year label: "nov 2026". */
export function formatMonthYear(value: string): string {
  const parsed = parseYmd(value)
  if (!parsed) return value
  const label = MONTH_SHORT[parsed.m - 1]
  return label ? `${label} ${parsed.y}` : value
}

export function formatQuarterYear(value: string): string {
  const parsed = parseYmd(value)
  if (!parsed) return value
  const useMonthEnd = isMonthEnd(parsed) && !isMonthStart(parsed)
  const q = quarterIndex(parsed, useMonthEnd) ?? Math.ceil(parsed.m / 3)
  return `${q}T ${parsed.y}`
}

export function formatYear(value: string): string {
  const parsed = parseYmd(value)
  return parsed ? String(parsed.y) : value.slice(0, 4)
}

/** Axis/tooltip label for a category date at the given granularity. */
export function formatCategoryDate(value: string, granularity: DateGranularity): string {
  switch (granularity) {
    case 'month':
      return formatMonthYear(value)
    case 'quarter':
      return formatQuarterYear(value)
    case 'year':
      return formatYear(value)
    default:
      return value
  }
}

function hasClockTime(value: string | Date): boolean {
  if (value instanceof Date) {
    return value.getHours() !== 0 || value.getMinutes() !== 0 || value.getSeconds() !== 0
  }
  return HAS_TIME_RE.test(value)
}

/**
 * Format an observation date. When `dates` is a monthly/quarterly/annual series,
 * drop the day. Real timestamps (with time) stay on the default date format.
 */
export function formatSeriesDate(
  value: string | Date | null | undefined,
  dates?: readonly string[] | null,
): string {
  if (value == null || value === '') return '—'
  if (hasClockTime(value)) return formatDate(value)
  const raw = value instanceof Date ? value.toISOString().slice(0, 10) : value
  if (dates && dates.length > 0) {
    const granularity = detectDateGranularity(dates)
    if (granularity !== 'day') return formatCategoryDate(raw, granularity)
  }
  return formatDate(raw)
}

/** Source-meta frequency strings such as "Mensual" when the series dates are not at hand. */
export function granularityFromFrequency(
  frequency: string | null | undefined,
): DateGranularity | null {
  if (!frequency) return null
  const normalized = frequency.trim().toLowerCase()
  if (normalized === 'mensual') return 'month'
  if (normalized === 'trimestral') return 'quarter'
  if (normalized === 'anual') return 'year'
  return null
}

export function formatFrequencyDate(
  value: string | null | undefined,
  frequency?: string | null,
  dates?: readonly string[] | null,
): string {
  if (!value) return '—'
  if (dates && dates.length > 0) return formatSeriesDate(value, dates)
  const granularity = granularityFromFrequency(frequency)
  if (granularity && granularity !== 'day' && !hasClockTime(value)) {
    return formatCategoryDate(value, granularity)
  }
  return formatDate(value)
}
