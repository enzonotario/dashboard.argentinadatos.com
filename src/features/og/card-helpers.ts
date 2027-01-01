/** Small builders shared by the card resolvers. */
import { formatCategoryDate, type LabelGranularity } from '@/lib/date-granularity'
import { formatChange, formatDate } from '@/lib/format'
import { lastChange } from '@/features/overview/lib/overview-stats'
import type { OgChangeTone, OgSparkPoint } from '@/features/og/types'

export function toneFromChange(
  value: number | null | undefined,
  invert = false,
): OgChangeTone {
  if (value == null || !Number.isFinite(value) || value === 0) return 'flat'
  const up = invert ? value < 0 : value > 0
  return up ? 'up' : 'down'
}

export function clipLabel(label: string, max = 26): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label
}

/** Bar label cut for the image, keeping the full name for the text version. */
export function clippedLabel(name: string, max: number): { label: string; name: string } {
  return { label: clipLabel(name, max), name }
}

export function periodLabel(points: OgSparkPoint[], period?: LabelGranularity): string {
  if (points.length < 2) return ''
  const format = (date: string) =>
    period ? formatCategoryDate(date, period) : formatDate(date)
  const first = format(points[0]!.date)
  const last = format(points[points.length - 1]!.date)
  return `${first} – ${last} · ${points.length} pts`
}

export function minMaxText(
  points: OgSparkPoint[],
  format: (n: number) => string,
): {
  minText: string
  maxText: string
} {
  const values = points.map((p) => p.value)
  return {
    minText: format(Math.min(...values)),
    maxText: format(Math.max(...values)),
  }
}

export function seriesChange(
  values: number[],
  mode: 'delta' | 'pct' = 'pct',
  invert = false,
): { text?: string; tone: OgChangeTone } {
  const ch = lastChange(values, mode)
  if (ch == null) return { tone: 'flat' }
  if (mode === 'pct') {
    return {
      text: formatChange(ch, { asPercent: true, asRatio: false }),
      tone: toneFromChange(ch, invert),
    }
  }
  return {
    text: formatChange(ch, { asPercent: false }),
    tone: toneFromChange(ch, invert),
  }
}
