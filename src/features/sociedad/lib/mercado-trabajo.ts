import type { GapBarItem } from '@/components/charts/GapBarChart'
import type { TimeSeriesSeries } from '@/components/charts/TimeSeriesChart'
import {
  changeTone,
  formatPpChange,
  formatQuarter,
  formatRate,
  isNumber,
  NO_DATA,
  ppChange,
  quarterPoints,
  sortedPeriods,
  windowPoints,
  yearAgo,
  YOY_LABEL,
} from '@/features/shared/quarterly-labor'
import { formatNumber } from '@/lib/format'
import type {
  MercadoTrabajoDimension,
  MercadoTrabajoGrupoRow,
  MercadoTrabajoInformalidadRow,
  MercadoTrabajoPerfil,
  MercadoTrabajoPerfilRow,
} from '@/types/mercado-trabajo'

export const SEX_AGE_GROUPS = [
  'mujeres',
  'varones',
  'mujeres-14-29',
  'mujeres-30-64',
  'varones-14-29',
  'varones-30-64',
] as const

export const SEX_AGE_SERIES = [
  'mujeres-14-29',
  'varones-14-29',
  'mujeres-30-64',
  'varones-30-64',
] as const

/** `aportes-propios` has a source outlier in 2025-T2. */
const EXCLUDED_DIMENSIONS = new Set(['aportes-propios'])

/** Dimensions about the last job of unemployed people. */
const LAST_JOB_DIMENSIONS = new Set([
  'categoria-ocupacional',
  'tipo-establecimiento',
  'calificacion',
  'rama',
])

const NO_PREVIOUS_JOB = 'sin-ocupacion-anterior'

export type ProfileKind = 'ocupados' | 'desocupados'

export function provisionalMarker(perfil: MercadoTrabajoPerfil | undefined) {
  const set = new Set(perfil?.periodosProvisorios ?? [])
  return {
    periods: [...set].sort(),
    statusOf: (period: string) => (set.has(period) ? 'provisorio' : null),
    label: (period: string | null | undefined) =>
      period && set.has(period)
        ? `${formatQuarter(period)} (provisorio)`
        : formatQuarter(period),
  }
}

export function latestPeriod(
  rows: readonly { periodo: string }[],
  preferred?: string | null,
): string | null {
  const periods = sortedPeriods(rows)
  if (preferred && periods.includes(preferred)) return preferred
  return periods.at(-1) ?? null
}

function comparisonDetail(
  period: string,
  previous: number | null | undefined,
  change: number | null,
): string {
  const prior = formatQuarter(yearAgo(period))
  return [
    `${formatQuarter(period)}`,
    `${prior}: ${formatRate(previous)}`,
    `${formatPpChange(change)} ${YOY_LABEL}`,
  ].join('\n')
}

export function groupBars(
  rows: readonly MercadoTrabajoGrupoRow[],
  perfil: MercadoTrabajoPerfil,
  period: string,
): GapBarItem[] {
  const index = new Map(rows.map((row) => [`${row.periodo}|${row.grupo}`, row]))
  const names = new Map(perfil.grupos.map((group) => [group.id, group.nombre]))
  return SEX_AGE_GROUPS.flatMap((id) => {
    const label = names.get(id)
    if (!label) return []
    const value = index.get(`${period}|${id}`)?.desocupacion ?? null
    const previous = index.get(`${yearAgo(period)}|${id}`)?.desocupacion ?? null
    const change = ppChange(value, previous)
    return [
      {
        label,
        value,
        previous,
        note: change == null ? NO_DATA : formatPpChange(change),
        noteTone: changeTone(change, true),
        barTone: id.startsWith('mujeres') ? 'series-1' : 'series-2',
        detail: comparisonDetail(period, previous, change),
      } satisfies GapBarItem,
    ]
  })
}

export function groupSeries(
  rows: readonly MercadoTrabajoGrupoRow[],
  perfil: MercadoTrabajoPerfil,
  cutoff: string | null,
): TimeSeriesSeries[] {
  const names = new Map(perfil.grupos.map((group) => [group.id, group.nombre]))
  return SEX_AGE_SERIES.flatMap((id) => {
    const name = names.get(id)
    if (!name) return []
    const points = quarterPoints(
      rows.filter((row) => row.grupo === id),
      (row) => row.desocupacion,
    )
    return [{ id, name, type: 'line' as const, data: windowPoints(points, cutoff) }]
  })
}

export function informalityBars(
  rows: readonly MercadoTrabajoInformalidadRow[],
  perfil: MercadoTrabajoPerfil,
  period: string,
): GapBarItem[] {
  const dimension = perfil.dimensiones.informalidad.find(
    (item) => item.id === 'categoria-ocupacional',
  )
  const current = rows.find((row) => row.periodo === period)
  const prior = rows.find((row) => row.periodo === yearAgo(period))
  if (!dimension || !current) return []
  return dimension.categorias.map((category) => {
    const value = current.tasasPorCategoria[category.campo] ?? null
    const previous = prior?.tasasPorCategoria[category.campo] ?? null
    const change = ppChange(value, previous)
    const share = current.distribucion[category.campo]
    const detail = [comparisonDetail(period, previous, change)]
    if (isNumber(share)) {
      detail.push(`Concentra el ${formatRate(share)} de las personas con empleo informal`)
    }
    return {
      label: category.nombre,
      value,
      previous,
      note: change == null ? NO_DATA : formatPpChange(change),
      noteTone: changeTone(change, true),
      barTone: category.padre ? 'series-1' : 'series-2',
      detail: detail.join('\n'),
    } satisfies GapBarItem
  })
}

export function profileDimensions(
  perfil: MercadoTrabajoPerfil | undefined,
  kind: ProfileKind,
): MercadoTrabajoDimension[] {
  return (perfil?.dimensiones[kind] ?? []).filter(
    (dimension) => !EXCLUDED_DIMENSIONS.has(dimension.id),
  )
}

export function isLastJobDimension(kind: ProfileKind, dimensionId: string): boolean {
  return kind === 'desocupados' && LAST_JOB_DIMENSIONS.has(dimensionId)
}

export function profileBars(
  rows: readonly MercadoTrabajoPerfilRow[],
  dimension: MercadoTrabajoDimension,
  kind: ProfileKind,
  period: string,
): GapBarItem[] {
  const prior = yearAgo(period)
  const current = new Map<string, MercadoTrabajoPerfilRow>()
  const previous = new Map<string, MercadoTrabajoPerfilRow>()
  for (const row of rows) {
    if (row.dimension !== dimension.id) continue
    if (row.periodo === period) current.set(row.categoria, row)
    else if (row.periodo === prior) previous.set(row.categoria, row)
  }
  const lastJob = isLastJobDimension(kind, dimension.id)
  const rateName = kind === 'ocupados' ? 'tasa de empleo' : 'tasa de desocupación'

  const items = dimension.categorias.flatMap((category) => {
    const row = current.get(category.id)
    const value = row?.participacion ?? null
    // People without a previous job are outside the base of last-job dimensions.
    if (lastJob && category.id === NO_PREVIOUS_JOB && value == null) return []
    const before = previous.get(category.id)?.participacion ?? null
    const change = ppChange(value, before)
    const detail = [comparisonDetail(period, before, change)]
    if (isNumber(row?.tasa)) {
      const points = formatNumber(row.tasa, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })
      detail.push(`Aporta ${points} pp a la ${rateName} total`)
    }
    return [
      {
        label: category.nombre,
        value,
        previous: before,
        note: change == null ? NO_DATA : formatPpChange(change),
        noteTone: 'muted',
        barTone: kind === 'ocupados' ? 'series-1' : 'series-3',
        detail: detail.join('\n'),
      } satisfies GapBarItem,
    ]
  })

  if (dimension.id === 'rama') {
    items.sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
  }
  return items
}

/** Source notes that mention categories of the selected dimension. */
export function dimensionNotes(
  perfil: MercadoTrabajoPerfil,
  kind: ProfileKind | 'informalidad',
  categories: readonly { nombre: string }[],
): string[] {
  const tables = new Set(
    perfil.recursos.find((resource) => resource.id === kind)?.cuadros ?? [],
  )
  const names = new Set(categories.map((category) => category.nombre))
  return perfil.notas.flatMap((note) => {
    if (!note.cuadros.some((table) => tables.has(table))) return []
    const matches = note.referencias.filter((reference) => names.has(reference))
    if (matches.length === 0) return []
    return [`${matches.join(', ')}: ${note.texto}`]
  })
}
