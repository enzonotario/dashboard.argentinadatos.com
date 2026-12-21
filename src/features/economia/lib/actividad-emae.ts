import { subYears } from 'date-fns'
import { formatNumber } from '@/lib/format'
import type {
  ActividadEmaeMeta,
  ActividadEmaePunto,
  ActividadEmaeSectorMeta,
  ActividadEmaeSectorPunto,
} from '@/types/actividad-emae'

export const EMAE_SECTOR_SOURCE_LABEL = 'ArgentinaDatos'
export const EMAE_FOOTNOTE = 'Fuente: ArgentinaDatos, con datos de INDEC (EMAE).'
export const EMAE_SECTOR_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (EMAE). INDEC no publica en este conjunto las contribuciones ponderadas por sector, así que los gráficos muestran variaciones y no incidencias.'

export const EMAE_SOURCE_META = {
  agency: 'ArgentinaDatos',
  frequency: 'Mensual',
  unit: 'Índice 2004=100',
} as const

export const EMAE_SECTOR_DEFAULT_IDS = ['D', 'F', 'G', 'A'] as const
export const EMAE_SECTOR_MAX_SELECTED = 4

export const EMAE_SECTOR_RANGES = [
  { id: '2A', label: '2A' },
  { id: '5A', label: '5A' },
  { id: '10A', label: '10A' },
  { id: 'MAX', label: 'MAX' },
] as const
export type EmaeSectorRange = (typeof EMAE_SECTOR_RANGES)[number]['id']

export interface EmaeSectorMonthRow {
  sectorId: string
  sector: string
  nombreCorto: string
  indice: number
  variacionInteranual: number | null
}

export interface EmaeHeatmapCell {
  sectorId: string
  fecha: string
  value: number | null
}

export function formatEmaeMes(fecha: string | null | undefined): string {
  if (!fecha) return '—'
  const match = /^(\d{4})-(\d{2})/.exec(fecha)
  if (!match) return fecha
  return `${match[2]}/${match[1]}`
}

export function formatSignedPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function formatIndex(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatNumber(value, { maximumFractionDigits: 1 })
}

export function fechaToChartDate(fecha: string): string {
  return fecha.length === 7 ? `${fecha}-01` : fecha
}

/** Nivel desestacionalizado — level / trend charts. Dates as YYYY-MM-DD. */
export function emaeDesestacionalizadaPoints(
  rows: readonly ActividadEmaePunto[],
): Array<{ date: string; value: number }> {
  return rows
    .filter((row) => Number.isFinite(row.desestacionalizada))
    .map((row) => ({
      date: fechaToChartDate(row.fecha),
      value: row.desestacionalizada,
    }))
}

/** Serie original — input for YoY (value_t / value_{t-12} − 1). */
export function emaeOriginalPoints(
  rows: readonly ActividadEmaePunto[],
): Array<{ date: string; value: number }> {
  return rows
    .filter((row) => Number.isFinite(row.original))
    .map((row) => ({
      date: fechaToChartDate(row.fecha),
      value: row.original,
    }))
}

export function uniqueMeses(rows: readonly { fecha: string }[]): string[] {
  return [...new Set(rows.map((row) => row.fecha))].sort()
}

export function resolveMes(
  requested: string | null | undefined,
  meses: readonly string[],
  fallback: string | null,
): string | null {
  if (requested && meses.includes(requested)) return requested
  if (fallback && meses.includes(fallback)) return fallback
  return meses.at(-1) ?? null
}

export function sectorLabel(
  sectorId: string,
  catalogo: readonly ActividadEmaeSectorMeta[] | undefined,
  fallback?: string,
): { nombre: string; nombreCorto: string } {
  const found = catalogo?.find((item) => item.id === sectorId)
  return {
    nombre: found?.nombre ?? fallback ?? sectorId,
    nombreCorto: found?.nombreCorto ?? fallback ?? sectorId,
  }
}

export function monthSectorRows(args: {
  rows: readonly ActividadEmaeSectorPunto[]
  meta: ActividadEmaeMeta | undefined
  fecha: string | null
}): EmaeSectorMonthRow[] {
  if (!args.fecha) return []
  const byId = new Map(
    args.rows
      .filter((row) => row.fecha === args.fecha)
      .map((row) => [row.sectorId, row]),
  )
  const catalogo = args.meta?.sectores ?? []
  const ids =
    catalogo.length > 0
      ? catalogo.map((item) => item.id)
      : [...byId.keys()]
  return ids.flatMap((id) => {
    const row = byId.get(id)
    if (!row) return []
    const labels = sectorLabel(id, catalogo, row.sector)
    return [
      {
        sectorId: id,
        sector: labels.nombre,
        nombreCorto: labels.nombreCorto,
        indice: row.indice,
        variacionInteranual: row.variacionInteranual ?? null,
      },
    ]
  })
}

export function rankingByYoy(rows: readonly EmaeSectorMonthRow[]): EmaeSectorMonthRow[] {
  return [...rows]
    .filter((row) => row.variacionInteranual != null)
    .sort((a, b) => (b.variacionInteranual ?? 0) - (a.variacionInteranual ?? 0))
}

export function sectorKpis(rows: readonly EmaeSectorMonthRow[]): {
  mayorSuba: EmaeSectorMonthRow | null
  mayorCaida: EmaeSectorMonthRow | null
  enAlza: number
  enBaja: number
  conDato: number
} {
  const ranked = rankingByYoy(rows)
  const mayorSuba = ranked[0] ?? null
  const mayorCaida = ranked.at(-1) ?? null
  let enAlza = 0
  let enBaja = 0
  for (const row of ranked) {
    const value = row.variacionInteranual ?? 0
    if (value > 0) enAlza += 1
    else if (value < 0) enBaja += 1
  }
  return { mayorSuba, mayorCaida, enAlza, enBaja, conDato: ranked.length }
}

export function lastNMeses(meses: readonly string[], n: number, hasta?: string | null): string[] {
  const end = hasta ? meses.filter((mes) => mes <= hasta) : [...meses]
  return end.slice(Math.max(0, end.length - n))
}

export function heatmapSectorYoy(args: {
  rows: readonly ActividadEmaeSectorPunto[]
  sectorIds: readonly string[]
  meses: readonly string[]
}): EmaeHeatmapCell[] {
  const byKey = new Map(
    args.rows.map((row) => [`${row.sectorId}|${row.fecha}`, row.variacionInteranual ?? null]),
  )
  const cells: EmaeHeatmapCell[] = []
  for (const sectorId of args.sectorIds) {
    for (const fecha of args.meses) {
      cells.push({
        sectorId,
        fecha,
        value: byKey.get(`${sectorId}|${fecha}`) ?? null,
      })
    }
  }
  return cells
}

export function filterByEmaeRange<T extends { fecha: string }>(
  points: readonly T[],
  range: EmaeSectorRange,
  now = new Date(),
): T[] {
  if (range === 'MAX') return [...points]
  const years = range === '2A' ? 2 : range === '5A' ? 5 : 10
  const cut = subYears(now, years).toISOString().slice(0, 7)
  return points.filter((point) => point.fecha.slice(0, 7) >= cut)
}

export function rebaseIndexSeries(
  points: readonly { fecha: string; value: number }[],
): { date: string; value: number }[] {
  const first = points.find((point) => point.value !== 0 && Number.isFinite(point.value))
  if (!first) return []
  return points.map((point) => ({
    date: fechaToChartDate(point.fecha),
    value: (point.value / first.value) * 100,
  }))
}

export function toggleSectorSelection(
  current: readonly string[],
  sectorId: string,
  max = EMAE_SECTOR_MAX_SELECTED,
): string[] {
  if (current.includes(sectorId)) {
    return current.filter((id) => id !== sectorId)
  }
  if (current.length >= max) return [...current]
  return [...current, sectorId]
}
