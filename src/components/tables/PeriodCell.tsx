import { formatPeriodLong, type PeriodGranularity } from '@/lib/date-granularity'

interface PeriodCellProps {
  value: string
  period: PeriodGranularity
}

/** Table cell with a period label; sorting keeps using the raw column value. */
export function PeriodCell({ value, period }: PeriodCellProps) {
  return <span className="whitespace-nowrap">{formatPeriodLong(value, period)}</span>
}
