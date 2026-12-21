import {
  fechaToChartDate,
  formatEmaeMes,
  formatIndex,
  formatSignedPct,
  lastNMeses,
  resolveMes,
  uniqueMeses,
  type EmaeHeatmapCell,
} from '@/features/economia/lib/actividad-emae'
import type {
  ActividadIsacCatalogoItem,
  ActividadIsacInsumoPunto,
  ActividadIsacMeta,
  ActividadIsacPunto,
} from '@/types/actividad-isac'

export {
  fechaToChartDate,
  formatEmaeMes,
  formatIndex,
  formatSignedPct,
  lastNMeses,
  resolveMes,
  uniqueMeses,
}

export const ISAC_SOURCE_LABEL = 'ArgentinaDatos'
export const ISAC_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (ISAC). El ISAC usa base 2004=100 y cubre desde enero de 2012. La variación interanual corresponde a la serie original y la mensual a la serie desestacionalizada.'

export const ISAC_HEATMAP_MONTHS = 24

export interface IsacMonthRow {
  id: string
  nombre: string
  nombreCorto: string
  indice: number | null
  variacionInteranual: number | null
}

export function latestIsacPoint(
  rows: readonly ActividadIsacPunto[],
): ActividadIsacPunto | null {
  return rows.at(-1) ?? null
}

export function isacCatalogo(
  meta: ActividadIsacMeta | undefined,
  rows: readonly ActividadIsacInsumoPunto[],
): ActividadIsacCatalogoItem[] {
  if (meta?.insumos && meta.insumos.length > 0) return meta.insumos
  const seen = new Map<string, ActividadIsacCatalogoItem>()
  for (const row of rows) {
    if (seen.has(row.insumoId)) continue
    seen.set(row.insumoId, {
      id: row.insumoId,
      nombre: row.insumo,
      nombreCorto: row.insumo,
    })
  }
  return [...seen.values()]
}

export function catalogoLabel(
  id: string,
  catalogo: readonly ActividadIsacCatalogoItem[],
  fallback?: string,
): { nombre: string; nombreCorto: string } {
  const found = catalogo.find((item) => item.id === id)
  return {
    nombre: found?.nombre ?? fallback ?? id,
    nombreCorto: found?.nombreCorto ?? fallback ?? id,
  }
}

export function isacIndexSeries(
  rows: readonly ActividadIsacPunto[],
  field: 'original' | 'desestacionalizado' | 'tendenciaCiclo',
): { date: string; value: number }[] {
  return rows.map((row) => ({
    date: fechaToChartDate(row.fecha),
    value: row[field],
  }))
}

export function monthInsumoRows(args: {
  rows: readonly ActividadIsacInsumoPunto[]
  catalogo: readonly ActividadIsacCatalogoItem[]
  fecha: string | null
}): IsacMonthRow[] {
  if (!args.fecha) return []
  const byId = new Map(
    args.rows
      .filter((row) => row.fecha === args.fecha)
      .map((row) => [row.insumoId, row]),
  )
  return args.catalogo.flatMap((item) => {
    const row = byId.get(item.id)
    if (!row) return []
    const labels = catalogoLabel(item.id, args.catalogo, row.insumo)
    return [
      {
        id: item.id,
        nombre: labels.nombre,
        nombreCorto: labels.nombreCorto,
        indice: row.indice,
        variacionInteranual: row.variacionInteranual ?? null,
      },
    ]
  })
}

export function rankingByYoy(rows: readonly IsacMonthRow[]): IsacMonthRow[] {
  return [...rows]
    .filter((row) => row.variacionInteranual != null)
    .sort((a, b) => (b.variacionInteranual ?? 0) - (a.variacionInteranual ?? 0))
}

export function heatmapInsumoYoy(args: {
  rows: readonly ActividadIsacInsumoPunto[]
  ids: readonly string[]
  meses: readonly string[]
}): EmaeHeatmapCell[] {
  const byKey = new Map(
    args.rows.map((row) => [
      `${row.insumoId}|${row.fecha}`,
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

export function yoyMeses(rows: readonly ActividadIsacInsumoPunto[]): string[] {
  return uniqueMeses(rows.filter((row) => row.variacionInteranual != null))
}
