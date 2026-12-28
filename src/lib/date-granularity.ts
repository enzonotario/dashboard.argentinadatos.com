import { formatDate } from '@/lib/format'

export type DateGranularity = 'day' | 'month' | 'quarter' | 'semester' | 'year'

/** Granularities shown as a named period of the year. */
export type PeriodGranularity = Extract<DateGranularity, 'quarter' | 'semester'>

/** Declared granularity whose observation dates are shown without a day. */
export type LabelGranularity = Exclude<DateGranularity, 'day'>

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
const PERIOD_ID_RE = /^(\d{4})-([TQS])([1-4])$/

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
  if (
    allStart &&
    median >= 170 &&
    median <= 195 &&
    points.every((p) => p.m === 1 || p.m === 7)
  ) {
    return 'semester'
  }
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

export function isPeriodGranularity(
  granularity: DateGranularity | null | undefined,
): granularity is PeriodGranularity {
  return granularity === 'quarter' || granularity === 'semester'
}

const PERIOD_NAMES: Record<PeriodGranularity, { long: string; short: string }> = {
  quarter: { long: 'trimestre', short: 'T' },
  semester: { long: 'semestre', short: 'S' },
}

/** Year and period number of an ISO date or a period id (`2026-T2`, `2026-Q2`, `2026-S1`). */
function periodOf(
  value: string,
  granularity: PeriodGranularity,
): { year: number; index: number } | null {
  const id = PERIOD_ID_RE.exec(value)
  if (id) {
    const isSemester = id[2] === 'S'
    const index = Number(id[3])
    if (isSemester !== (granularity === 'semester')) return null
    if (isSemester && index > 2) return null
    return { year: Number(id[1]), index }
  }
  const parsed = parseYmd(value)
  if (!parsed) return null
  if (granularity === 'semester') {
    return { year: parsed.y, index: parsed.m <= 6 ? 1 : 2 }
  }
  const useMonthEnd = isMonthEnd(parsed) && !isMonthStart(parsed)
  return {
    year: parsed.y,
    index: quarterIndex(parsed, useMonthEnd) ?? Math.ceil(parsed.m / 3),
  }
}

/** Long period label: "2° trimestre 2026", "1° semestre 2026". */
export function formatPeriodLong(value: string, granularity: PeriodGranularity): string {
  const period = periodOf(value, granularity)
  if (!period) return value
  return `${period.index}° ${PERIOD_NAMES[granularity].long} ${period.year}`
}

/** Compact period label for axis ticks and tight cells: "2T 2026", "1S 2026". */
export function formatPeriodCompact(
  value: string,
  granularity: PeriodGranularity,
): string {
  const period = periodOf(value, granularity)
  if (!period) return value
  return `${period.index}${PERIOD_NAMES[granularity].short} ${period.year}`
}

export function formatQuarterYear(value: string): string {
  return formatPeriodLong(value, 'quarter')
}

export function formatSemesterYear(value: string): string {
  return formatPeriodLong(value, 'semester')
}

export function formatYear(value: string): string {
  const parsed = parseYmd(value)
  return parsed ? String(parsed.y) : value.slice(0, 4)
}

/** Text label for a category date at the given granularity. */
export function formatCategoryDate(value: string, granularity: DateGranularity): string {
  switch (granularity) {
    case 'month':
      return formatMonthYear(value)
    case 'quarter':
    case 'semester':
      return formatPeriodLong(value, granularity)
    case 'year':
      return formatYear(value)
    default:
      return value
  }
}

/** Short label for chart axis ticks at the given granularity. */
export function formatCategoryDateCompact(
  value: string,
  granularity: DateGranularity,
): string {
  return isPeriodGranularity(granularity)
    ? formatPeriodCompact(value, granularity)
    : formatCategoryDate(value, granularity)
}

/** Every period start between the first and last date, keeping the given dates. */
export function fillPeriodDates(
  dates: readonly string[],
  granularity: PeriodGranularity,
): string[] {
  const sorted = uniqueSortedDates(dates)
  const first = sorted[0] ? parseYmd(sorted[0]) : null
  const lastDate = sorted.at(-1)
  const last = lastDate ? parseYmd(lastDate) : null
  if (!first || !last) return [...dates]
  const step = granularity === 'quarter' ? 3 : 6
  const start = first.y * 12 + first.m - 1
  const end = last.y * 12 + last.m - 1
  const filled = new Set(sorted)
  for (let month = start; month <= end; month += step) {
    const year = Math.floor(month / 12)
    filled.add(`${year}-${String((month % 12) + 1).padStart(2, '0')}-01`)
  }
  return [...filled].sort()
}

function hasClockTime(value: string | Date): boolean {
  if (value instanceof Date) {
    return value.getHours() !== 0 || value.getMinutes() !== 0 || value.getSeconds() !== 0
  }
  return HAS_TIME_RE.test(value)
}

/**
 * Format an observation date. When `dates` is a monthly, quarterly, half-yearly or annual series,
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
  if (normalized === 'r/p1m' || /^mensual(?: \(.+\))?$/.test(normalized)) return 'month'
  if (normalized === 'trimestral') return 'quarter'
  if (normalized === 'semestral') return 'semester'
  if (/^anual(?: \(.+\))?$/.test(normalized)) return 'year'
  return null
}

/** Month, quarter, semester or year declared by a frequency string, if any. */
export function labelFromFrequency(
  frequency: string | null | undefined,
): LabelGranularity | undefined {
  const granularity = granularityFromFrequency(frequency)
  return granularity && granularity !== 'day' ? granularity : undefined
}

/** Quarter or semester declared by a frequency string, if any. */
export function periodFromFrequency(
  frequency: string | null | undefined,
): PeriodGranularity | undefined {
  const granularity = granularityFromFrequency(frequency)
  return isPeriodGranularity(granularity) ? granularity : undefined
}

export function formatFrequencyDate(
  value: string | null | undefined,
  frequency?: string | null,
  dates?: readonly string[] | null,
): string {
  if (!value) return '—'
  const granularity = labelFromFrequency(frequency)
  // A declared frequency wins over detection on the date list.
  if (granularity && !hasClockTime(value)) return formatCategoryDate(value, granularity)
  if (dates && dates.length > 0) return formatSeriesDate(value, dates)
  return formatDate(value)
}
