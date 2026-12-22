import { formatStockArs, formatStockUsd, lastBcraPoint } from '@/features/economia/lib/bcra-series'
import type { TimeSeriesPoint } from '@/components/charts/TimeSeriesChart'
import type { BcraSeriePunto } from '@/types/bcra-series'

export const PASIVOS_REMUNERADOS_LINES = [
  { slug: 'letras-bcra-pesos', name: 'Letras en pesos' },
  { slug: 'letras-bcra-usd', name: 'Letras en moneda extranjera (en $)' },
  { slug: 'leliq', name: 'LELIQ' },
  { slug: 'pases-pasivos', name: 'Pases pasivos' },
] as const

export const FACTORES_BASE_LINES = [
  { slug: 'factor-compras-divisas-privado', name: 'Compras de divisas al privado' },
  { slug: 'factor-compras-divisas-tesoro', name: 'Compras de divisas al Tesoro' },
  { slug: 'factor-adelantos-transitorios', name: 'Adelantos transitorios' },
  { slug: 'factor-utilidades', name: 'Utilidades' },
  { slug: 'factor-resto-tesoro', name: 'Resto Tesoro' },
  { slug: 'factor-pases', name: 'Pases' },
  { slug: 'factor-leliq', name: 'LELIQ' },
  { slug: 'factor-redescuentos', name: 'Redescuentos' },
  { slug: 'factor-intereses', name: 'Intereses' },
  { slug: 'factor-lebac', name: 'LEBAC' },
  { slug: 'factor-letras-fiscales-liquidez', name: 'Letras fiscales de liquidez' },
  { slug: 'factor-otros', name: 'Otros' },
] as const

export type FactorSlug = (typeof FACTORES_BASE_LINES)[number]['slug']

export function seriesAllZero(data: TimeSeriesPoint[]): boolean {
  return data.length === 0 || data.every((p) => p.value === 0)
}

/** Sum daily flows into calendar-month totals dated on the first of the month. */
export function monthlySumFlows(
  rows: BcraSeriePunto[] | undefined,
): TimeSeriesPoint[] {
  if (!rows?.length) return []
  const sums = new Map<string, number>()
  for (const p of rows) {
    if (!Number.isFinite(p.valor)) continue
    const key = `${p.fecha.slice(0, 7)}-01`
    sums.set(key, (sums.get(key) ?? 0) + p.valor)
  }
  return [...sums.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, value]) => ({ date, value }))
}

export function lastAlignedSum(
  seriesList: Array<BcraSeriePunto[] | undefined>,
): { value: number | null; fecha: string | null } {
  let fecha: string | null = null
  for (const rows of seriesList) {
    const last = lastBcraPoint(rows)
    if (last && (fecha == null || last.fecha < fecha)) fecha = last.fecha
  }
  if (!fecha) return { value: null, fecha: null }
  let sum = 0
  let any = false
  for (const rows of seriesList) {
    const value = lastValueOnOrBefore(rows, fecha)
    if (value == null) continue
    sum += value
    any = true
  }
  return { value: any ? sum : null, fecha }
}

function lastValueOnOrBefore(
  rows: BcraSeriePunto[] | undefined,
  fecha: string,
): number | null {
  if (!rows?.length) return null
  let best: number | null = null
  for (const p of rows) {
    if (p.fecha <= fecha) best = p.valor
    else break
  }
  return best
}

export function formatBalanceArs(value: number | null | undefined): string {
  return formatStockArs(value)
}

export function formatBalanceUsd(value: number | null | undefined): string {
  return formatStockUsd(value)
}
