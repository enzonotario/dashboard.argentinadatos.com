import { formatPeriodLong } from '@/lib/date-granularity'
import { formatNumber } from '@/lib/format'
import type {
  EphIngresosDecilRow,
  EphIngresosDesigualdadRow,
  EphIngresosTipo,
} from '@/types/eph-ingresos'

export const INGRESOS_SOURCE_LABEL = 'ArgentinaDatos'
export const INGRESOS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (EPH). Los montos están en pesos nominales corrientes y no están deflactados.'

export const INGRESOS_TIPOS = [
  { id: 'per-capita-familiar', label: 'Per cápita familiar' },
  { id: 'individual', label: 'Individual' },
] as const

export function formatPeriodo(periodo: string | null | undefined): string {
  if (!periodo) return '—'
  return /^\d{4}-T[1-4]$/.test(periodo) ? formatPeriodLong(periodo, 'quarter') : periodo
}

export function periodoToChartDate(periodo: string): string {
  const match = /^(\d{4})-T([1-4])$/.exec(periodo)
  if (!match) return periodo
  const month = { '1': '03', '2': '06', '3': '09', '4': '12' }[match[2]] ?? '12'
  return `${match[1]}-${month}-01`
}

export function uniquePeriodos(
  rows: readonly { periodo: string }[],
): string[] {
  return [...new Set(rows.map((row) => row.periodo))].sort()
}

export function resolvePeriodo(
  requested: string | null | undefined,
  periodos: readonly string[],
  fallback: string | null,
): string | null {
  if (requested && periodos.includes(requested)) return requested
  if (fallback && periodos.includes(fallback)) return fallback
  return periodos.at(-1) ?? fallback
}

export function formatGini(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatNumber(value, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })
}

export function formatBrecha(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatNumber(value, { maximumFractionDigits: 1 })
}

export function formatPesosNominales(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `$ ${formatNumber(value, { maximumFractionDigits: 0 })}`
}

export function formatSharePct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function desigualdadRow(
  rows: readonly EphIngresosDesigualdadRow[],
  periodo: string | null,
  tipo: EphIngresosTipo,
): EphIngresosDesigualdadRow | undefined {
  if (!periodo) return undefined
  return rows.find((row) => row.periodo === periodo && row.tipo === tipo)
}

export function previousPeriodo(
  periodos: readonly string[],
  periodo: string | null,
): string | null {
  if (!periodo) return null
  const index = periodos.indexOf(periodo)
  if (index <= 0) return null
  return periodos[index - 1] ?? null
}

export function giniSeries(
  rows: readonly EphIngresosDesigualdadRow[],
): { date: string; value: number }[] {
  return rows
    .filter((row) => row.tipo === 'per-capita-familiar' && row.gini != null)
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .map((row) => ({
      date: periodoToChartDate(row.periodo),
      value: row.gini as number,
    }))
}

export function decilesForPeriod(
  rows: readonly EphIngresosDecilRow[],
  periodo: string | null,
  tipo: EphIngresosTipo,
): EphIngresosDecilRow[] {
  if (!periodo) return []
  return rows
    .filter((row) => row.periodo === periodo && row.tipo === tipo)
    .sort((a, b) => a.decil - b.decil)
}
