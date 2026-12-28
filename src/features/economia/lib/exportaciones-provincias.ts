import { formatPeriodLong } from '@/lib/date-granularity'
import { formatNumber } from '@/lib/format'
import type {
  ComercioExteriorProvinciaAnual,
  ComercioExteriorProvinciaDestino,
  ComercioExteriorProvinciaProductoPunto,
  ComercioExteriorProvinciaProductos,
  ComercioExteriorProvinciaSemestral,
  ComercioExteriorProvinciasCatalogo,
} from '@/types/comercio-exterior-provincias'

export const EXPORTACIONES_PROVINCIAS_SOURCE_LABEL = 'ArgentinaDatos'
export const EXPORTACIONES_PROVINCIAS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (Origen provincial de las exportaciones).'
export const EXPORTACIONES_PROVINCIAS_DEFAULT_PROVINCIA = '06'
export const EXPORTACIONES_PROVINCIAS_METRICS = [
  'total',
  'primarios',
  'moa',
  'moi',
  'combustibles',
] as const
export type ExportacionesProvinciasMetric =
  (typeof EXPORTACIONES_PROVINCIAS_METRICS)[number]

export const EXPORTACIONES_PROVINCIAS_METRIC_LABEL: Record<
  ExportacionesProvinciasMetric,
  string
> = {
  total: 'Total',
  primarios: 'Primarios',
  moa: 'MOA',
  moi: 'MOI',
  combustibles: 'Combustibles',
}

export const EXPORTACIONES_PROVINCIAS_RUBROS = [
  'primarios',
  'moa',
  'moi',
  'combustibles',
] as const
export type ExportacionesProvinciasRubro =
  (typeof EXPORTACIONES_PROVINCIAS_RUBROS)[number]

export const EXPORTACIONES_PROVINCIAS_RUBRO_LABEL: Record<
  ExportacionesProvinciasRubro,
  string
> = {
  primarios: 'Primarios',
  moa: 'MOA',
  moi: 'MOI',
  combustibles: 'Combustibles',
}

export const EXPORTACIONES_PROVINCIAS_RUBRO_COLOR: Record<
  ExportacionesProvinciasRubro,
  string
> = {
  primarios: '#2563eb',
  moa: '#0f766e',
  moi: '#d97706',
  combustibles: '#7c3aed',
}

/** Destination columns that overlap listed countries; never rank or sum them with members. */
export const EXPORTACIONES_PROVINCIAS_AGGREGATE_DESTINOS = [
  'mercosur',
  'asean',
  'usmca',
] as const

export function finiteUsd(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null
}

export function usdOrZero(value: number | null | undefined): number {
  return finiteUsd(value) ?? 0
}

export function formatSharePct(share: number | null): string {
  if (share == null || !Number.isFinite(share)) return '—'
  return `${formatNumber(share * 100, { maximumFractionDigits: 1 })} %`
}

export function pctChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null
  }
  return (current - previous) / Math.abs(previous)
}

/** Signed percent with one decimal, matching other economía KPIs: "+9,3 %". */
export function formatSignedPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const pct = value * 100
  const sign = pct > 0 ? '+' : ''
  return `${sign}${formatNumber(pct, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function formatChangeVsPrevious(
  change: number | null,
  previousLabel: string,
): string | undefined {
  if (change == null) return undefined
  return `${formatSignedPct(change)} vs ${previousLabel}`
}

export function anioFecha(anio: number): string {
  return `${anio}-01-01`
}

export function uniqueAnualYears(
  rows: readonly ComercioExteriorProvinciaAnual[],
): number[] {
  return [...new Set(rows.map((row) => row.anio))].sort((a, b) => a - b)
}

export function latestAnualYear(
  rows: readonly ComercioExteriorProvinciaAnual[],
  catalogo?: ComercioExteriorProvinciasCatalogo,
): number | null {
  if (catalogo?.ultimo.anio != null) return catalogo.ultimo.anio
  return uniqueAnualYears(rows).at(-1) ?? null
}

export function resolveAnualYear(
  requested: number | undefined,
  rows: readonly ComercioExteriorProvinciaAnual[],
  catalogo?: ComercioExteriorProvinciasCatalogo,
): number | null {
  const years = uniqueAnualYears(rows)
  if (requested != null && years.includes(requested)) return requested
  return latestAnualYear(rows, catalogo)
}

export function yearIsProvisional(
  rows: readonly ComercioExteriorProvinciaAnual[],
  anio: number,
): boolean {
  return rows.some((row) => row.anio === anio && row.provisorio === true)
}

export function formatYearLabel(anio: number, provisorio: boolean): string {
  return provisorio ? `${anio} (provisorio)` : String(anio)
}

export function formatSemesterLabel(periodo: string, provisorio: boolean): string {
  const label = /^\d{4}-S[12]$/.test(periodo)
    ? formatPeriodLong(periodo, 'semester')
    : periodo
  return provisorio ? `${label} (provisorio)` : label
}

export function metricValue(
  row: ComercioExteriorProvinciaAnual,
  metric: ExportacionesProvinciasMetric,
): number | null {
  return finiteUsd(row[metric])
}

export function provinciaDisplayName(
  id: string,
  catalogo?: ComercioExteriorProvinciasCatalogo,
  fallback?: string,
): string {
  const named = catalogo?.provincias.find((provincia) => provincia.id === id)
  return named?.nombre ?? fallback ?? id
}

/** Chart labels use the catalog name so "Buenos Aires" is not shortened to "BA". */
export function provinciaChartLabel(
  id: string,
  catalogo?: ComercioExteriorProvinciasCatalogo,
  fallback?: string,
): string {
  if (id === '02') return 'CABA'
  if (id === '94') return 'Tierra del Fuego'
  return provinciaDisplayName(id, catalogo, fallback)
}

export function anualRow(
  rows: readonly ComercioExteriorProvinciaAnual[],
  anio: number,
  pred: (row: ComercioExteriorProvinciaAnual) => boolean,
): ComercioExteriorProvinciaAnual | undefined {
  return rows.find((row) => row.anio === anio && pred(row))
}

export function nationalAnual(
  rows: readonly ComercioExteriorProvinciaAnual[],
  anio: number,
): ComercioExteriorProvinciaAnual | undefined {
  return anualRow(rows, anio, (row) => row.tipo === 'total')
}

export function provinceAnualRows(
  rows: readonly ComercioExteriorProvinciaAnual[],
  anio?: number,
): ComercioExteriorProvinciaAnual[] {
  return rows.filter(
    (row) =>
      row.tipo === 'provincia' &&
      row.provinciaId != null &&
      (anio == null || row.anio === anio),
  )
}

export function residualAnualRows(
  rows: readonly ComercioExteriorProvinciaAnual[],
  anio: number,
): ComercioExteriorProvinciaAnual[] {
  return rows.filter(
    (row) =>
      row.anio === anio && (row.tipo === 'indeterminado' || row.tipo === 'extranjero'),
  )
}

export function mapValuesByProvincia(args: {
  rows: readonly ComercioExteriorProvinciaAnual[]
  anio: number
  metric: ExportacionesProvinciasMetric
}): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  for (const row of provinceAnualRows(args.rows, args.anio)) {
    if (!row.provinciaId) continue
    values[row.provinciaId] = metricValue(row, args.metric)
  }
  return values
}

export interface ProvinciaRankingRow {
  id: string
  nombre: string
  value: number
}

export function rankingProvincias(args: {
  rows: readonly ComercioExteriorProvinciaAnual[]
  catalogo?: ComercioExteriorProvinciasCatalogo
  anio: number
  metric: ExportacionesProvinciasMetric
}): ProvinciaRankingRow[] {
  const ranked: ProvinciaRankingRow[] = []
  for (const row of provinceAnualRows(args.rows, args.anio)) {
    if (!row.provinciaId) continue
    const value = metricValue(row, args.metric)
    if (value == null) continue
    ranked.push({
      id: row.provinciaId,
      nombre: provinciaDisplayName(row.provinciaId, args.catalogo, row.provincia),
      value,
    })
  }
  ranked.sort((a, b) => b.value - a.value || a.nombre.localeCompare(b.nombre, 'es'))
  return ranked
}

export interface ProvinciaRubroRow {
  id: string
  label: string
  fullLabel: string
  primarios: number
  moa: number
  moi: number
  combustibles: number
  total: number
}

export function rubroComposition(args: {
  rows: readonly ComercioExteriorProvinciaAnual[]
  catalogo?: ComercioExteriorProvinciasCatalogo
  anio: number
}): ProvinciaRubroRow[] {
  const items: ProvinciaRubroRow[] = []
  for (const row of provinceAnualRows(args.rows, args.anio)) {
    if (!row.provinciaId) continue
    const primarios = usdOrZero(row.primarios)
    const moa = usdOrZero(row.moa)
    const moi = usdOrZero(row.moi)
    const combustibles = usdOrZero(row.combustibles)
    items.push({
      id: row.provinciaId,
      label: provinciaChartLabel(row.provinciaId, args.catalogo, row.provincia),
      fullLabel: provinciaDisplayName(row.provinciaId, args.catalogo, row.provincia),
      primarios,
      moa,
      moi,
      combustibles,
      total: usdOrZero(row.total) || primarios + moa + moi + combustibles,
    })
  }
  items.sort((a, b) => b.total - a.total || a.fullLabel.localeCompare(b.fullLabel, 'es'))
  return items
}

export function provinceAnnualSeries(
  rows: readonly ComercioExteriorProvinciaAnual[],
  provinciaId: string,
): ComercioExteriorProvinciaAnual[] {
  return rows
    .filter((row) => row.tipo === 'provincia' && row.provinciaId === provinciaId)
    .slice()
    .sort((a, b) => a.anio - b.anio)
}

export function nationalAnnualSeries(
  rows: readonly ComercioExteriorProvinciaAnual[],
): Array<{ anio: number; total: number; provisorio: boolean }> {
  return rows
    .filter((row) => row.tipo === 'total' && finiteUsd(row.total) != null)
    .map((row) => ({
      anio: row.anio,
      total: row.total!,
      provisorio: row.provisorio === true,
    }))
    .sort((a, b) => a.anio - b.anio)
}

export function latestProductosYear(
  data: ComercioExteriorProvinciaProductos | null | undefined,
): number | null {
  if (!data?.productos.length) return null
  return Math.max(...data.productos.map((row) => row.anio))
}

export function topProductos(
  data: ComercioExteriorProvinciaProductos | null | undefined,
  anio: number | null,
  top = 10,
): Array<{ id: string; nombre: string; value: number }> {
  if (!data || anio == null) return []
  return data.productos
    .filter((row) => row.anio === anio && finiteUsd(row.valor) != null && row.valor! > 0)
    .map((row) => ({
      id: row.productoId,
      nombre: row.producto,
      value: row.valor!,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, top)
}

export function productosHaveSecrecy(
  rows: readonly ComercioExteriorProvinciaProductoPunto[],
  anio: number | null,
): boolean {
  if (anio == null) return false
  return rows.some((row) => row.anio === anio && row.valor == null)
}

export function latestDestinoPeriodo(
  rows: readonly ComercioExteriorProvinciaDestino[],
  catalogo?: ComercioExteriorProvinciasCatalogo,
): string | null {
  if (catalogo?.ultimo.destinos) return catalogo.ultimo.destinos
  const periodos = [...new Set(rows.map((row) => row.periodo))].sort()
  return periodos.at(-1) ?? null
}

export function isAggregateDestino(destinoId: string): boolean {
  return (EXPORTACIONES_PROVINCIAS_AGGREGATE_DESTINOS as readonly string[]).includes(
    destinoId,
  )
}

export function topDestinos(args: {
  rows: readonly ComercioExteriorProvinciaDestino[]
  provinciaId: string
  periodo: string | null
  top?: number
}): Array<{ id: string; nombre: string; value: number }> {
  if (!args.periodo) return []
  return args.rows
    .filter(
      (row) =>
        row.tipo === 'provincia' &&
        row.provinciaId === args.provinciaId &&
        row.periodo === args.periodo &&
        !isAggregateDestino(row.destinoId) &&
        finiteUsd(row.valor) != null &&
        row.valor! > 0,
    )
    .map((row) => ({
      id: row.destinoId,
      nombre: row.destino,
      value: row.valor!,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, args.top ?? 10)
}

export function destinosHaveSecrecy(args: {
  rows: readonly ComercioExteriorProvinciaDestino[]
  provinciaId: string
  periodo: string | null
}): boolean {
  if (!args.periodo) return false
  return args.rows.some(
    (row) =>
      row.tipo === 'provincia' &&
      row.provinciaId === args.provinciaId &&
      row.periodo === args.periodo &&
      !isAggregateDestino(row.destinoId) &&
      row.valor == null,
  )
}

export function nationalSemester(
  rows: readonly ComercioExteriorProvinciaSemestral[],
  periodo: string,
): ComercioExteriorProvinciaSemestral | undefined {
  return rows.find((row) => row.tipo === 'total' && row.periodo === periodo)
}

export function latestSemesterPeriodo(
  rows: readonly ComercioExteriorProvinciaSemestral[],
  catalogo?: ComercioExteriorProvinciasCatalogo,
): string | null {
  if (catalogo?.ultimo.semestre) return catalogo.ultimo.semestre
  const periodos = [...new Set(rows.map((row) => row.periodo))].sort()
  return periodos.at(-1) ?? null
}

export function previousSemesterPeriodo(periodo: string): string | null {
  const match = /^(\d{4})-S([12])$/.exec(periodo)
  if (!match) return null
  return `${Number(match[1]) - 1}-S${match[2]}`
}

export function shareOf(value: number | null, total: number | null): number | null {
  if (value == null || total == null || total === 0) return null
  return value / total
}
