import { formatNumber } from '@/lib/format'
import {
  ENERGIA_BIG_REGION_IDS,
  ENERGIA_LIVE_REGION_IDS,
  ENERGIA_SADI_ID,
  type CammesaDemandaPoint,
  type CammesaGeneracionPoint,
  type CammesaParticipacion,
  type EnergiaDemandaRow,
  type EnergiaGeneracionRow,
  type EnergiaRegion,
} from '@/types/energia'

export const ENERGIA_SOURCE_LABEL = 'ArgentinaDatos'
export const ENERGIA_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de CAMMESA.'
export const ENERGIA_GENERACION_NOTE = 'serie propia desde dic 2026'

export const ENERGIA_SOURCE_COLORS = {
  hidraulica: '#3b82f6',
  termica: '#c2410c',
  nuclear: '#7c3aed',
  renovable: '#16a34a',
  importacion: '#6b7280',
} as const

export type EnergiaSourceKey = keyof typeof ENERGIA_SOURCE_COLORS

export const ENERGIA_SOURCE_LABELS: Record<EnergiaSourceKey, string> = {
  hidraulica: 'Hidráulica',
  termica: 'Térmica',
  nuclear: 'Nuclear',
  renovable: 'Renovable',
  importacion: 'Importación',
}

export const ENERGIA_SOURCE_KEYS = [
  'hidraulica',
  'termica',
  'nuclear',
  'renovable',
  'importacion',
] as const satisfies readonly EnergiaSourceKey[]

const LIVE_CAMMESA_FIELDS = {
  hidraulica: 'hidraulico',
  termica: 'termico',
  nuclear: 'nuclear',
  renovable: 'renovable',
  importacion: 'importacion',
} as const

export function finiteNumber(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function formatMw(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 0 })} MW`
}

export function formatMwAxis(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (Math.abs(value) >= 1000) {
    return `${formatNumber(value / 1000, { maximumFractionDigits: 1 })} mil`
  }
  return formatNumber(value, { maximumFractionDigits: 0 })
}

export function formatGwh(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 1 })} GWh`
}

export function formatGwhAxis(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return formatNumber(value, { maximumFractionDigits: 1 })
}

export function formatTemp(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 1 })} °C`
}

export function formatShare(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function formatSignedPct(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  const sign = n > 0 ? '+' : ''
  return `${sign}${formatNumber(n, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function pctDiff(
  current: number | null | undefined,
  baseline: number | null | undefined,
): number | null {
  const a = finiteNumber(current)
  const b = finiteNumber(baseline)
  if (a == null || b == null || b === 0) return null
  return ((a - b) / b) * 100
}

/** CAMMESA timestamps use `-0300` instead of `-03:00`. */
export function parseCammesaFecha(fecha: string): Date | null {
  const normalized = fecha.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
  const date = new Date(normalized)
  return Number.isNaN(date.getTime()) ? null : date
}

export function cammesaDay(fecha: string): string {
  return fecha.slice(0, 10)
}

export function cammesaHhmm(fecha: string, day?: string | null): string {
  const time = fecha.match(/T(\d{2}:\d{2})/)?.[1]
  if (!time) return fecha
  if (day && cammesaDay(fecha) !== day && time === '00:00') return '24:00'
  return time
}

export function regionLabel(
  regionId: number,
  regiones: readonly EnergiaRegion[],
  fallback?: string,
): string {
  return (
    regiones.find((row) => row.id === regionId)?.nombre ??
    fallback ??
    String(regionId)
  )
}

export function liveRegionOptions(
  regiones: readonly EnergiaRegion[],
): Array<{ id: number; nombre: string }> {
  return ENERGIA_LIVE_REGION_IDS.map((id) => ({
    id,
    nombre: regionLabel(id, regiones, id === ENERGIA_SADI_ID ? 'SADI' : undefined),
  }))
}

export function dailyRegionOptions(
  rows: readonly EnergiaDemandaRow[],
  regiones: readonly EnergiaRegion[],
): Array<{ id: number; nombre: string }> {
  const ids = [...new Set(rows.map((row) => row.region))]
  const preferred = [ENERGIA_SADI_ID, ...ENERGIA_BIG_REGION_IDS]
  const rest = ids
    .filter((id) => !preferred.includes(id as (typeof preferred)[number]))
    .sort((a, b) =>
      regionLabel(a, regiones).localeCompare(regionLabel(b, regiones), 'es'),
    )
  return [...preferred.filter((id) => ids.includes(id)), ...rest].map((id) => ({
    id,
    nombre: regionLabel(
      id,
      regiones,
      rows.find((row) => row.region === id)?.regionNombre,
    ),
  }))
}

export function uniqueFechas(rows: readonly { fecha: string }[]): string[] {
  return [...new Set(rows.map((row) => row.fecha))].sort()
}

export function latestFecha(rows: readonly { fecha: string }[]): string | null {
  const fechas = uniqueFechas(rows)
  return fechas[fechas.length - 1] ?? null
}

export function demandaForRegion(
  rows: readonly EnergiaDemandaRow[],
  regionId: number,
): EnergiaDemandaRow[] {
  return rows
    .filter((row) => row.region === regionId)
    .slice()
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export function generacionForRegion(
  rows: readonly EnergiaGeneracionRow[],
  regionId: number,
): EnergiaGeneracionRow[] {
  return rows
    .filter((row) => row.region === regionId)
    .slice()
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export function seriesPoints(
  rows: readonly EnergiaDemandaRow[],
  field: keyof Pick<
    EnergiaDemandaRow,
    | 'demandaMaxima'
    | 'demandaMedia'
    | 'energia'
    | 'temperaturaMaxima'
    | 'temperaturaMedia'
    | 'temperaturaMinima'
  >,
): Array<{ date: string; value: number }> {
  const points: Array<{ date: string; value: number }> = []
  for (const row of rows) {
    const value = finiteNumber(row[field])
    if (value == null) continue
    points.push({ date: row.fecha, value })
  }
  return points
}

export function peakDemand(rows: readonly EnergiaDemandaRow[]): EnergiaDemandaRow | null {
  let best: EnergiaDemandaRow | null = null
  for (const row of rows) {
    const value = finiteNumber(row.demandaMaxima)
    if (value == null) continue
    const bestValue = finiteNumber(best?.demandaMaxima)
    if (best == null || bestValue == null || value > bestValue) best = row
  }
  return best
}

export function latestDayRows(
  rows: readonly EnergiaDemandaRow[],
  fecha: string | null,
): EnergiaDemandaRow[] {
  if (!fecha) return []
  return rows.filter((row) => row.fecha === fecha)
}

export function bigRegionLatest(
  rows: readonly EnergiaDemandaRow[],
  fecha: string | null,
): EnergiaDemandaRow[] {
  const day = latestDayRows(rows, fecha)
  const byId = new Map(day.map((row) => [row.region, row]))
  return ENERGIA_BIG_REGION_IDS.map((id) => byId.get(id)).filter(
    (row): row is EnergiaDemandaRow => row != null,
  )
}

export function tableRegionRows(
  rows: readonly EnergiaDemandaRow[],
  fecha: string | null,
  regiones: readonly EnergiaRegion[],
): EnergiaDemandaRow[] {
  const tipos = new Map(regiones.map((row) => [row.id, row.tipo ?? '']))
  return latestDayRows(rows, fecha)
    .filter((row) => {
      const tipo = tipos.get(row.region)
      if (tipo) return tipo === 'provincia' || tipo === 'distribuidora'
      return (
        row.region !== ENERGIA_SADI_ID &&
        !ENERGIA_BIG_REGION_IDS.includes(
          row.region as (typeof ENERGIA_BIG_REGION_IDS)[number],
        )
      )
    })
    .slice()
    .sort((a, b) => (finiteNumber(b.energia) ?? 0) - (finiteNumber(a.energia) ?? 0))
}

export function latestObservedDemand(
  points: readonly CammesaDemandaPoint[],
): CammesaDemandaPoint | null {
  for (let i = points.length - 1; i >= 0; i--) {
    const point = points[i]
    if (point && finiteNumber(point.demHoy) != null) return point
  }
  return null
}

export function latestTemperature(
  points: readonly CammesaDemandaPoint[],
  current: CammesaDemandaPoint | null,
): number | null {
  const fromCurrent = finiteNumber(current?.tempHoy)
  if (fromCurrent != null) return fromCurrent
  for (let i = points.length - 1; i >= 0; i--) {
    const value = finiteNumber(points[i]?.tempHoy)
    if (value != null) return value
  }
  return null
}

export function liveStamp(
  fecha: string | null | undefined,
): Date | string | undefined {
  if (!fecha) return undefined
  return parseCammesaFecha(fecha) ?? fecha
}

export function demandLiveSeries(points: readonly CammesaDemandaPoint[]) {
  const day = points[0] ? cammesaDay(points[0].fecha) : null
  const toPoints = (
    field: 'demHoy' | 'demAyer' | 'demSemanaAnt' | 'demPrevista',
  ) => {
    const series: Array<{ date: string; value: number }> = []
    for (const point of points) {
      const value = finiteNumber(point[field])
      if (value == null) continue
      series.push({ date: cammesaHhmm(point.fecha, day), value })
    }
    return series
  }
  return {
    hoy: toPoints('demHoy'),
    ayer: toPoints('demAyer'),
    semana: toPoints('demSemanaAnt'),
    prevista: toPoints('demPrevista'),
  }
}

export function generationLiveSeries(points: readonly CammesaGeneracionPoint[]) {
  const day = points[0] ? cammesaDay(points[0].fecha) : null
  return ENERGIA_SOURCE_KEYS.map((key) => {
    const field = LIVE_CAMMESA_FIELDS[key]
    const data: Array<{ date: string; value: number }> = []
    for (const point of points) {
      const value = finiteNumber(point[field])
      if (value == null) continue
      data.push({ date: cammesaHhmm(point.fecha, day), value })
    }
    return {
      id: key,
      name: ENERGIA_SOURCE_LABELS[key],
      color: ENERGIA_SOURCE_COLORS[key],
      data,
    }
  })
}

export function participationSlices(
  snapshot: CammesaParticipacion | null | undefined,
): Array<{ key: EnergiaSourceKey; name: string; mw: number; pct: number; color: string }> {
  if (!snapshot) return []
  const total =
    finiteNumber(snapshot.sumTotal) ??
    ENERGIA_SOURCE_KEYS.reduce((sum, key) => {
      return sum + (finiteNumber(snapshot[LIVE_CAMMESA_FIELDS[key]]) ?? 0)
    }, 0)
  return ENERGIA_SOURCE_KEYS.map((key) => {
    const mw = finiteNumber(snapshot[LIVE_CAMMESA_FIELDS[key]]) ?? 0
    const pct = total > 0 ? (mw / total) * 100 : 0
    return {
      key,
      name: ENERGIA_SOURCE_LABELS[key],
      mw,
      pct,
      color: ENERGIA_SOURCE_COLORS[key],
    }
  })
}

export function dailyGenerationSeries(rows: readonly EnergiaGeneracionRow[]) {
  return ENERGIA_SOURCE_KEYS.map((key) => ({
    id: key,
    name: ENERGIA_SOURCE_LABELS[key],
    color: ENERGIA_SOURCE_COLORS[key],
    data: rows
      .map((row) => {
        const value = finiteNumber(row[key])
        return value == null ? null : { date: row.fecha, value }
      })
      .filter((point): point is { date: string; value: number } => point != null),
  }))
}

export function latestGenerationRow(
  rows: readonly EnergiaGeneracionRow[],
): EnergiaGeneracionRow | null {
  return rows[rows.length - 1] ?? null
}
