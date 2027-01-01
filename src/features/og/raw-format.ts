import { formatNumber } from '@/lib/format'

/** Exact value for text tables: no compact units, more decimals when small. */
export function formatRaw(value: number): string {
  return formatNumber(value, {
    maximumFractionDigits: Math.abs(value) < 1 ? 4 : 2,
  })
}
