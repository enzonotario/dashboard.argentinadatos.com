import { format, subYears } from 'date-fns'
import { parsePointDate } from '@/features/sociedad/lib/range'

export interface DatedValue {
  date: string
  value: number
}

export interface DetailStats {
  last: number | null
  lastDate: string | null
  /** Change against the previous published point. */
  deltaPrev: number | null
  /** Change against the point one year before the last one. */
  delta1A: number | null
  min: number | null
  max: number | null
  dates?: string[]
}

/** Latest point on or before the target date, if any. */
function findAtOrBefore(points: DatedValue[], target: Date): DatedValue | null {
  const targetKey = format(target, 'yyyy-MM-dd')
  let best: DatedValue | null = null
  for (const p of points) {
    if (p.date <= targetKey) best = p
    else break
  }
  return best
}

export function computeDetailStats(points: DatedValue[]): DetailStats {
  if (points.length === 0) {
    return {
      last: null,
      lastDate: null,
      deltaPrev: null,
      delta1A: null,
      min: null,
      max: null,
      dates: [],
    }
  }
  const last = points[points.length - 1]!
  const values = points.map((p) => p.value)
  const previous = points[points.length - 2] ?? null
  const lastDate = parsePointDate(last.date)
  const ref1A = lastDate ? findAtOrBefore(points, subYears(lastDate, 1)) : null
  return {
    last: last.value,
    lastDate: last.date,
    deltaPrev: previous ? last.value - previous.value : null,
    delta1A: ref1A ? last.value - ref1A.value : null,
    min: Math.min(...values),
    max: Math.max(...values),
    dates: points.map((p) => p.date),
  }
}

export function toDatedValues(
  points: Array<{ date: string; value: number | null }>,
  { scale = 1 }: { scale?: number } = {},
): DatedValue[] {
  const out: DatedValue[] = []
  for (const p of points) {
    if (p.value == null || !Number.isFinite(p.value)) continue
    if (!parsePointDate(p.date)) continue
    out.push({ date: p.date, value: p.value * scale })
  }
  return out
}
