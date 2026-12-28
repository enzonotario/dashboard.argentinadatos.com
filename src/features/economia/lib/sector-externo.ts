import { formatPeriodLong } from '@/lib/date-granularity'
import { formatNumber } from '@/lib/format'
import type {
  BalanzaPagosRow,
  BalanzaServicioRow,
  DeudaExternaRow,
  PosicionInversionRow,
  SectorExternoMeta,
} from '@/types/sector-externo'

export const SECTOR_EXTERNO_SOURCE_LABEL = 'ArgentinaDatos'
export const SECTOR_EXTERNO_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (Cuentas internacionales).'

export const CUENTA_CORRIENTE_PERIODS = ['trimestral', 'anual'] as const
export type CuentaCorrientePeriod = (typeof CUENTA_CORRIENTE_PERIODS)[number]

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

export const DEUDA_SECTOR_IDS = [
  'gobierno-general',
  'banco-central',
  'sociedades-depositos',
  'otros-sectores',
  'inversion-directa',
] as const
export type DeudaSectorId = (typeof DEUDA_SECTOR_IDS)[number]

export const DEUDA_SECTOR_LABEL: Record<DeudaSectorId, string> = {
  'gobierno-general': 'Gobierno general',
  'banco-central': 'Banco central',
  'sociedades-depositos': 'Sociedades de depósitos',
  'otros-sectores': 'Otros sectores',
  'inversion-directa': 'Inversión directa',
}

export const SERVICIO_SHORT_LABEL: Record<string, string> = {
  manufactura: 'Manufactura',
  mantenimiento: 'Mantenimiento',
  transporte: 'Transporte',
  viajes: 'Viajes',
  construccion: 'Construcción',
  'seguros-pensiones': 'Seguros y pensiones',
  financieros: 'Financieros',
  'propiedad-intelectual': 'Propiedad intelectual',
  'telecomunicaciones-informatica': 'Telecom. e informática',
  'otros-empresariales': 'Otros empresariales',
  'personales-culturales': 'Personales y culturales',
  gobierno: 'Gobierno',
}

const BOP_SUM_FIELDS = [
  'cuentaCorriente',
  'bienes',
  'servicios',
  'ingresoPrimario',
  'ingresoSecundario',
  'cuentaCapital',
  'cuentaFinanciera',
  'erroresOmisiones',
  'variacionReservas',
] as const

export function finiteNumber(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null
}

const QUARTER_MONTH: Record<number, string> = {
  1: '01',
  2: '04',
  3: '07',
  4: '10',
}

export function quarterToChartDate(fecha: string): string {
  const match = /^(\d{4})-Q([1-4])$/.exec(fecha)
  if (!match) return fecha.length === 7 ? `${fecha}-01` : fecha
  return `${match[1]}-${QUARTER_MONTH[Number(match[2])]}-01`
}

export function yearToChartDate(anio: number): string {
  return `${anio}-01-01`
}

export function formatQuarter(fecha: string | null | undefined): string {
  if (!fecha) return '—'
  return /^\d{4}-Q[1-4]$/.test(fecha) ? formatPeriodLong(fecha, 'quarter') : fecha
}

export function formatQuarterLabel(
  fecha: string | null | undefined,
  provisorio = false,
): string {
  const label = formatQuarter(fecha)
  return provisorio && label !== '—' ? `${label} (provisorio)` : label
}

export function formatYearLabel(anio: number | null, provisorio = false): string {
  if (anio == null) return '—'
  return provisorio ? `${anio} (provisorio)` : String(anio)
}

/**
 * Amounts already in millions of USD.
 * Stocks from 10.000 M use "mil M"; smaller flows stay in "US$ X M".
 */
export function formatUsdMillions(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 10_000) {
    return `${sign}US$ ${formatNumber(abs / 1000, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    })} mil M`
  }
  const digits = abs >= 100 ? 0 : abs >= 10 ? 1 : 2
  return `${sign}US$ ${formatNumber(abs, { maximumFractionDigits: digits })} M`
}

export function formatUsdMillionsAxis(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 10_000) {
    return `${sign}${formatNumber(abs / 1000, { maximumFractionDigits: 0 })} mil M`
  }
  return `${sign}${formatNumber(abs, { maximumFractionDigits: 0 })} M`
}

export function formatSharePct(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function pctChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null
  }
  return (current - previous) / Math.abs(previous)
}

export function formatSignedPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const pct = value * 100
  const sign = pct > 0 ? '+' : ''
  return `${sign}${formatNumber(pct, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function formatSignedUsdMillions(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  if (n === 0) return formatUsdMillions(0)
  const formatted = formatUsdMillions(Math.abs(n))
  return n > 0 ? `+${formatted}` : `-${formatted.replace(/^-/, '')}`
}

export function formatYoyPctFooter(
  change: number | null,
  previousLabel: string,
): string | undefined {
  if (change == null) return undefined
  return `${formatSignedPct(change)} interanual vs ${previousLabel}`
}

export function formatYoyDeltaFooter(
  delta: number | null,
  previousLabel: string,
): string | undefined {
  if (delta == null) return undefined
  return `${formatSignedUsdMillions(delta)} interanual vs ${previousLabel}`
}

export function previousYearQuarter(fecha: string): string | null {
  const match = /^(\d{4})-Q([1-4])$/.exec(fecha)
  if (!match) return null
  return `${Number(match[1]) - 1}-Q${match[2]}`
}

export function uniqueQuarters(rows: readonly { fecha: string }[]): string[] {
  return [...new Set(rows.map((row) => row.fecha))].sort()
}

export function latestQuarter(
  rows: readonly { fecha: string }[],
  fallback?: string | null,
): string | null {
  return uniqueQuarters(rows).at(-1) ?? fallback ?? null
}

export function quarterIsProvisional(
  rows: readonly { fecha: string; provisorio?: boolean }[],
  fecha: string | null,
): boolean {
  if (!fecha) return false
  return rows.some((row) => row.fecha === fecha && row.provisorio === true)
}

/** Prefer a percent change for stocks; use a dollar delta when the base is not comparable. */
export function yoyFooter(args: {
  current: number | null | undefined
  previous: number | null | undefined
  previousLabel: string
  preferDelta?: boolean
}): string | undefined {
  const current = finiteNumber(args.current)
  const previous = finiteNumber(args.previous)
  if (current == null || previous == null) return undefined
  const sameSign = current === 0 || previous === 0 || current * previous > 0
  if (!args.preferDelta && sameSign && previous !== 0) {
    return formatYoyPctFooter(pctChange(current, previous), args.previousLabel)
  }
  return formatYoyDeltaFooter(current - previous, args.previousLabel)
}

export function balanzaRow(
  rows: readonly BalanzaPagosRow[],
  fecha: string | null,
): BalanzaPagosRow | undefined {
  if (!fecha) return undefined
  return rows.find((row) => row.fecha === fecha)
}

export function deudaTotalRow(
  rows: readonly DeudaExternaRow[],
  fecha: string | null,
): DeudaExternaRow | undefined {
  if (!fecha) return undefined
  return rows.find((row) => row.fecha === fecha && row.sectorId === 'total')
}

export function piiRow(
  rows: readonly PosicionInversionRow[],
  fecha: string | null,
): PosicionInversionRow | undefined {
  if (!fecha) return undefined
  return rows.find((row) => row.fecha === fecha)
}

export interface AnnualBalanzaRow {
  anio: number
  fecha: string
  cuentaCorriente: number | null
  bienes: number | null
  servicios: number | null
  ingresoPrimario: number | null
  ingresoSecundario: number | null
  cuentaCapital: number | null
  cuentaFinanciera: number | null
  erroresOmisiones: number | null
  variacionReservas: number | null
  provisorio: boolean
  quarters: number
}

export function annualBalanza(rows: readonly BalanzaPagosRow[]): AnnualBalanzaRow[] {
  const byYear = new Map<number, BalanzaPagosRow[]>()
  for (const row of rows) {
    const list = byYear.get(row.anio) ?? []
    list.push(row)
    byYear.set(row.anio, list)
  }
  return [...byYear.entries()]
    .sort((a, b) => a[0] - b[0])
    .flatMap(([anio, yearRows]) => {
      if (yearRows.length < 4) return []
      const summed: AnnualBalanzaRow = {
        anio,
        fecha: `${anio}-Q4`,
        cuentaCorriente: 0,
        bienes: 0,
        servicios: 0,
        ingresoPrimario: 0,
        ingresoSecundario: 0,
        cuentaCapital: 0,
        cuentaFinanciera: 0,
        erroresOmisiones: 0,
        variacionReservas: 0,
        provisorio: yearRows.some((row) => row.provisorio === true),
        quarters: yearRows.length,
      }
      for (const field of BOP_SUM_FIELDS) {
        let total = 0
        let missing = false
        for (const row of yearRows) {
          const value = finiteNumber(row[field])
          if (value == null) {
            missing = true
            break
          }
          total += value
        }
        summed[field] = missing ? null : total
      }
      return [summed]
    })
}

export function cuentaCorrienteSeries(args: {
  rows: readonly BalanzaPagosRow[]
  period: CuentaCorrientePeriod
}): {
  stacked: {
    id: string
    name: string
    data: { date: string; value: number }[]
  }[]
  total: { date: string; value: number }[]
} {
  const source =
    args.period === 'anual' ? annualBalanza(args.rows) : [...args.rows]
  const stacked = CUENTA_CORRIENTE_COMPONENTS.map((component) => ({
    id: component.id,
    name: component.name,
    data: source.flatMap((row) => {
      const value = finiteNumber(row[component.field])
      if (value == null) return []
      const date =
        args.period === 'anual'
          ? yearToChartDate(row.anio)
          : quarterToChartDate(row.fecha)
      return [{ date, value }]
    }),
  }))
  const total = source.flatMap((row) => {
    const value = finiteNumber(row.cuentaCorriente)
    if (value == null) return []
    const date =
      args.period === 'anual'
        ? yearToChartDate(row.anio)
        : quarterToChartDate(row.fecha)
    return [{ date, value }]
  })
  return { stacked, total }
}

export function deudaSectorSeries(
  rows: readonly DeudaExternaRow[],
  meta?: SectorExternoMeta,
): {
  id: string
  name: string
  data: { date: string; value: number }[]
}[] {
  return DEUDA_SECTOR_IDS.map((sectorId) => {
    const nombre =
      meta?.sectoresDeuda?.find((item) => item.id === sectorId)?.nombre ??
      DEUDA_SECTOR_LABEL[sectorId]
    return {
      id: sectorId,
      name: DEUDA_SECTOR_LABEL[sectorId] ?? nombre,
      data: rows
        .filter((row) => row.sectorId === sectorId)
        .flatMap((row) => {
          const value = finiteNumber(row.monto)
          if (value == null) return []
          return [{ date: quarterToChartDate(row.fecha), value }]
        })
        .sort((a, b) => a.date.localeCompare(b.date)),
    }
  })
}

export interface DeudaShareRow {
  id: string
  nombre: string
  monto: number
  share: number
}

export function deudaShareLatest(
  rows: readonly DeudaExternaRow[],
  fecha: string | null,
  meta?: SectorExternoMeta,
): DeudaShareRow[] {
  if (!fecha) return []
  const total = finiteNumber(deudaTotalRow(rows, fecha)?.monto)
  if (total == null || total === 0) return []
  return DEUDA_SECTOR_IDS.flatMap((sectorId) => {
    const row = rows.find((item) => item.fecha === fecha && item.sectorId === sectorId)
    const monto = finiteNumber(row?.monto)
    if (monto == null) return []
    const nombre =
      DEUDA_SECTOR_LABEL[sectorId] ??
      meta?.sectoresDeuda?.find((item) => item.id === sectorId)?.nombre ??
      sectorId
    return [{ id: sectorId, nombre, monto, share: (monto / total) * 100 }]
  }).sort((a, b) => b.share - a.share)
}

export function piiSeries(
  rows: readonly PosicionInversionRow[],
  field: 'activos' | 'pasivos' | 'neta',
): { date: string; value: number }[] {
  return rows
    .flatMap((row) => {
      const value = finiteNumber(row[field])
      if (value == null) return []
      return [{ date: quarterToChartDate(row.fecha), value }]
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function latestCompleteYear(
  rows: readonly { anio: number; trimestre: number }[],
): number | null {
  const byYear = new Map<number, Set<number>>()
  for (const row of rows) {
    const set = byYear.get(row.anio) ?? new Set<number>()
    set.add(row.trimestre)
    byYear.set(row.anio, set)
  }
  const years = [...byYear.keys()].sort((a, b) => a - b)
  for (let i = years.length - 1; i >= 0; i--) {
    const year = years[i]!
    if ((byYear.get(year)?.size ?? 0) >= 4) return year
  }
  return years.at(-1) ?? null
}

export function yearIsProvisional(
  rows: readonly { anio: number; provisorio?: boolean }[],
  anio: number | null,
): boolean {
  if (anio == null) return false
  return rows.some((row) => row.anio === anio && row.provisorio === true)
}

export interface ServicioRankRow {
  id: string
  nombre: string
  fullName: string
  saldo: number
}

export function rankingServiciosAnual(
  rows: readonly BalanzaServicioRow[],
  anio: number | null,
  meta?: SectorExternoMeta,
): ServicioRankRow[] {
  if (anio == null) return []
  const byId = new Map<string, { saldo: number; nombre: string }>()
  for (const row of rows) {
    if (row.anio !== anio || row.servicioId === 'total') continue
    const saldo = finiteNumber(row.saldo)
    if (saldo == null) continue
    const current = byId.get(row.servicioId) ?? {
      saldo: 0,
      nombre: row.servicio,
    }
    current.saldo += saldo
    current.nombre = row.servicio
    byId.set(row.servicioId, current)
  }
  return [...byId.entries()]
    .map(([id, item]) => ({
      id,
      nombre:
        SERVICIO_SHORT_LABEL[id] ??
        meta?.servicios?.find((servicio) => servicio.id === id)?.nombre ??
        item.nombre,
      fullName:
        meta?.servicios?.find((servicio) => servicio.id === id)?.nombre ??
        item.nombre,
      saldo: item.saldo,
    }))
    .sort((a, b) => a.saldo - b.saldo)
}
