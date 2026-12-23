import {
  finiteNumber,
  formatSignedUsdMillions,
  formatUsdMillions,
  formatUsdMillionsAxis,
} from '@/features/economia/lib/sector-externo'
import { computeSeriesStats, toDatedValues } from '@/features/economia/lib/stats'
import type {
  BalanceCambiarioConceptoRow,
  BalanceCambiarioRow,
} from '@/types/balance-cambiario'

export const BALANCE_CAMBIARIO_SOURCE_LABEL = 'ArgentinaDatos'
export const BALANCE_CAMBIARIO_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de BCRA (Indicadores Cambiarios).'

export {
  finiteNumber,
  formatSignedUsdMillions,
  formatUsdMillions,
  formatUsdMillionsAxis,
}

export const CUENTA_CORRIENTE_COMPONENTS = [
  { id: 'bienes', field: 'bienes', name: 'Bienes' },
  { id: 'servicios', field: 'servicios', name: 'Servicios' },
  { id: 'ingresoPrimario', field: 'ingresoPrimario', name: 'Ingreso primario' },
  {
    id: 'ingresoSecundario',
    field: 'ingresoSecundario',
    name: 'Ingreso secundario',
  },
] as const

export type CuentaCorrienteField =
  (typeof CUENTA_CORRIENTE_COMPONENTS)[number]['field']

export const CUENTA_FINANCIERA_COMPONENTS = [
  { id: 'inversionDirecta', field: 'inversionDirecta', name: 'Inversión directa' },
  {
    id: 'inversionPortafolio',
    field: 'inversionPortafolio',
    name: 'Inversión de portafolio',
  },
  {
    id: 'prestamosFinancieros',
    field: 'prestamosFinancieros',
    name: 'Préstamos financieros',
  },
  { id: 'fmi', field: 'fmi', name: 'FMI' },
  {
    id: 'otrosOrganismos',
    field: 'otrosOrganismos',
    name: 'Otros organismos',
  },
  {
    id: 'compraVentaBilletesPrivado',
    field: 'compraVentaBilletesPrivado',
    name: 'Billetes sector privado',
  },
  {
    id: 'formacionActivosSectorFinanciero',
    field: 'formacionActivosSectorFinanciero',
    name: 'Activos sector financiero',
  },
  {
    id: 'formacionActivosSectorPublico',
    field: 'formacionActivosSectorPublico',
    name: 'Activos sector público',
  },
  {
    id: 'otrosMovimientos',
    field: 'otrosMovimientos',
    name: 'Otros movimientos',
  },
] as const

export type CuentaFinancieraField =
  (typeof CUENTA_FINANCIERA_COMPONENTS)[number]['field']

/** Aggregate fields shown in the month detail table (wide endpoint). */
export const DETAIL_AGGREGATES = [
  { field: 'cuentaCorriente', name: 'Cuenta corriente cambiaria' },
  { field: 'bienes', name: 'Bienes' },
  { field: 'servicios', name: 'Servicios' },
  { field: 'ingresoPrimario', name: 'Ingreso primario' },
  { field: 'ingresoSecundario', name: 'Ingreso secundario' },
  { field: 'cuentaCapital', name: 'Cuenta de capital' },
  { field: 'cuentaFinanciera', name: 'Cuenta financiera' },
  { field: 'inversionDirecta', name: 'Inversión directa' },
  { field: 'inversionPortafolio', name: 'Inversión de portafolio' },
  { field: 'prestamosFinancieros', name: 'Préstamos financieros' },
  { field: 'fmi', name: 'Operaciones con el FMI' },
  { field: 'otrosOrganismos', name: 'Otros organismos' },
  {
    field: 'compraVentaBilletesPrivado',
    name: 'Compra-venta de billetes (privado)',
  },
  {
    field: 'formacionActivosSectorFinanciero',
    name: 'Formación de activos — sector financiero',
  },
  {
    field: 'formacionActivosSectorPublico',
    name: 'Formación de activos — sector público',
  },
  { field: 'otrosMovimientos', name: 'Otros movimientos' },
  {
    field: 'variacionReservas',
    name: 'Variación de reservas por transacciones',
  },
  {
    field: 'variacionContableReservas',
    name: 'Variación contable de reservas',
  },
  { field: 'ajusteValuacion', name: 'Ajuste por valuación' },
] as const

export type DetailAggregateField = (typeof DETAIL_AGGREGATES)[number]['field']

/** Range tabs for monthly stacked charts — default 36 months (~3A). */
export const BALANCE_CC_RANGES = [
  { id: '12', label: '1A' },
  { id: '36', label: '3A' },
  { id: '60', label: '5A' },
  { id: '120', label: '10A' },
  { id: 'max', label: 'MAX' },
] as const
export type BalanceCcRangeId = (typeof BALANCE_CC_RANGES)[number]['id']

export function formatMes(fecha: string | null | undefined): string {
  if (!fecha) return '—'
  const match = /^(\d{4})-(\d{2})/.exec(fecha)
  if (!match) return fecha
  return `${match[2]}/${match[1]}`
}

export function uniqueMeses(rows: readonly { fecha: string }[]): string[] {
  return [...new Set(rows.map((row) => row.fecha))].sort()
}

export function latestMes(
  rows: readonly { fecha: string }[],
  fallback?: string | null,
): string | null {
  return uniqueMeses(rows).at(-1) ?? fallback ?? null
}

export function resolveMes(
  selected: string | null,
  meses: readonly string[],
  fallback: string | null,
): string | null {
  if (selected && meses.includes(selected)) return selected
  return fallback
}

export function previousMonthFecha(fecha: string): string | null {
  const match = /^(\d{4})-(\d{2})/.exec(fecha)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  if (month <= 1) return `${year - 1}-12-01`
  return `${year}-${String(month - 1).padStart(2, '0')}-01`
}

export function previousYearMes(fecha: string): string | null {
  const match = /^(\d{4})-(\d{2})/.exec(fecha)
  if (!match) return null
  return `${Number(match[1]) - 1}-${match[2]}-01`
}

export function balanceRow(
  rows: readonly BalanceCambiarioRow[],
  fecha: string | null,
): BalanceCambiarioRow | undefined {
  if (!fecha) return undefined
  return rows.find((row) => row.fecha === fecha)
}

export function filterLastMonths<T>(
  rows: readonly T[],
  rangeId: BalanceCcRangeId,
): T[] {
  if (rangeId === 'max') return [...rows]
  const n = Number(rangeId)
  if (!Number.isFinite(n) || n <= 0) return [...rows]
  return rows.slice(-n)
}

export function fieldSeries(
  rows: readonly BalanceCambiarioRow[],
  field: keyof BalanceCambiarioRow,
): { date: string; value: number }[] {
  return rows.flatMap((row) => {
    const value = finiteNumber(row[field] as number | null | undefined)
    if (value == null) return []
    return [{ date: row.fecha, value }]
  })
}

export function cuentaCorrienteChart(rows: readonly BalanceCambiarioRow[]): {
  stacked: {
    id: string
    name: string
    data: { date: string; value: number }[]
  }[]
  total: { date: string; value: number }[]
} {
  const stacked = CUENTA_CORRIENTE_COMPONENTS.map((component) => ({
    id: component.id,
    name: component.name,
    data: fieldSeries(rows, component.field),
  }))
  return {
    stacked,
    total: fieldSeries(rows, 'cuentaCorriente'),
  }
}

export function cuentaFinancieraItems(
  row: BalanceCambiarioRow | undefined,
): { label: string; fullLabel: string; value: number }[] {
  if (!row) return []
  return CUENTA_FINANCIERA_COMPONENTS.flatMap((component) => {
    const value = finiteNumber(row[component.field])
    if (value == null) return []
    return [
      {
        label: component.name,
        fullLabel: component.name,
        value,
      },
    ]
  })
}

/** Trailing 12-month sum; skips the first 11 incomplete windows. */
export function rollingSum12m(
  points: readonly { date: string; value: number }[],
): { date: string; value: number }[] {
  const out: { date: string; value: number }[] = []
  for (let i = 11; i < points.length; i++) {
    let sum = 0
    for (let j = i - 11; j <= i; j++) {
      sum += points[j]!.value
    }
    out.push({ date: points[i]!.date, value: sum })
  }
  return out
}

export function kpiDeltaFooter(stats: {
  delta1M: number | null
  delta1A: number | null
}): string {
  return `Δ 1M ${formatSignedUsdMillions(stats.delta1M)} · Δ 1A ${formatSignedUsdMillions(stats.delta1A)}`
}

export function seriesStatsForField(
  rows: readonly BalanceCambiarioRow[],
  field: keyof BalanceCambiarioRow,
) {
  return computeSeriesStats(toDatedValues(fieldSeries(rows, field)))
}

export function detailAggregateRows(
  row: BalanceCambiarioRow | undefined,
): { name: string; value: number | null }[] {
  if (!row) return []
  return DETAIL_AGGREGATES.map((item) => ({
    name: item.name,
    value: finiteNumber(row[item.field]),
  }))
}

export function conceptosForFecha(
  rows: readonly BalanceCambiarioConceptoRow[],
  fecha: string | null,
): BalanceCambiarioConceptoRow[] {
  if (!fecha) return []
  return rows
    .filter((row) => row.fecha === fecha)
    .slice()
    .sort((a, b) => a.nivel - b.nivel || a.codigo - b.codigo)
}

export const GROSS_FLOW_VIEWS = [
  { id: 'bienes', label: 'Bienes' },
  { id: 'fmi', label: 'FMI' },
  { id: 'billetes', label: 'Billetes' },
] as const
export type GrossFlowViewId = (typeof GROSS_FLOW_VIEWS)[number]['id']

/** Gross inflow/outflow pairs from the widened balance-cambiario endpoint. */
export function grossFlowItems(
  row: BalanceCambiarioRow | undefined,
  view: GrossFlowViewId,
): { label: string; fullLabel: string; value: number }[] {
  if (!row) return []
  const pair = (
    ingresoLabel: string,
    egresoLabel: string,
    ingreso: number | null | undefined,
    egreso: number | null | undefined,
  ) => {
    const inn = finiteNumber(ingreso)
    const out = finiteNumber(egreso)
    const items: { label: string; fullLabel: string; value: number }[] = []
    if (inn != null) {
      items.push({
        label: ingresoLabel,
        fullLabel: ingresoLabel,
        value: Math.abs(inn),
      })
    }
    if (out != null) {
      items.push({
        label: egresoLabel,
        fullLabel: egresoLabel,
        value: -Math.abs(out),
      })
    }
    return items
  }

  if (view === 'bienes') {
    return pair(
      'Cobros de exportaciones',
      'Pagos de importaciones',
      row.cobrosExportacionesBienes,
      row.pagosImportacionesBienes,
    )
  }
  if (view === 'fmi') {
    return pair(
      'Desembolsos del FMI',
      'Pagos al FMI',
      row.fmiIngresos,
      row.fmiEgresos,
    )
  }
  return pair(
    'Venta de billetes',
    'Compra de billetes',
    row.compraVentaBilletesIngresos,
    row.compraVentaBilletesEgresos,
  )
}
