import {
  formatCategoryDate,
  formatSeriesDate,
  type LabelGranularity,
} from '@/lib/date-granularity'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

interface LastUpdatedProps {
  date: string | Date
  className?: string
  showTime?: boolean
  /** Overrides date/datetime formatting (date-fns pattern). */
  pattern?: string
  label?: string
  /** Series observation dates; monthly series render as month + year. */
  dates?: readonly string[]
  /** Declared period of `date`, shown as "sep 2026", "2° trimestre 2026" or "2026". */
  period?: LabelGranularity
}

export function LastUpdated({
  date,
  className,
  showTime = false,
  pattern,
  label = 'Actualizado',
  dates,
  period,
}: LastUpdatedProps) {
  const formatted = pattern
    ? formatDate(date, pattern)
    : showTime
      ? formatDateTime(date)
      : period && typeof date === 'string'
        ? formatCategoryDate(date, period)
        : formatSeriesDate(date, dates)

  return (
    <span className={cn('text-muted-foreground font-mono text-[10px]', className)}>
      {label} {formatted}
    </span>
  )
}
