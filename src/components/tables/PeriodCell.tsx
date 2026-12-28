import { formatCategoryDate, type LabelGranularity } from '@/lib/date-granularity'

interface PeriodCellProps {
  value: string
  period: LabelGranularity
}

/** Table cell with a period label; sorting keeps using the raw column value. */
export function PeriodCell({ value, period }: PeriodCellProps) {
  return <span className="whitespace-nowrap">{formatCategoryDate(value, period)}</span>
}
