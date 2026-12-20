import { formatNumber } from '@/lib/format'
import type { IpcSeriePunto } from '@/types/ipc'
import type {
  CanastaCrianzaPunto,
  CanastaHogarPunto,
  CanastaPunto,
  CanastaSexo,
  CanastaUnidadConsumidora,
  CanastasMeta,
} from '@/types/canastas'
import { CANASTA_CRIANZA_TRAMOS } from '@/types/canastas'

export const CANASTAS_SOURCE_LABEL = 'ArgentinaDatos'
export const CANASTAS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (Valorización mensual de la canasta básica alimentaria y total; canasta de crianza).'
export const CANASTAS_HOGAR_TIPO_2_ID = 'hogar-2'
export const CANASTAS_DEFAULT_MIEMBROS = 'v35,m31,v6,m8'
export const CANASTAS_MIEMBROS_RE =
  /^([vm](?:0|[1-9]\d?|10\d|110))(?:,[vm](?:0|[1-9]\d?|10\d|110))*$/
export const CANASTAS_MAX_MIEMBROS = 16
export const CANASTAS_MAX_EDAD = 110
export const CANASTAS_METODOLOGIA_URL =
  'https://www.indec.gob.ar/ftp/cuadros/sociedad/EPH_metodologia_22_pobreza.pdf'
export const CANASTAS_SERIE_XLS_URL =
  'https://www.indec.gob.ar/ftp/cuadros/sociedad/serie_cba_cbt.xls'

export const CANASTA_CRIANZA_TRAMO_LABEL: Record<
  (typeof CANASTA_CRIANZA_TRAMOS)[number],
  string
> = {
  'menor-1': 'Menor de 1 año',
  '1-3': '1 a 3 años',
  '4-5': '4 a 5 años',
  '6-12': '6 a 12 años',
}

export interface HouseholdMember {
  sexo: CanastaSexo
  edad: number
}

export type CanastaChartMetric = 'nominal' | 'mensual' | 'interanual'

export function fechaToPeriodo(fecha: string): string {
  return fecha.slice(0, 7)
}

export function sortByFecha<T extends { fecha: string }>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => a.fecha.localeCompare(b.fecha))
}

export function pctChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null
  }
  return ((current - previous) / Math.abs(previous)) * 100
}

export function lastCanasta(rows: readonly CanastaPunto[]): CanastaPunto | null {
  if (!rows.length) return null
  return sortByFecha(rows).at(-1) ?? null
}

export function canastaAtOffset(
  rows: readonly CanastaPunto[],
  fecha: string,
  monthsBack: number,
): CanastaPunto | null {
  const sorted = sortByFecha(rows)
  const index = sorted.findIndex((row) => row.fecha === fecha)
  if (index < 0) return null
  return sorted[index - monthsBack] ?? null
}

export function canastaChange(
  rows: readonly CanastaPunto[],
  field: 'cba' | 'cbt',
  monthsBack: number,
): number | null {
  const last = lastCanasta(rows)
  if (!last) return null
  const previous = canastaAtOffset(rows, last.fecha, monthsBack)
  if (!previous) return null
  return pctChange(last[field], previous[field])
}

export function latestHogar(
  rows: readonly CanastaHogarPunto[],
  hogarId: string,
): CanastaHogarPunto | null {
  const filtered = sortByFecha(rows.filter((row) => row.hogar === hogarId))
  return filtered.at(-1) ?? null
}

export function hogarChange(
  rows: readonly CanastaHogarPunto[],
  hogarId: string,
  field: 'cba' | 'cbt',
  monthsBack: number,
): number | null {
  const series = sortByFecha(rows.filter((row) => row.hogar === hogarId))
  const last = series.at(-1)
  if (!last) return null
  const previous = series[series.length - 1 - monthsBack]
  if (!previous) return null
  return pctChange(last[field], previous[field])
}

export function encodeMembers(members: readonly HouseholdMember[]): string {
  return members
    .map((member) => `${member.sexo === 'varon' ? 'v' : 'm'}${member.edad}`)
    .join(',')
}

export function decodeMembers(raw: string | undefined): HouseholdMember[] | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!CANASTAS_MIEMBROS_RE.test(trimmed)) return null
  return trimmed.split(',').map((token) => ({
    sexo: token.startsWith('v') ? 'varon' : 'mujer',
    edad: Number(token.slice(1)),
  }))
}

export function defaultHouseholdMembers(meta: CanastasMeta | undefined): HouseholdMember[] {
  const hogar = meta?.hogares.find((row) => row.id === CANASTAS_HOGAR_TIPO_2_ID)
  if (hogar?.composicion.length) {
    return hogar.composicion.map((row) => ({ sexo: row.sexo, edad: row.edad }))
  }
  return decodeMembers(CANASTAS_DEFAULT_MIEMBROS) ?? []
}

export function hogarTipo2Label(meta: CanastasMeta | undefined): string {
  const hogar = meta?.hogares.find((row) => row.id === CANASTAS_HOGAR_TIPO_2_ID)
  if (!hogar?.composicion.length) return '2 adultos + 2 hijos (6 y 8 años)'
  const children = hogar.composicion.filter((row) => row.edad < 18)
  if (hogar.integrantes === 4 && children.length === 2) {
    const ages = children.map((row) => row.edad).sort((a, b) => a - b)
    return `2 adultos + 2 hijos (${ages[0]} y ${ages[1]} años)`
  }
  return hogar.descripcion
}

export function ageBandId(edad: number): string {
  if (edad < 1) return 'menor-1'
  if (edad <= 17) return String(edad)
  if (edad <= 29) return '18-29'
  if (edad <= 45) return '30-45'
  if (edad <= 60) return '46-60'
  if (edad <= 75) return '61-75'
  return 'mas-75'
}

export function unidadesForMember(
  table: readonly CanastaUnidadConsumidora[],
  member: HouseholdMember,
): number | null {
  const band = ageBandId(member.edad)
  const row = table.find((item) => item.edad === band)
  if (!row) return null
  const value = member.sexo === 'mujer' ? row.mujer : row.varon
  return Number.isFinite(value) ? value : null
}

export function householdAdultEquivalents(
  table: readonly CanastaUnidadConsumidora[],
  members: readonly HouseholdMember[],
): { total: number; parts: Array<number | null> } {
  const parts = members.map((member) => unidadesForMember(table, member))
  const total = parts.reduce<number>((sum, value) => sum + (value ?? 0), 0)
  return { total, parts }
}

export function adultSeries(
  rows: readonly CanastaPunto[],
  field: 'cba' | 'cbt',
  metric: CanastaChartMetric,
): Array<{ fecha: string; value: number }> {
  const sorted = sortByFecha(rows)
  const points: Array<{ fecha: string; value: number }> = []
  for (let i = 0; i < sorted.length; i += 1) {
    const row = sorted[i]!
    if (metric === 'nominal') {
      points.push({ fecha: row.fecha, value: row[field] })
      continue
    }
    const lag = metric === 'mensual' ? 1 : 12
    const previous = sorted[i - lag]
    if (!previous) continue
    const change = pctChange(row[field], previous[field])
    if (change == null) continue
    points.push({ fecha: row.fecha, value: change })
  }
  return points
}

export function yoySeries(
  rows: readonly CanastaPunto[],
  field: 'cba' | 'cbt',
): Array<{ fecha: string; value: number }> {
  return adultSeries(rows, field, 'interanual')
}

export function ipcGbaNivelGeneralVia(
  series: readonly IpcSeriePunto[],
): Array<{ fecha: string; value: number }> {
  return series
    .filter(
      (row) =>
        row.regionId === 'gba' &&
        row.aperturaId === 'ipc-0' &&
        row.via != null &&
        Number.isFinite(row.via),
    )
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .map((row) => ({ fecha: `${row.periodo}-01`, value: row.via! }))
}

export function latestCrianzaByTramo(
  rows: readonly CanastaCrianzaPunto[],
): CanastaCrianzaPunto[] {
  if (!rows.length) return []
  const lastFecha = sortByFecha(rows).at(-1)?.fecha
  if (!lastFecha) return []
  const latest = rows.filter((row) => row.fecha === lastFecha)
  return CANASTA_CRIANZA_TRAMOS.map((tramo) => latest.find((row) => row.tramo === tramo)).filter(
    (row): row is CanastaCrianzaPunto => row != null,
  )
}

export function crianzaTotalSeries(
  rows: readonly CanastaCrianzaPunto[],
  tramo: string,
): Array<{ fecha: string; value: number }> {
  return sortByFecha(rows.filter((row) => row.tramo === tramo)).map((row) => ({
    fecha: row.fecha,
    value: row.total,
  }))
}

export type IncomeStatus = 'indigencia' | 'pobreza' | 'sobre'

export function classifyHouseholdIncome(
  ingreso: number,
  cba: number,
  cbt: number,
): { status: IncomeStatus; gap: number } {
  if (ingreso < cba) return { status: 'indigencia', gap: cba - ingreso }
  if (ingreso < cbt) return { status: 'pobreza', gap: cbt - ingreso }
  return { status: 'sobre', gap: ingreso - cbt }
}

export function formatSignedPct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatNumber(value)} %`
}

/** Integer pesos for the household income field, e.g. `$ 900.000`. */
export function formatIngresoInput(value: number): string {
  if (!Number.isFinite(value)) return ''
  return `$ ${formatNumber(value, { maximumFractionDigits: 0 })}`
}

/** Accepts `900000`, `900.000` or `$ 900.000`. Empty input clears the value. */
export function parseIngresoInput(raw: string): number | undefined {
  const digits = raw.replace(/[^\d]/g, '')
  if (!digits) return undefined
  const value = Number(digits)
  if (!Number.isFinite(value)) return undefined
  return value
}
