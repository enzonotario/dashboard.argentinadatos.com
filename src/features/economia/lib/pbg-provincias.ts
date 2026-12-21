import { formatNumber } from '@/lib/format'
import type {
  ActividadProvinciaEstado,
  ActividadProvinciaRamas,
  ActividadProvinciaSector,
  ActividadProvinciaVab,
  ActividadProvinciasCatalogo,
} from '@/types/actividad-provincias'

export const PBG_PROVINCIAS_SOURCE_LABEL = 'ArgentinaDatos'
export const PBG_PROVINCIAS_FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de CEPAL (Desagregación provincial del valor agregado bruto, base 2004).'
export const PBG_PROVINCIAS_DEFAULT_PROVINCIA = '06'
export const PBG_PROVINCIAS_BASE_YEAR = 2004
export const PBG_PROVINCIAS_OTROS_ID = 'OTROS'

export const PBG_PROVINCIAS_METRICS = [
  'participacion',
  'yoy',
  'acumulado',
] as const
export type PbgProvinciasMetric = (typeof PBG_PROVINCIAS_METRICS)[number]

export const PBG_PROVINCIAS_METRIC_LABEL: Record<PbgProvinciasMetric, string> = {
  participacion: 'Participación en el total',
  yoy: 'Crecimiento real interanual',
  acumulado: 'Crecimiento acumulado desde 2004',
}

export const PBG_PROVINCIAS_SECTOR_IDS = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
] as const
export type PbgProvinciasSectorId = (typeof PBG_PROVINCIAS_SECTOR_IDS)[number]
export type PbgProvinciasSectorSeriesId =
  | PbgProvinciasSectorId
  | typeof PBG_PROVINCIAS_OTROS_ID

/** Shared colors for sector composition charts and legends. */
export const PBG_PROVINCIAS_SECTOR_COLOR: Record<PbgProvinciasSectorSeriesId, string> =
  {
    A: '#2563eb',
    B: '#0e7490',
    C: '#b45309',
    D: '#7c3aed',
    E: '#ca8a04',
    F: '#ea580c',
    G: '#0f766e',
    H: '#db2777',
    I: '#ec4899',
    J: '#0891b2',
    K: '#65a30d',
    L: '#475569',
    M: '#c026d3',
    N: '#e11d48',
    O: '#78716c',
    P: '#a16207',
    OTROS: '#94a3b8',
  }

export const PBG_PROVINCIAS_SECTOR_SHORT: Record<PbgProvinciasSectorSeriesId, string> =
  {
    A: 'Agro',
    B: 'Pesca',
    C: 'Minería',
    D: 'Industria',
    E: 'Energía y agua',
    F: 'Construcción',
    G: 'Comercio',
    H: 'Hoteles',
    I: 'Transporte',
    J: 'Finanzas',
    K: 'Inmobiliarias',
    L: 'Adm. pública',
    M: 'Enseñanza',
    N: 'Salud',
    O: 'Otros servicios',
    P: 'Serv. doméstico',
    OTROS: 'Otros',
  }

/** Keep the eight largest national sectors; group the rest as Otros. */
export const PBG_PROVINCIAS_COMPOSITION_KEEP = 8

export function finiteNumber(value: number | null | undefined): number | null {
  return value != null && Number.isFinite(value) ? value : null
}

export function formatSharePct(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const digits = Math.abs(value) > 0 && Math.abs(value) < 1 ? 2 : 1
  return `${formatNumber(value, {
    minimumFractionDigits: digits === 2 ? 2 : 0,
    maximumFractionDigits: digits,
  })} %`
}

/** Signed percent already in percentage points: "+3,6 %". */
export function formatSignedPctPoints(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  const sign = value > 0 ? '+' : ''
  return `${sign}${formatNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`
}

export function formatIndex(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return formatNumber(value, { maximumFractionDigits: 1 })
}

export function anioFecha(anio: number): string {
  return `${anio}-01-01`
}

export function estadoLabel(
  estado: ActividadProvinciaEstado | undefined,
): string | null {
  if (estado === 'provisorio') return 'provisorio'
  if (estado === 'preliminar') return 'preliminar'
  return null
}

export function formatYearLabel(
  anio: number,
  estado: ActividadProvinciaEstado | undefined,
): string {
  const mark = estadoLabel(estado)
  return mark ? `${anio} (${mark})` : String(anio)
}

export function uniqueVabYears(rows: readonly ActividadProvinciaVab[]): number[] {
  return [...new Set(rows.map((row) => row.anio))].sort((a, b) => a - b)
}

export function latestVabYear(
  rows: readonly ActividadProvinciaVab[],
  catalogo?: ActividadProvinciasCatalogo,
): number | null {
  if (catalogo?.ultimoAnio != null) return catalogo.ultimoAnio
  return uniqueVabYears(rows).at(-1) ?? null
}

export function resolveVabYear(
  requested: number | undefined,
  rows: readonly ActividadProvinciaVab[],
  catalogo?: ActividadProvinciasCatalogo,
): number | null {
  const years = uniqueVabYears(rows)
  if (requested != null && years.includes(requested)) return requested
  return latestVabYear(rows, catalogo)
}

export function yearEstado(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
): ActividadProvinciaEstado {
  return (
    rows.find((row) => row.anio === anio && row.tipo === 'total')?.estado ??
    rows.find((row) => row.anio === anio)?.estado ??
    null
  )
}

export function provinciaDisplayName(
  id: string,
  catalogo?: ActividadProvinciasCatalogo,
  fallback?: string,
): string {
  const named = catalogo?.provincias.find((provincia) => provincia.id === id)
  return named?.nombre ?? fallback ?? id
}

export function provinciaChartLabel(
  id: string,
  catalogo?: ActividadProvinciasCatalogo,
  fallback?: string,
): string {
  if (id === '02') return 'CABA'
  if (id === '94') return 'Tierra del Fuego'
  return provinciaDisplayName(id, catalogo, fallback)
}

export function vabRow(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
  pred: (row: ActividadProvinciaVab) => boolean,
): ActividadProvinciaVab | undefined {
  return rows.find((row) => row.anio === anio && pred(row))
}

export function nationalVab(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
): ActividadProvinciaVab | undefined {
  return vabRow(rows, anio, (row) => row.tipo === 'total')
}

export function residualVab(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
): ActividadProvinciaVab | undefined {
  return vabRow(rows, anio, (row) => row.tipo === 'no-distribuido')
}

export function provinceVabRows(
  rows: readonly ActividadProvinciaVab[],
  anio?: number,
): ActividadProvinciaVab[] {
  return rows.filter(
    (row) =>
      row.tipo === 'provincia' &&
      row.provinciaId != null &&
      (anio == null || row.anio === anio),
  )
}

export function cumulativeGrowth(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
  pred: (row: ActividadProvinciaVab) => boolean,
): number | null {
  const current = vabRow(rows, anio, pred)
  const base = vabRow(rows, PBG_PROVINCIAS_BASE_YEAR, pred)
  if (!current || !base || base.valor === 0) return null
  return (current.valor / base.valor - 1) * 100
}

export function index2004(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
  pred: (row: ActividadProvinciaVab) => boolean,
): number | null {
  const current = vabRow(rows, anio, pred)
  const base = vabRow(rows, PBG_PROVINCIAS_BASE_YEAR, pred)
  if (!current || !base || base.valor === 0) return null
  return (current.valor / base.valor) * 100
}

export function metricValue(args: {
  rows: readonly ActividadProvinciaVab[]
  row: ActividadProvinciaVab
  metric: PbgProvinciasMetric
}): number | null {
  if (args.metric === 'participacion') return finiteNumber(args.row.participacion)
  if (args.metric === 'yoy') return finiteNumber(args.row.variacion)
  return cumulativeGrowth(args.rows, args.row.anio, (row) => {
    if (args.row.tipo === 'provincia') {
      return row.tipo === 'provincia' && row.provinciaId === args.row.provinciaId
    }
    return row.tipo === args.row.tipo
  })
}

export function mapValuesByProvincia(args: {
  rows: readonly ActividadProvinciaVab[]
  anio: number
  metric: PbgProvinciasMetric
}): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  for (const row of provinceVabRows(args.rows, args.anio)) {
    if (!row.provinciaId) continue
    values[row.provinciaId] = metricValue({
      rows: args.rows,
      row,
      metric: args.metric,
    })
  }
  return values
}

export interface ProvinciaRankingRow {
  id: string
  nombre: string
  value: number
}

export function rankingProvincias(args: {
  rows: readonly ActividadProvinciaVab[]
  catalogo?: ActividadProvinciasCatalogo
  anio: number
  metric: PbgProvinciasMetric
}): ProvinciaRankingRow[] {
  const ranked: ProvinciaRankingRow[] = []
  for (const row of provinceVabRows(args.rows, args.anio)) {
    if (!row.provinciaId) continue
    const value = metricValue({ rows: args.rows, row, metric: args.metric })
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

export function largestProvince(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
  catalogo?: ActividadProvinciasCatalogo,
): ProvinciaRankingRow | null {
  return rankingProvincias({ rows, catalogo, anio, metric: 'participacion' })[0] ?? null
}

export function fastestProvince(
  rows: readonly ActividadProvinciaVab[],
  anio: number,
  catalogo?: ActividadProvinciasCatalogo,
): ProvinciaRankingRow | null {
  return rankingProvincias({ rows, catalogo, anio, metric: 'yoy' })[0] ?? null
}

export function nationalIndexSeries(
  rows: readonly ActividadProvinciaVab[],
): Array<{ anio: number; value: number; estado: ActividadProvinciaEstado }> {
  return uniqueVabYears(rows).flatMap((anio) => {
    const value = index2004(rows, anio, (row) => row.tipo === 'total')
    if (value == null) return []
    return [{ anio, value, estado: yearEstado(rows, anio) }]
  })
}

export function provinceIndexSeries(
  rows: readonly ActividadProvinciaVab[],
  provinciaId: string,
): Array<{ anio: number; value: number }> {
  return uniqueVabYears(rows).flatMap((anio) => {
    const value = index2004(
      rows,
      anio,
      (row) => row.tipo === 'provincia' && row.provinciaId === provinciaId,
    )
    if (value == null) return []
    return [{ anio, value }]
  })
}

export function isSectorId(id: string): id is PbgProvinciasSectorId {
  return (PBG_PROVINCIAS_SECTOR_IDS as readonly string[]).includes(id)
}

export function nationalSectorTotals(
  rows: readonly ActividadProvinciaSector[],
  anio: number,
): Array<{ id: PbgProvinciasSectorId; valor: number }> {
  const totals = new Map<PbgProvinciasSectorId, number>()
  for (const row of rows) {
    if (row.anio !== anio || row.provinciaId != null) continue
    if (!isSectorId(row.sectorId)) continue
    totals.set(row.sectorId, (totals.get(row.sectorId) ?? 0) + row.valor)
  }
  return [...totals.entries()]
    .map(([id, valor]) => ({ id, valor }))
    .sort((a, b) => b.valor - a.valor)
}

export function compositionSeriesIds(
  rows: readonly ActividadProvinciaSector[],
  anio: number,
): PbgProvinciasSectorSeriesId[] {
  const ranked = nationalSectorTotals(rows, anio)
  if (ranked.length <= PBG_PROVINCIAS_COMPOSITION_KEEP) {
    return ranked.map((row) => row.id)
  }
  const keep = ranked.slice(0, PBG_PROVINCIAS_COMPOSITION_KEEP).map((row) => row.id)
  return [...keep, PBG_PROVINCIAS_OTROS_ID]
}

export interface ProvinciaSectorShareRow {
  id: string
  label: string
  fullLabel: string
  shares: Record<string, number>
  total: number
}

export function sectorComposition(args: {
  rows: readonly ActividadProvinciaSector[]
  catalogo?: ActividadProvinciasCatalogo
  anio: number
  seriesIds: readonly PbgProvinciasSectorSeriesId[]
}): ProvinciaSectorShareRow[] {
  const keep = new Set(
    args.seriesIds.filter((id): id is PbgProvinciasSectorId => id !== PBG_PROVINCIAS_OTROS_ID),
  )
  const byProvincia = new Map<string, ActividadProvinciaSector[]>()
  for (const row of args.rows) {
    if (row.anio !== args.anio || row.provinciaId == null) continue
    const list = byProvincia.get(row.provinciaId) ?? []
    list.push(row)
    byProvincia.set(row.provinciaId, list)
  }

  const items: ProvinciaSectorShareRow[] = []
  for (const [id, sectorRows] of byProvincia) {
    const total = sectorRows.reduce((sum, row) => sum + row.valor, 0)
    const shares: Record<string, number> = {}
    for (const seriesId of args.seriesIds) shares[seriesId] = 0
    for (const row of sectorRows) {
      if (!isSectorId(row.sectorId)) continue
      const key =
        keep.has(row.sectorId) || !args.seriesIds.includes(PBG_PROVINCIAS_OTROS_ID)
          ? row.sectorId
          : PBG_PROVINCIAS_OTROS_ID
      shares[key] = (shares[key] ?? 0) + (total > 0 ? (row.valor / total) * 100 : 0)
    }
    items.push({
      id,
      label: provinciaChartLabel(id, args.catalogo, sectorRows[0]?.provincia),
      fullLabel: provinciaDisplayName(id, args.catalogo, sectorRows[0]?.provincia),
      shares,
      total,
    })
  }
  items.sort((a, b) => b.total - a.total || a.fullLabel.localeCompare(b.fullLabel, 'es'))
  return items
}

export function sectorGrowth(args: {
  rows: readonly ActividadProvinciaSector[]
  provinciaId: string
  anio: number
}): Array<{ id: string; nombre: string; value: number }> {
  const current = args.rows.filter(
    (row) => row.provinciaId === args.provinciaId && row.anio === args.anio,
  )
  const previous = new Map(
    args.rows
      .filter(
        (row) => row.provinciaId === args.provinciaId && row.anio === args.anio - 1,
      )
      .map((row) => [row.sectorId, row.valor]),
  )
  const ranked: Array<{ id: string; nombre: string; value: number }> = []
  for (const row of current) {
    const prev = previous.get(row.sectorId)
    if (prev == null || prev === 0) continue
    ranked.push({
      id: row.sectorId,
      nombre: isSectorId(row.sectorId)
        ? PBG_PROVINCIAS_SECTOR_SHORT[row.sectorId]
        : row.sector,
      value: (row.valor / prev - 1) * 100,
    })
  }
  ranked.sort((a, b) => b.value - a.value || a.nombre.localeCompare(b.nombre, 'es'))
  return ranked
}

export function latestRamasYear(
  data: ActividadProvinciaRamas | null | undefined,
): number | null {
  if (!data?.ramas.length) return null
  return Math.max(...data.ramas.map((row) => row.anio))
}

export function topRamas(
  data: ActividadProvinciaRamas | null | undefined,
  anio: number | null,
  top = 10,
): Array<{ id: string; nombre: string; value: number; share: number | null }> {
  if (!data || anio == null) return []
  const yearRows = data.ramas.filter((row) => row.anio === anio && row.valor > 0)
  const total = yearRows.reduce((sum, row) => sum + row.valor, 0)
  return yearRows
    .map((row) => ({
      id: row.ramaId,
      nombre: row.rama,
      value: total > 0 ? (row.valor / total) * 100 : row.valor,
      share: total > 0 ? (row.valor / total) * 100 : null,
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, top)
}

export function metricIsDiverging(metric: PbgProvinciasMetric): boolean {
  return metric === 'yoy' || metric === 'acumulado'
}

export function formatMetricValue(
  metric: PbgProvinciasMetric,
  value: number | null | undefined,
): string {
  if (metric === 'participacion') return formatSharePct(value)
  return formatSignedPctPoints(value)
}
