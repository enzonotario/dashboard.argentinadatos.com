import {
  fechaToChartDate,
  filterByEmaeRange,
  formatEmaeMes,
  formatIndex,
  formatSignedPct,
  lastNMeses,
  rebaseIndexSeries,
  resolveMes,
  toggleSectorSelection,
  uniqueMeses,
  type EmaeHeatmapCell,
  type EmaeSectorRange,
} from '@/features/economia/lib/actividad-emae'
import type {
  ActividadIpiAperturaPunto,
  ActividadIpiCatalogoItem,
  ActividadIpiMeta,
  ActividadIpiPunto,
} from '@/types/actividad-ipi'

export {
  fechaToChartDate,
  filterByEmaeRange,
  formatEmaeMes,
  formatIndex,
  formatSignedPct,
  lastNMeses,
  rebaseIndexSeries,
  resolveMes,
  toggleSectorSelection,
  uniqueMeses,
}

export type IpiRange = Extract<EmaeSectorRange, '2A' | '5A' | 'MAX'>

export const IPI_RANGES = [
  { id: '2A', label: '2A' },
  { id: '5A', label: '5A' },
  { id: 'MAX', label: 'MAX' },
] as const

export const IPI_SOURCE_LABEL = 'ArgentinaDatos'
export const IPI_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (IPI manufacturero e IPI minero). El IPI manufacturero usa base 2004=100 y cubre desde enero de 2016. El IPI minero usa base 2016=100 y cubre desde enero de 2017.'

export const IPI_NULL_LABEL = 's/d (secreto estadístico)'
export const IPI_DIVISION_MAX_SELECTED = 4
export const IPI_HEATMAP_MONTHS = 24

/** Default evolution: Alimentos, Vehículos, Químicos, Maquinaria. */
export const IPI_DIVISION_DEFAULT_IDS = ['15', '34', '24', '29'] as const

/**
 * Top-level mining breakdown requested for the diverging chart.
 * Ids match the IPI minero catalogue; never put them in a URL path.
 */
export const IPI_MINING_CHART_IDS = [
  '06.100|12010',
  '06.200|12020',
  '09.100|86221',
  '07.10 y 07.29|14100 y 14210/41/42/90',
  '05.100 y 08|110, 151/2/3/4 y 161/2/3',
] as const

export interface IpiMonthRow {
  id: string
  nombre: string
  nombreCorto: string
  indice: number | null
  variacionInteranual: number | null
}

export interface IpiMiningTreeRow extends IpiMonthRow {
  nivel: string
  parentId: string | null
  depth: number
  hasChildren: boolean
}

export function formatNullableIndex(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return IPI_NULL_LABEL
  return formatIndex(value)
}

export function formatNullablePct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return IPI_NULL_LABEL
  return formatSignedPct(value)
}

export function catalogoLabel(
  id: string,
  catalogo: readonly ActividadIpiCatalogoItem[] | undefined,
  fallback?: string,
): { nombre: string; nombreCorto: string } {
  const found = catalogo?.find((item) => item.id === id)
  return {
    nombre: found?.nombre ?? fallback ?? id,
    nombreCorto: found?.nombreCorto ?? fallback ?? id,
  }
}

export function manufactureroDivisiones(
  catalogo: readonly ActividadIpiCatalogoItem[] | undefined,
): ActividadIpiCatalogoItem[] {
  return (catalogo ?? []).filter((item) => item.nivel === 'division')
}

export function latestSeriePoint(
  rows: readonly ActividadIpiPunto[],
): ActividadIpiPunto | null {
  return rows.at(-1) ?? null
}

export function monthAperturaRows(args: {
  rows: readonly ActividadIpiAperturaPunto[]
  catalogo: readonly ActividadIpiCatalogoItem[]
  fecha: string | null
  ids?: readonly string[]
  nivel?: string
}): IpiMonthRow[] {
  if (!args.fecha) return []
  const byId = new Map(
    args.rows
      .filter((row) => row.fecha === args.fecha)
      .map((row) => [row.divisionId, row]),
  )
  const ids =
    args.ids ??
    (args.nivel
      ? args.catalogo.filter((item) => item.nivel === args.nivel).map((item) => item.id)
      : args.catalogo.map((item) => item.id))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    if (!row) return []
    const labels = catalogoLabel(id, args.catalogo, row.division)
    return [
      {
        id,
        nombre: labels.nombre,
        nombreCorto: labels.nombreCorto,
        indice: row.indice,
        variacionInteranual: row.variacionInteranual ?? null,
      },
    ]
  })
}

export function rankingByYoy(rows: readonly IpiMonthRow[]): IpiMonthRow[] {
  return [...rows]
    .filter((row) => row.variacionInteranual != null)
    .sort((a, b) => (b.variacionInteranual ?? 0) - (a.variacionInteranual ?? 0))
}

export function divisionKpis(rows: readonly IpiMonthRow[]): {
  mayorSuba: IpiMonthRow | null
  mayorCaida: IpiMonthRow | null
} {
  const ranked = rankingByYoy(rows)
  return { mayorSuba: ranked[0] ?? null, mayorCaida: ranked.at(-1) ?? null }
}

export function heatmapAperturaYoy(args: {
  rows: readonly ActividadIpiAperturaPunto[]
  ids: readonly string[]
  meses: readonly string[]
}): EmaeHeatmapCell[] {
  const byKey = new Map(
    args.rows.map((row) => [
      `${row.divisionId}|${row.fecha}`,
      row.variacionInteranual ?? null,
    ]),
  )
  const cells: EmaeHeatmapCell[] = []
  for (const sectorId of args.ids) {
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

export function rebaseDesestacionalizada(
  rows: readonly ActividadIpiPunto[],
  range: IpiRange,
): { date: string; value: number }[] {
  const filtered = filterByEmaeRange(
    rows.map((row) => ({ fecha: row.fecha, value: row.desestacionalizada })),
    range,
  )
  return rebaseIndexSeries(filtered)
}

export function yoyOriginalSeries(
  rows: readonly ActividadIpiPunto[],
  range: IpiRange,
): { date: string; value: number }[] {
  return filterByEmaeRange(rows, range)
    .filter((row) => row.variacionInteranual != null)
    .map((row) => ({
      date: fechaToChartDate(row.fecha),
      value: row.variacionInteranual as number,
    }))
}

function catalogDepth(
  item: ActividadIpiCatalogoItem,
  byId: Map<string, ActividadIpiCatalogoItem>,
): number {
  let depth = 0
  let parentId = item.parentId ?? null
  const seen = new Set<string>([item.id])
  while (parentId && byId.has(parentId) && !seen.has(parentId)) {
    seen.add(parentId)
    depth += 1
    parentId = byId.get(parentId)?.parentId ?? null
  }
  return depth
}

export function miningTreeRows(args: {
  rows: readonly ActividadIpiAperturaPunto[]
  catalogo: readonly ActividadIpiCatalogoItem[]
  fecha: string | null
}): IpiMiningTreeRow[] {
  if (!args.fecha) return []
  const items = args.catalogo.filter((item) => item.nivel !== 'general')
  const byId = new Map(items.map((item) => [item.id, item]))
  const children = new Map<string, number>()
  for (const item of items) {
    const parentId = item.parentId ?? ''
    if (!parentId || !byId.has(parentId)) continue
    children.set(parentId, (children.get(parentId) ?? 0) + 1)
  }
  const month = new Map(
    args.rows
      .filter((row) => row.fecha === args.fecha)
      .map((row) => [row.divisionId, row]),
  )
  const byParent = new Map<string, ActividadIpiCatalogoItem[]>()
  const roots: ActividadIpiCatalogoItem[] = []
  for (const item of items) {
    const parentId = item.parentId ?? ''
    if (!parentId || !byId.has(parentId)) {
      roots.push(item)
      continue
    }
    const siblings = byParent.get(parentId) ?? []
    siblings.push(item)
    byParent.set(parentId, siblings)
  }
  const ordered: ActividadIpiCatalogoItem[] = []
  const visit = (item: ActividadIpiCatalogoItem) => {
    ordered.push(item)
    for (const child of byParent.get(item.id) ?? []) visit(child)
  }
  for (const root of roots) visit(root)
  return ordered.flatMap((item) => {
    const row = month.get(item.id)
    const labels = catalogoLabel(item.id, args.catalogo, row?.division)
    return [
      {
        id: item.id,
        nombre: labels.nombre,
        nombreCorto: labels.nombreCorto,
        indice: row?.indice ?? null,
        variacionInteranual: row?.variacionInteranual ?? null,
        nivel: item.nivel,
        parentId: item.parentId ?? null,
        depth: catalogDepth(item, byId),
        hasChildren: (children.get(item.id) ?? 0) > 0,
      },
    ]
  })
}

export function visibleMiningRows(
  rows: readonly IpiMiningTreeRow[],
  expandedIds: ReadonlySet<string>,
): IpiMiningTreeRow[] {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return rows.filter((row) => {
    let parentId = row.parentId
    const seen = new Set<string>()
    while (parentId && byId.has(parentId) && !seen.has(parentId)) {
      if (!expandedIds.has(parentId)) return false
      seen.add(parentId)
      parentId = byId.get(parentId)?.parentId ?? null
    }
    return true
  })
}

export function defaultMiningExpandedIds(
  catalogo: readonly ActividadIpiCatalogoItem[] | undefined,
): string[] {
  return (catalogo ?? [])
    .filter((item) => item.nivel === 'division')
    .map((item) => item.id)
}

export function latestCommonMes(
  manufacturero: readonly ActividadIpiPunto[],
  minero: readonly ActividadIpiPunto[],
  meta: ActividadIpiMeta | undefined,
): string | null {
  return (
    meta?.ultimoMes.manufacturero ??
    manufacturero.at(-1)?.fecha ??
    meta?.ultimoMes.minero ??
    minero.at(-1)?.fecha ??
    null
  )
}

