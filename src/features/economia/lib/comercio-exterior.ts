import { formatNumber, formatPercent } from '@/lib/format'
import type {
  ComercioExteriorAnualPais,
  ComercioExteriorCatalogo,
  ComercioExteriorMensualPais,
  ComercioExteriorPais,
  ComercioExteriorPaisRubros,
  ComercioExteriorRubroAnual,
} from '@/types/comercio-exterior'

export const COMERCIO_EXTERIOR_SOURCE_LABEL = 'ArgentinaDatos'
export const COMERCIO_EXTERIOR_DEFAULT_PAIS = 'BR'
export const COMERCIO_EXTERIOR_MAP_METRICS = [
  'exportaciones',
  'importaciones',
  'saldo',
] as const
export type ComercioExteriorMapMetric = (typeof COMERCIO_EXTERIOR_MAP_METRICS)[number]

export const COMERCIO_EXTERIOR_MAP_METRIC_LABEL: Record<
  ComercioExteriorMapMetric,
  string
> = {
  exportaciones: 'Exportaciones',
  importaciones: 'Importaciones',
  saldo: 'Saldo',
}

const MONTH_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const

export function finiteUsd(value: number | null | undefined): number {
  return value != null && Number.isFinite(value) ? value : 0
}

export function uniqueYears(rows: readonly ComercioExteriorAnualPais[]): number[] {
  return [...new Set(rows.map((row) => row.anio))].sort((a, b) => a - b)
}

export function yearMeta(
  rows: readonly ComercioExteriorAnualPais[],
  anio: number,
): { parcial: boolean; mesHasta: number | null } {
  const sample = rows.find((row) => row.anio === anio)
  return {
    parcial: sample?.parcial === true,
    mesHasta: sample?.mesHasta ?? null,
  }
}

/** Latest year that is not marked partial. Falls back to the last year. */
export function latestFullYear(rows: readonly ComercioExteriorAnualPais[]): number | null {
  const years = uniqueYears(rows)
  for (let i = years.length - 1; i >= 0; i--) {
    const year = years[i]!
    if (!yearMeta(rows, year).parcial) return year
  }
  return years.at(-1) ?? null
}

export function resolveYear(
  requested: number | undefined,
  rows: readonly ComercioExteriorAnualPais[],
): number | null {
  const years = uniqueYears(rows)
  if (requested != null && years.includes(requested)) return requested
  return latestFullYear(rows)
}

export function formatYearLabel(
  anio: number,
  meta: { parcial: boolean; mesHasta: number | null },
): string {
  if (!meta.parcial || meta.mesHasta == null) return String(anio)
  const month = MONTH_SHORT[meta.mesHasta - 1]
  if (!month) return `${anio} (parcial)`
  return `ene–${month} ${anio}`
}

export function paisById(
  catalogo: ComercioExteriorCatalogo | undefined,
): Map<string, ComercioExteriorPais> {
  return new Map((catalogo?.paises ?? []).map((pais) => [pais.id, pais]))
}

export function paisIdByIso3(
  catalogo: ComercioExteriorCatalogo | undefined,
): Map<string, string> {
  const map = new Map<string, string>()
  for (const pais of catalogo?.paises ?? []) {
    if (pais.iso3) map.set(pais.iso3, pais.id)
  }
  return map
}

export function isMappedCountry(pais: ComercioExteriorPais | undefined): boolean {
  return Boolean(pais?.iso3)
}

export interface ComercioTotales {
  exportaciones: number
  importaciones: number
  saldo: number
}

export function emptyTotales(): ComercioTotales {
  return { exportaciones: 0, importaciones: 0, saldo: 0 }
}

export function addTotales(target: ComercioTotales, row: {
  exportaciones?: number | null
  importaciones?: number | null
}): void {
  target.exportaciones += finiteUsd(row.exportaciones)
  target.importaciones += finiteUsd(row.importaciones)
  target.saldo = target.exportaciones - target.importaciones
}

export function totalesAnio(
  rows: readonly ComercioExteriorAnualPais[],
  anio: number,
  paisId?: string,
): ComercioTotales {
  const totals = emptyTotales()
  for (const row of rows) {
    if (row.anio !== anio) continue
    if (paisId && row.paisId !== paisId) continue
    addTotales(totals, row)
  }
  return totals
}

export function totalesMensualHasta(
  rows: readonly ComercioExteriorMensualPais[],
  anio: number,
  mesHasta: number,
  paisId?: string,
): ComercioTotales | null {
  const totals = emptyTotales()
  let matched = 0
  for (const row of rows) {
    const year = Number(row.periodo.slice(0, 4))
    const month = Number(row.periodo.slice(5, 7))
    if (year !== anio || month < 1 || month > mesHasta) continue
    if (paisId && row.paisId !== paisId) continue
    addTotales(totals, row)
    matched += 1
  }
  return matched > 0 ? totals : null
}

export function monthlyCoverage(
  rows: readonly ComercioExteriorMensualPais[],
): { min: string | null; max: string | null } {
  if (!rows.length) return { min: null, max: null }
  let min = rows[0]!.periodo
  let max = rows[0]!.periodo
  for (const row of rows) {
    if (row.periodo < min) min = row.periodo
    if (row.periodo > max) max = row.periodo
  }
  return { min, max }
}

export function canCompareYtd(
  mensual: readonly ComercioExteriorMensualPais[],
  anio: number,
  mesHasta: number,
): boolean {
  const { min, max } = monthlyCoverage(mensual)
  if (!min || !max) return false
  const end = `${anio}-${String(mesHasta).padStart(2, '0')}`
  const prevStart = `${anio - 1}-01`
  return min <= prevStart && max >= end
}

export function pctChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null
  }
  return (current - previous) / Math.abs(previous)
}

export function formatChangeVsPrevious(change: number | null, previousLabel: string): string | undefined {
  if (change == null) return undefined
  return `${formatPercent(change)} vs ${previousLabel}`
}

export interface RankingPais {
  id: string
  nombre: string
  iso3: string
  value: number
}

export function rankingPaises(args: {
  rows: readonly ComercioExteriorAnualPais[]
  catalogo: ComercioExteriorCatalogo | undefined
  anio: number
  field: 'exportaciones' | 'importaciones'
  top?: number
}): RankingPais[] {
  const byId = paisById(args.catalogo)
  const ranked: RankingPais[] = []
  for (const row of args.rows) {
    if (row.anio !== args.anio) continue
    const pais = byId.get(row.paisId)
    if (!isMappedCountry(pais) || !pais?.iso3) continue
    const value = finiteUsd(row[args.field])
    if (value <= 0) continue
    ranked.push({
      id: pais.id,
      nombre: pais.nombre,
      iso3: pais.iso3,
      value,
    })
  }
  ranked.sort((a, b) => b.value - a.value)
  return args.top != null ? ranked.slice(0, args.top) : ranked
}

export function residualShare(args: {
  rows: readonly ComercioExteriorAnualPais[]
  catalogo: ComercioExteriorCatalogo | undefined
  anio: number
  field: 'exportaciones' | 'importaciones'
}): { residual: number; total: number; share: number | null } {
  const byId = paisById(args.catalogo)
  let residual = 0
  let total = 0
  for (const row of args.rows) {
    if (row.anio !== args.anio) continue
    const value = finiteUsd(row[args.field])
    total += value
    if (!isMappedCountry(byId.get(row.paisId))) residual += value
  }
  return {
    residual,
    total,
    share: total > 0 ? residual / total : null,
  }
}

export function formatSharePct(share: number | null): string {
  if (share == null || !Number.isFinite(share)) return '—'
  return `${formatNumber(share * 100, { maximumFractionDigits: 1 })} %`
}

export function mapValuesByIso3(args: {
  rows: readonly ComercioExteriorAnualPais[]
  catalogo: ComercioExteriorCatalogo | undefined
  anio: number
  metric: ComercioExteriorMapMetric
}): Record<string, number | null> {
  const byId = paisById(args.catalogo)
  const values: Record<string, number | null> = {}
  for (const row of args.rows) {
    if (row.anio !== args.anio) continue
    const iso3 = byId.get(row.paisId)?.iso3
    if (!iso3) continue
    const raw =
      args.metric === 'saldo'
        ? row.saldo != null && Number.isFinite(row.saldo)
          ? row.saldo
          : finiteUsd(row.exportaciones) - finiteUsd(row.importaciones)
        : row[args.metric]
    values[iso3] = raw != null && Number.isFinite(raw) ? raw : null
  }
  return values
}

export function annualNationalSeries(
  rows: readonly ComercioExteriorAnualPais[],
): Array<ComercioTotales & { anio: number; parcial: boolean; mesHasta: number | null }> {
  const byYear = new Map<
    number,
    ComercioTotales & { parcial: boolean; mesHasta: number | null }
  >()
  for (const row of rows) {
    const current = byYear.get(row.anio) ?? {
      ...emptyTotales(),
      parcial: row.parcial === true,
      mesHasta: row.mesHasta ?? null,
    }
    addTotales(current, row)
    if (row.parcial) current.parcial = true
    if (row.mesHasta != null) current.mesHasta = row.mesHasta
    byYear.set(row.anio, current)
  }
  return [...byYear.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([anio, totals]) => ({ anio, ...totals }))
}

export function monthlySeriesForPais(
  rows: readonly ComercioExteriorMensualPais[],
  paisId: string,
): Array<{ periodo: string; exportaciones: number; importaciones: number }> {
  return rows
    .filter((row) => row.paisId === paisId)
    .map((row) => ({
      periodo: row.periodo,
      exportaciones: finiteUsd(row.exportaciones),
      importaciones: finiteUsd(row.importaciones),
    }))
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
}

export function stackedRubroSeries(args: {
  rows: readonly ComercioExteriorRubroAnual[]
  catalogo: ComercioExteriorCatalogo | undefined
  tipo: 'exportacion' | 'importacion'
}): Array<{ id: string; name: string; points: Array<{ anio: number; value: number }> }> {
  const labels = new Map(
    (args.tipo === 'exportacion'
      ? (args.catalogo?.rubros ?? [])
      : (args.catalogo?.usos ?? [])
    ).map((item) => [item.id, item.nombre]),
  )
  const byId = new Map<string, Array<{ anio: number; value: number }>>()
  for (const row of args.rows) {
    if (row.tipo !== args.tipo) continue
    const id = args.tipo === 'exportacion' ? row.rubroId : row.usoId
    if (!id) continue
    const points = byId.get(id) ?? []
    points.push({ anio: row.anio, value: finiteUsd(row.valor) })
    byId.set(id, points)
  }
  return [...byId.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], 'es'))
    .map(([id, points]) => ({
      id,
      name:
        args.tipo === 'exportacion'
          ? rubroShortLabel(id, labels.get(id) ?? id)
          : usoShortLabel(id, labels.get(id) ?? id),
      points: points.sort((a, b) => a.anio - b.anio),
    }))
}

export function paisBreakdownForYear(
  detail: ComercioExteriorPaisRubros | null | undefined,
  anio: number,
  catalogo: ComercioExteriorCatalogo | undefined,
): {
  exportaciones: Array<{ id: string; label: string; fullLabel: string; value: number }>
  importaciones: Array<{ id: string; label: string; fullLabel: string; value: number }>
} {
  const rubros = new Map((catalogo?.rubros ?? []).map((item) => [item.id, item.nombre]))
  const usos = new Map((catalogo?.usos ?? []).map((item) => [item.id, item.nombre]))
  const exportaciones = (detail?.exportaciones ?? [])
    .filter((row) => row.anio === anio)
    .map((row) => {
      const raw = rubros.get(row.rubroId) ?? row.rubroId
      return {
        id: row.rubroId,
        label: rubroShortLabel(row.rubroId, raw),
        fullLabel: rubroFullLabel(row.rubroId, raw),
        value: finiteUsd(row.valor),
      }
    })
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value)
  const importaciones = (detail?.importaciones ?? [])
    .filter((row) => row.anio === anio)
    .map((row) => {
      const raw = usos.get(row.usoId) ?? row.usoId
      return {
        id: row.usoId,
        label: usoShortLabel(row.usoId, raw),
        fullLabel: usoFullLabel(row.usoId, raw),
        value: finiteUsd(row.valor),
      }
    })
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value)
  return { exportaciones, importaciones }
}

const COUNTRY_DISPLAY_NAME: Record<string, string> = {
  AE: 'EAU',
  AN: 'Antillas Holandesas',
  BA: 'Bosnia',
  BN: 'Brunéi',
  BQ: 'Bonaire',
  CD: 'RD Congo',
  CF: 'Rep. Centroafricana',
  CI: 'Costa de Marfil',
  DE: 'Alemania',
  DO: 'Rep. Dominicana',
  FM: 'Micronesia',
  HK: 'Hong Kong',
  KH: 'Camboya',
  KN: 'San Cristóbal y Nieves',
  KP: 'Corea del Norte',
  KR: 'Corea del Sur',
  LY: 'Libia',
  MD: 'Moldavia',
  MK: 'Macedonia del Norte',
  MO: 'Macao',
  MP: 'Marianas del Norte',
  PR: 'Puerto Rico',
  RU: 'Rusia',
  ST: 'Santo Tomé',
  SX: 'San Martín',
  SZ: 'Esuatini',
  TZ: 'Tanzania',
  VA: 'Vaticano',
  VC: 'San Vicente',
  VN: 'Vietnam',
  YE: 'Yemen',
}

const RUBRO_SHORT_LABEL: Record<string, string> = {
  '1': 'Productos primarios',
  '2': 'MOA',
  '3': 'MOI',
  '4': 'Combustibles y energía',
  '9': 'Confidencial',
  X: 'Desconocido',
  Z: 'Sin asignar',
}

const USO_SHORT_LABEL: Record<string, string> = {
  '1': 'Bienes de capital',
  '2': 'Bienes intermedios',
  '3': 'Combustibles y lubricantes',
  '4': 'Piezas y accesorios',
  '5': 'Bienes de consumo',
  '6': 'Vehículos automotores',
  '9': 'Resto',
  X: 'Desconocido',
}

export function countryDisplayName(paisId: string, nombre: string): string {
  return COUNTRY_DISPLAY_NAME[paisId] ?? nombre
}

export function rubroShortLabel(id: string, fallback: string): string {
  return RUBRO_SHORT_LABEL[id] ?? sentenceCase(fallback)
}

export function usoShortLabel(id: string, fallback: string): string {
  return USO_SHORT_LABEL[id] ?? sentenceCase(fallback)
}

export function rubroFullLabel(id: string, fallback: string): string {
  if (id === '2') return 'Manufacturas de origen agropecuario (MOA)'
  if (id === '3') return 'Manufacturas de origen industrial (MOI)'
  return sentenceCase(fallback)
}

export function usoFullLabel(_id: string, fallback: string): string {
  return sentenceCase(fallback)
}

function sentenceCase(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return trimmed
  const lower = trimmed.toLocaleLowerCase('es-AR')
  return lower.charAt(0).toLocaleUpperCase('es-AR') + lower.slice(1)
}

export function anioFecha(anio: number): string {
  return `${anio}-01-01`
}

export function periodoFecha(periodo: string): string {
  return `${periodo}-01`
}
