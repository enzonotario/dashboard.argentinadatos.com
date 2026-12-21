import { formatNumber } from '@/lib/format'
import type {
  TurismoHoteleriaDestino,
  TurismoHoteleriaRegion,
  TurismoInternacional,
  TurismoMeta,
  TurismoRegionId,
} from '@/types/turismo'

export const TURISMO_SOURCE_LABEL = 'ArgentinaDatos'
export const TURISMO_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (EOH y ETI).'
export const TURISMO_DEFAULT_PROVINCIA = '06'
export const TURISMO_MAP_METRICS = ['viajeros', 'ocupacion'] as const
export type TurismoMapMetric = (typeof TURISMO_MAP_METRICS)[number]

export const TURISMO_MAP_METRIC_LABEL: Record<TurismoMapMetric, string> = {
  viajeros: 'Viajeros',
  ocupacion: 'Ocupación de habitaciones',
}

export const TURISMO_PROVINCIA_NOMBRE: Record<string, string> = {
  '02': 'CABA',
  '06': 'Buenos Aires',
  '10': 'Catamarca',
  '14': 'Córdoba',
  '18': 'Corrientes',
  '22': 'Chaco',
  '26': 'Chubut',
  '30': 'Entre Ríos',
  '34': 'Formosa',
  '38': 'Jujuy',
  '42': 'La Pampa',
  '46': 'La Rioja',
  '50': 'Mendoza',
  '54': 'Misiones',
  '58': 'Neuquén',
  '62': 'Río Negro',
  '66': 'Salta',
  '70': 'San Juan',
  '74': 'San Luis',
  '78': 'Santa Cruz',
  '82': 'Santa Fe',
  '86': 'Santiago del Estero',
  '90': 'Tucumán',
  '94': 'Tierra del Fuego',
}

export const TURISMO_PASO_BREAKDOWN_IDS = [
  'via-aerea',
  'via-fluvial',
  'via-terrestre',
] as const

export function finiteNumber(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null
}

export function fechaToChartDate(fecha: string): string {
  return fecha.length === 7 ? `${fecha}-01` : fecha
}

export function formatMes(fecha: string | null | undefined): string {
  if (!fecha) return '—'
  const match = /^(\d{4})-(\d{2})/.exec(fecha)
  if (!match) return fecha
  return `${match[2]}/${match[1]}`
}

export function formatMesLabel(
  fecha: string | null | undefined,
  provisorio = false,
): string {
  const label = formatMes(fecha)
  return provisorio && label !== '—' ? `${label} (provisorio)` : label
}

export function formatCount(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return formatNumber(n, { maximumFractionDigits: 0 })
}

export function formatOccupancy(value: number | null | undefined): string {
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

export function formatYoyFooter(
  change: number | null,
  previousLabel: string,
): string | undefined {
  if (change == null) return undefined
  return `${formatSignedPct(change)} interanual vs ${previousLabel}`
}

export function previousYearMes(fecha: string): string | null {
  const match = /^(\d{4})-(\d{2})$/.exec(fecha)
  if (!match) return null
  return `${Number(match[1]) - 1}-${match[2]}`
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
  requested: string | null,
  meses: readonly string[],
  fallback: string | null,
): string | null {
  if (requested && meses.includes(requested)) return requested
  if (fallback && meses.includes(fallback)) return fallback
  return meses.at(-1) ?? fallback
}

export function provinciaDisplayName(id: string): string {
  return TURISMO_PROVINCIA_NOMBRE[id] ?? id
}

export function regionRow(
  rows: readonly TurismoHoteleriaRegion[],
  fecha: string | null,
  regionId: string,
): TurismoHoteleriaRegion | undefined {
  if (!fecha) return undefined
  return rows.find((row) => row.fecha === fecha && row.regionId === regionId)
}

export function monthIsProvisional(
  rows: readonly { fecha: string; provisorio?: boolean }[],
  fecha: string | null,
): boolean {
  if (!fecha) return false
  return rows.some((row) => row.fecha === fecha && row.provisorio === true)
}

export interface TurismoProvinciaAgg {
  id: string
  nombre: string
  viajeros: number | null
  ocupacion: number | null
  destinos: number
}

/** Sum destination travelers and traveler-weighted room occupancy by province. */
export function aggregateDestinosByProvincia(
  rows: readonly TurismoHoteleriaDestino[],
  fecha: string | null,
): TurismoProvinciaAgg[] {
  if (!fecha) return []
  const byProvincia = new Map<
    string,
    { viajeros: number; occWeight: number; occMass: number; destinos: number }
  >()

  for (const row of rows) {
    if (row.fecha !== fecha) continue
    const current = byProvincia.get(row.provinciaId) ?? {
      viajeros: 0,
      occWeight: 0,
      occMass: 0,
      destinos: 0,
    }
    current.destinos += 1
    const viajeros = finiteNumber(row.viajeros)
    if (viajeros != null) current.viajeros += viajeros
    const ocupacion = finiteNumber(row.ocupacionHabitaciones)
    if (ocupacion != null && viajeros != null && viajeros > 0) {
      current.occWeight += viajeros
      current.occMass += ocupacion * viajeros
    } else if (ocupacion != null && (viajeros == null || viajeros === 0)) {
      current.occWeight += 1
      current.occMass += ocupacion
    }
    byProvincia.set(row.provinciaId, current)
  }

  return [...byProvincia.entries()]
    .map(([id, agg]) => ({
      id,
      nombre: provinciaDisplayName(id),
      viajeros: agg.viajeros > 0 ? agg.viajeros : null,
      ocupacion: agg.occWeight > 0 ? agg.occMass / agg.occWeight : null,
      destinos: agg.destinos,
    }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
}

export function mapValuesByProvincia(
  aggregates: readonly TurismoProvinciaAgg[],
  metric: TurismoMapMetric,
): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  for (const row of aggregates) {
    values[row.id] = metric === 'ocupacion' ? row.ocupacion : row.viajeros
  }
  return values
}

export interface TurismoDestinoRankRow {
  id: string
  nombre: string
  provinciaId: string
  value: number
}

export function rankingDestinos(args: {
  rows: readonly TurismoHoteleriaDestino[]
  fecha: string | null
  metric: TurismoMapMetric
  provinciaId?: string | null
  limit?: number
}): TurismoDestinoRankRow[] {
  if (!args.fecha) return []
  const ranked: TurismoDestinoRankRow[] = []
  for (const row of args.rows) {
    if (row.fecha !== args.fecha) continue
    if (args.provinciaId && row.provinciaId !== args.provinciaId) continue
    const value =
      args.metric === 'ocupacion'
        ? finiteNumber(row.ocupacionHabitaciones)
        : finiteNumber(row.viajeros)
    if (value == null) continue
    ranked.push({
      id: row.destinoId,
      nombre: row.destino,
      provinciaId: row.provinciaId,
      value,
    })
  }
  ranked.sort((a, b) => b.value - a.value)
  return args.limit != null ? ranked.slice(0, args.limit) : ranked
}

export function hotelSeries(args: {
  rows: readonly TurismoHoteleriaRegion[]
  regionId: string
  field: 'viajerosResidentes' | 'viajerosNoResidentes' | 'viajeros'
}): { date: string; value: number }[] {
  return args.rows
    .filter((row) => row.regionId === args.regionId)
    .flatMap((row) => {
      const value = finiteNumber(row[args.field])
      if (value == null) return []
      return [{ date: fechaToChartDate(row.fecha), value }]
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function isNationalIntlRow(row: TurismoInternacional): boolean {
  return row.pasoId === 'total-vias' && !row.origenId
}

export function intlNationalRows(
  rows: readonly TurismoInternacional[],
): TurismoInternacional[] {
  return rows.filter(isNationalIntlRow)
}

export function intlSeries(args: {
  rows: readonly TurismoInternacional[]
  tipo: 'receptivo' | 'emisivo'
}): { date: string; value: number }[] {
  return intlNationalRows(args.rows)
    .filter((row) => row.tipo === args.tipo)
    .flatMap((row) => {
      const value = finiteNumber(row.turistas)
      if (value == null) return []
      return [{ date: fechaToChartDate(row.fecha), value }]
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function intlSaldoSeries(
  rows: readonly TurismoInternacional[],
): { date: string; value: number }[] {
  const byFecha = new Map<string, { receptivo?: number; emisivo?: number; saldo?: number }>()
  for (const row of intlNationalRows(rows)) {
    const current = byFecha.get(row.fecha) ?? {}
    const turistas = finiteNumber(row.turistas)
    if (row.tipo === 'receptivo' && turistas != null) current.receptivo = turistas
    if (row.tipo === 'emisivo' && turistas != null) current.emisivo = turistas
    const saldo = finiteNumber(row.saldo)
    if (saldo != null) current.saldo = saldo
    byFecha.set(row.fecha, current)
  }
  return [...byFecha.entries()]
    .flatMap(([fecha, item]) => {
      const value =
        item.saldo ??
        (item.receptivo != null && item.emisivo != null
          ? item.receptivo - item.emisivo
          : null)
      if (value == null) return []
      return [{ date: fechaToChartDate(fecha), value }]
    })
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function intlLatestNational(
  rows: readonly TurismoInternacional[],
  fecha: string | null,
  tipo: 'receptivo' | 'emisivo',
): TurismoInternacional | undefined {
  if (!fecha) return undefined
  return intlNationalRows(rows).find(
    (row) => row.fecha === fecha && row.tipo === tipo,
  )
}

export function intlSaldoForMes(
  rows: readonly TurismoInternacional[],
  fecha: string | null,
): number | null {
  if (!fecha) return null
  const emisivo = intlLatestNational(rows, fecha, 'emisivo')
  const published = finiteNumber(emisivo?.saldo)
  if (published != null) return published
  const receptivo = finiteNumber(intlLatestNational(rows, fecha, 'receptivo')?.turistas)
  const emisivoValue = finiteNumber(emisivo?.turistas)
  if (receptivo == null || emisivoValue == null) return null
  return receptivo - emisivoValue
}

export interface TurismoPasoRankRow {
  id: string
  nombre: string
  receptivo: number | null
  emisivo: number | null
}

export function intlPasoBreakdown(
  rows: readonly TurismoInternacional[],
  fecha: string | null,
  pasos: TurismoMeta['pasos'] | undefined,
): TurismoPasoRankRow[] {
  if (!fecha) return []
  return TURISMO_PASO_BREAKDOWN_IDS.map((id) => {
    const receptivo = rows.find(
      (row) =>
        row.fecha === fecha &&
        row.pasoId === id &&
        row.tipo === 'receptivo' &&
        !row.origenId,
    )
    const emisivo = rows.find(
      (row) =>
        row.fecha === fecha &&
        row.pasoId === id &&
        row.tipo === 'emisivo' &&
        !row.origenId,
    )
    return {
      id,
      nombre: pasos?.find((paso) => paso.id === id)?.nombre ?? id,
      receptivo: finiteNumber(receptivo?.turistas),
      emisivo: finiteNumber(emisivo?.turistas),
    }
  }).filter((row) => row.receptivo != null || row.emisivo != null)
}

export function regionOptions(
  meta: TurismoMeta | undefined,
): { id: TurismoRegionId | string; nombre: string }[] {
  const fromMeta = meta?.regiones ?? []
  if (fromMeta.length > 0) {
    return fromMeta.map((region) => ({ id: region.id, nombre: region.nombre }))
  }
  return [
    { id: 'total', nombre: 'Total país' },
    { id: 'caba', nombre: 'CABA' },
    { id: 'buenos-aires', nombre: 'Buenos Aires' },
    { id: 'cordoba', nombre: 'Córdoba' },
    { id: 'cuyo', nombre: 'Cuyo' },
    { id: 'litoral', nombre: 'Litoral' },
    { id: 'norte', nombre: 'Norte' },
    { id: 'patagonia', nombre: 'Patagonia' },
  ]
}
