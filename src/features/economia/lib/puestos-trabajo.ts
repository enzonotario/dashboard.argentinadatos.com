import type { GapBarItem } from '@/components/charts/GapBarChart'
import type { TimeSeriesSeries } from '@/components/charts/TimeSeriesChart'
import {
  byPeriod,
  changeTone,
  formatPctChange,
  formatPpChange,
  formatQuarter,
  formatRate,
  formatThousands,
  isNumber,
  pctChange,
  ppChange,
  quarterPoints,
  yearAgo,
  YOY_LABEL,
} from '@/features/shared/quarterly-labor'
import type {
  GeneracionIngresoIngresosRow,
  GeneracionIngresoMeta,
  GeneracionIngresoPuestosRow,
  GeneracionIngresoSector,
} from '@/types/generacion-ingreso'

export const TOTAL_SECTOR = 'total'
export const NOT_APPLICABLE = 'no aplica'

/** Aggregates, subsectors and the residual row would double count jobs. */
const EXCLUDED_SECTORS = new Set([
  'total',
  'sector-publico',
  'excluido-sector-publico',
  'M-publica',
  'M-privada',
  'N-publica',
  'N-privada',
  'sin-distribuir',
])

export const JOB_TYPES = [
  { id: 'asalariadosRegistrados', label: 'Asalariados registrados' },
  { id: 'asalariadosNoRegistrados', label: 'Asalariados no registrados' },
  { id: 'noAsalariados', label: 'No asalariados' },
] as const

export type RankingMetric = 'puestos' | 'variacion' | 'noRegistrados' | 'salarios'

export const RANKING_METRICS: { id: RankingMetric; label: string }[] = [
  { id: 'puestos', label: 'Puestos' },
  { id: 'variacion', label: 'Variación interanual' },
  { id: 'noRegistrados', label: '% no registrados' },
  { id: 'salarios', label: 'Participación salarial' },
]

export function rankingSectors(
  meta: GeneracionIngresoMeta | undefined,
): GeneracionIngresoSector[] {
  return (meta?.sectores ?? []).filter(
    (sector) =>
      !EXCLUDED_SECTORS.has(sector.id) &&
      !sector.padre &&
      (sector.tipo == null || sector.tipo === 'sector'),
  )
}

export function sectorShortName(sector: GeneracionIngresoSector): string {
  return sector.nombreCorto || sector.nombre
}

export function statusMarker(meta: GeneracionIngresoMeta | undefined) {
  const byYear = new Map<number, string>()
  for (const entry of meta?.estados ?? []) {
    if (entry.estado && entry.estado !== 'definitivo')
      byYear.set(entry.anio, entry.estado)
  }
  const statusOf = (period: string) => byYear.get(Number(period.slice(0, 4))) ?? null
  const all = new Map((meta?.estados ?? []).map((entry) => [entry.anio, entry.estado]))
  const stateOf = (period: string) => all.get(Number(period.slice(0, 4))) ?? null
  const grouped = new Map<string, number[]>()
  for (const [year, status] of [...byYear].sort((a, b) => a[0] - b[0])) {
    grouped.set(status, [...(grouped.get(status) ?? []), year])
  }
  const summary = [...grouped]
    .map(([status, years]) => `${years.join(', ')}: ${status}`)
    .join(' · ')
  return {
    statusOf,
    stateOf,
    summary: summary || null,
    label: (period: string | null | undefined) => {
      const status = period ? statusOf(period) : null
      return status ? `${formatQuarter(period)} (${status})` : formatQuarter(period)
    },
  }
}

export function wageShare(row: GeneracionIngresoIngresosRow | undefined): number | null {
  return row?.participacion?.remuneracionAsalariados ?? null
}

export function unregisteredShare(
  row: GeneracionIngresoPuestosRow | undefined,
): number | null {
  const registered = row?.asalariadosRegistrados
  const unregistered = row?.asalariadosNoRegistrados
  if (!isNumber(registered) || !isNumber(unregistered)) return null
  const employees = registered + unregistered
  return employees > 0 ? (unregistered / employees) * 100 : null
}

export interface SectorRow {
  sectorId: string
  nombre: string
  nombreCorto: string
  periodo: string
  puestos: number | null
  puestosPrevios: number | null
  variacion: number | null
  registrados: number | null
  noRegistrados: number | null
  noAsalariados: number | null
  pctNoRegistrados: number | null
  pctNoRegistradosPrevio: number | null
  participacionSalarial: number | null
  participacionSalarialPrevia: number | null
}

export interface LaborIndex {
  jobs: Map<string, GeneracionIngresoPuestosRow>
  income: Map<string, GeneracionIngresoIngresosRow>
}

const key = (sectorId: string, period: string) => `${sectorId}|${period}`

export function buildLaborIndex(
  jobs: readonly GeneracionIngresoPuestosRow[],
  income: readonly GeneracionIngresoIngresosRow[],
): LaborIndex {
  return {
    jobs: new Map(jobs.map((row) => [key(row.sectorId, row.periodo), row])),
    income: new Map(income.map((row) => [key(row.sectorId, row.periodo), row])),
  }
}

export function jobsAt(index: LaborIndex, sectorId: string, period: string) {
  return index.jobs.get(key(sectorId, period))
}

export function incomeAt(index: LaborIndex, sectorId: string, period: string) {
  return index.income.get(key(sectorId, period))
}

export function sectorRow(
  index: LaborIndex,
  sector: GeneracionIngresoSector,
  period: string,
): SectorRow {
  const prior = yearAgo(period)
  const now = jobsAt(index, sector.id, period)
  const before = jobsAt(index, sector.id, prior)
  return {
    sectorId: sector.id,
    nombre: sector.nombre,
    nombreCorto: sectorShortName(sector),
    periodo: period,
    puestos: now?.puestos ?? null,
    puestosPrevios: before?.puestos ?? null,
    variacion: pctChange(now?.puestos, before?.puestos),
    registrados: now?.asalariadosRegistrados ?? null,
    noRegistrados: now?.asalariadosNoRegistrados ?? null,
    noAsalariados: now?.noAsalariados ?? null,
    pctNoRegistrados: unregisteredShare(now),
    pctNoRegistradosPrevio: unregisteredShare(before),
    participacionSalarial: wageShare(incomeAt(index, sector.id, period)),
    participacionSalarialPrevia: wageShare(incomeAt(index, sector.id, prior)),
  }
}

export function rankingItems(
  rows: readonly SectorRow[],
  metric: RankingMetric,
): GapBarItem[] {
  const items = rows.map((row): GapBarItem => {
    const prior = formatQuarter(yearAgo(row.periodo))
    const base = { label: row.nombreCorto, missingLabel: NOT_APPLICABLE }
    if (metric === 'variacion') {
      return {
        ...base,
        value: row.variacion,
        detail: `${row.nombre}\n${formatQuarter(row.periodo)}: ${formatThousands(row.puestos, NOT_APPLICABLE)}\n${prior}: ${formatThousands(row.puestosPrevios, NOT_APPLICABLE)}\n${YOY_LABEL}`,
      }
    }
    if (metric === 'puestos') {
      return {
        ...base,
        value: row.puestos,
        previous: row.puestosPrevios,
        note: row.variacion == null ? null : formatPctChange(row.variacion),
        noteTone: changeTone(row.variacion),
        detail: `${row.nombre}\n${prior}: ${formatThousands(row.puestosPrevios, NOT_APPLICABLE)}\n${YOY_LABEL}`,
      }
    }
    const unregistered = metric === 'noRegistrados'
    const value = unregistered ? row.pctNoRegistrados : row.participacionSalarial
    const previous = unregistered
      ? row.pctNoRegistradosPrevio
      : row.participacionSalarialPrevia
    const change = ppChange(value, previous)
    return {
      ...base,
      value,
      previous,
      note: change == null ? null : formatPpChange(change),
      noteTone: unregistered ? changeTone(change, true) : 'muted',
      detail: `${row.nombre}\n${prior}: ${formatRate(previous, NOT_APPLICABLE)}\n${YOY_LABEL}`,
    }
  })
  return items.sort((a, b) => {
    if (a.value == null) return b.value == null ? 0 : 1
    if (b.value == null) return -1
    return b.value - a.value
  })
}

export function stackedJobSeries(
  rows: readonly GeneracionIngresoPuestosRow[],
  cutoff: string | null,
): TimeSeriesSeries[] {
  const total = byPeriod(rows.filter((row) => row.sectorId === TOTAL_SECTOR))
  return JOB_TYPES.map((type) => ({
    id: type.id,
    name: type.label,
    type: 'bar' as const,
    stack: 'puestos',
    data: quarterPoints(total, (row) => row[type.id]).filter(
      (point) => !cutoff || point.date >= cutoff,
    ),
  }))
}

export function wageShareSeries(
  rows: readonly GeneracionIngresoIngresosRow[],
  sectors: readonly GeneracionIngresoSector[],
  cutoff: string | null,
): TimeSeriesSeries[] {
  return sectors.map((sector) => ({
    id: sector.id,
    name: sectorShortName(sector),
    type: 'line' as const,
    lineWidth: sector.id === TOTAL_SECTOR ? 2.5 : 1.5,
    data: quarterPoints(
      rows.filter((row) => row.sectorId === sector.id),
      wageShare,
    ).filter((point) => !cutoff || point.date >= cutoff),
  }))
}

export function sectorHistory(
  index: LaborIndex,
  sector: GeneracionIngresoSector,
  periods: readonly string[],
): SectorRow[] {
  return periods
    .filter((period) => jobsAt(index, sector.id, period))
    .map((period) => sectorRow(index, sector, period))
    .reverse()
}

export function toCsvRow(row: SectorRow, status: string | null) {
  return {
    periodo: row.periodo,
    sectorId: row.sectorId,
    sector: row.nombre,
    estado: status,
    puestos_miles: row.puestos,
    variacion_interanual_pct: row.variacion,
    asalariados_registrados_miles: row.registrados,
    asalariados_no_registrados_miles: row.noRegistrados,
    no_asalariados_miles: row.noAsalariados,
    pct_no_registrados: row.pctNoRegistrados,
    participacion_salarial_pct: row.participacionSalarial,
  }
}
