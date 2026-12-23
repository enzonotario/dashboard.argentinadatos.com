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
export const ENERGIA_FOOTNOTE = 'Fuente: ArgentinaDatos, con datos de CAMMESA.'
export const ENERGIA_GENERACION_NOTE = 'serie propia desde dic 2026'

/** A full day has 288 five-minute samples; allow small gaps. */
export const ENERGIA_MIN_MUESTRAS_DIA = 280

/** CAMMESA "Provincia de Buenos Aires": interior of BA, excluding GBA. */
export const ENERGIA_PBA_ID = 425
/** CAMMESA GBA: CABA + conurbano. Not separable into CABA vs partidos. */
export const ENERGIA_GBA_ID = 426
export const ENERGIA_TDF_CAMMESA_ID = 23

export const ENERGIA_GEO_CABA = '02'
export const ENERGIA_GEO_BUENOS_AIRES = '06'
export const ENERGIA_GEO_TDF = '94'

export const ENERGIA_NOTE_GBA = 'GBA: CABA y conurbano, no separable en CAMMESA'
export const ENERGIA_NOTE_PBA = 'Provincia de Buenos Aires sin GBA'
export const ENERGIA_NOTE_TDF = 'sin datos'

/**
 * Georef province id → CAMMESA demand region used to color that polygon.
 * CABA has no CAMMESA province series, so it takes GBA (426).
 * Buenos Aires takes 425 (interior, without GBA).
 */
export const ENERGIA_GEO_TO_PROVINCE_REGION: Record<string, number> = {
  '02': ENERGIA_GBA_ID, // CABA ← GBA
  '06': ENERGIA_PBA_ID, // Buenos Aires interior
  '10': 1938, // Catamarca
  '14': 1945, // Córdoba
  '18': 1893, // Corrientes
  '22': 1892, // Chaco
  '26': 2543, // Chubut
  '30': 2541, // Entre Ríos
  '34': 1886, // Formosa
  '38': 1937, // Jujuy
  '42': 427, // La Pampa
  '46': 1910, // La Rioja
  '50': 1946, // Mendoza
  '54': 2426, // Misiones
  '58': 2528, // Neuquén
  '62': 2525, // Río Negro
  '66': 1933, // Salta
  '70': 1922, // San Juan
  '74': 1944, // San Luis
  '78': 2542, // Santa Cruz
  '82': 2540, // Santa Fe
  '86': 1905, // Santiago del Estero
  '90': 1936, // Tucumán
  '94': ENERGIA_TDF_CAMMESA_ID, // Tierra del Fuego (listed, no demand series)
}

/**
 * Georef province id → CAMMESA big-region demand id.
 *
 * Hardcoded from CAMMESA GET /demanda/RegionesDemanda (fetched 2026-12-23).
 * Province `idPadre` is the parent `idElemento`, not the demand region id:
 * 535042→418 NEA, 535043→419 NOA, 535044→426 GBA, 535045→422 Centro,
 * 535047→111 Patagonia, 535048→417 Litoral, 535049→420 Comahue,
 * 535050→425 Provincia de Buenos Aires, 535051→429 Cuyo.
 * Do not call CAMMESA at runtime for this mapping.
 */
export const ENERGIA_GEO_TO_CAMMESA_REGION: Record<string, number> = {
  '02': ENERGIA_GBA_ID, // CABA ← GBA (distributarias Edenor/Edesur/Edelap, padre 535044)
  '06': ENERGIA_PBA_ID, // Buenos Aires (CAMMESA id 425, padre 535050)
  '10': 419, // Catamarca → NOA
  '14': 422, // Córdoba → Centro
  '18': 418, // Corrientes → NEA
  '22': 418, // Chaco → NEA
  '26': 111, // Chubut → Patagonia
  '30': 417, // Entre Ríos → Litoral
  '34': 418, // Formosa → NEA
  '38': 419, // Jujuy → NOA
  '42': 420, // La Pampa → Comahue
  '46': 419, // La Rioja → NOA
  '50': 429, // Mendoza → Cuyo
  '54': 418, // Misiones → NEA
  '58': 420, // Neuquén → Comahue
  '62': 420, // Río Negro → Comahue
  '66': 419, // Salta → NOA
  '70': 429, // San Juan → Cuyo
  '74': 422, // San Luis → Centro
  '78': 111, // Santa Cruz → Patagonia
  '82': 417, // Santa Fe → Litoral
  '86': 419, // Santiago del Estero → NOA
  '90': 419, // Tucumán → NOA
  '94': 111, // Tierra del Fuego → Patagonia
}

export const ENERGIA_MAP_METRICS = ['energia', 'pico', 'var7d', 'perCapita'] as const
export type EnergiaMapMetric = (typeof ENERGIA_MAP_METRICS)[number]

export const ENERGIA_MAP_METRIC_LABEL: Record<EnergiaMapMetric, string> = {
  energia: 'Energía del día',
  pico: 'Pico de demanda',
  var7d: 'Variación vs. promedio 7 días previos',
  perCapita: 'Energía por habitante',
}

export const ENERGIA_MAP_SCOPES = ['provincias', 'regiones'] as const
export type EnergiaMapScope = (typeof ENERGIA_MAP_SCOPES)[number]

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

export function formatKwhHab(value: number | null | undefined): string {
  const n = finiteNumber(value)
  if (n == null) return '—'
  return `${formatNumber(n, { maximumFractionDigits: 1 })} kWh/hab`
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
    regiones.find((row) => row.id === regionId)?.nombre ?? fallback ?? String(regionId)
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

export function liveStamp(fecha: string | null | undefined): Date | string | undefined {
  if (!fecha) return undefined
  return parseCammesaFecha(fecha) ?? fecha
}

export function demandLiveSeries(points: readonly CammesaDemandaPoint[]) {
  const day = points[0] ? cammesaDay(points[0].fecha) : null
  const toPoints = (field: 'demHoy' | 'demAyer' | 'demSemanaAnt' | 'demPrevista') => {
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
): Array<{
  key: EnergiaSourceKey
  name: string
  mw: number
  pct: number
  color: string
}> {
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

export function isCompleteDemandaRow(row: Pick<EnergiaDemandaRow, 'muestras'>): boolean {
  return (row.muestras ?? 0) >= ENERGIA_MIN_MUESTRAS_DIA
}

export function completeDemandaRows(
  rows: readonly EnergiaDemandaRow[],
): EnergiaDemandaRow[] {
  return rows.filter(isCompleteDemandaRow)
}

export function demandaRowIndex(
  rows: readonly EnergiaDemandaRow[],
): Map<string, EnergiaDemandaRow> {
  const index = new Map<string, EnergiaDemandaRow>()
  for (const row of rows) {
    index.set(`${row.fecha}:${row.region}`, row)
  }
  return index
}

export function demandaRowAt(
  index: Map<string, EnergiaDemandaRow>,
  fecha: string | null,
  regionId: number,
): EnergiaDemandaRow | null {
  if (!fecha) return null
  return index.get(`${fecha}:${regionId}`) ?? null
}

/** Previous complete dates strictly before `fecha`, newest first, up to `count`. */
export function previousCompleteFechas(
  fechas: readonly string[],
  fecha: string,
  count: number,
): string[] {
  const previous: string[] = []
  for (let i = fechas.length - 1; i >= 0 && previous.length < count; i--) {
    const candidate = fechas[i]
    if (candidate && candidate < fecha) previous.push(candidate)
  }
  return previous
}

export function meanEnergiaPrevios(
  index: Map<string, EnergiaDemandaRow>,
  fechas: readonly string[],
  fecha: string,
  regionId: number,
  window = 7,
): number | null {
  const previous = previousCompleteFechas(fechas, fecha, window)
  if (previous.length < window) return null
  const values: number[] = []
  for (const day of previous) {
    const energia = finiteNumber(demandaRowAt(index, day, regionId)?.energia)
    if (energia == null) return null
    values.push(energia)
  }
  const sum = values.reduce((acc, value) => acc + value, 0)
  return sum / values.length
}

export function energiaPerCapitaKwh(
  energiaGwh: number | null | undefined,
  poblacion: number | null | undefined,
): number | null {
  const energia = finiteNumber(energiaGwh)
  const habitantes = finiteNumber(poblacion)
  if (energia == null || habitantes == null || habitantes <= 0) return null
  return (energia * 1_000_000) / habitantes
}

export function energiaMapRegionId(geoId: string, scope: EnergiaMapScope): number | null {
  const table =
    scope === 'regiones' ? ENERGIA_GEO_TO_CAMMESA_REGION : ENERGIA_GEO_TO_PROVINCE_REGION
  return table[geoId] ?? null
}

export interface EnergiaMapUnit {
  geoId: string
  regionId: number | null
  row: EnergiaDemandaRow | null
  value: number | null
  energia: number | null
  demandaMaxima: number | null
  horaDemandaMaxima: string | null
  temperaturaMedia: number | null
  notes: string[]
}

export function energiaMapMetricValue(
  metric: EnergiaMapMetric,
  args: {
    row: EnergiaDemandaRow | null
    index: Map<string, EnergiaDemandaRow>
    fechas: readonly string[]
    fecha: string | null
    regionId: number | null
    poblacion: number | null
  },
): number | null {
  const { row, index, fechas, fecha, regionId, poblacion } = args
  if (!row || regionId == null || !fecha) return null
  if (metric === 'energia') return finiteNumber(row.energia)
  if (metric === 'pico') return finiteNumber(row.demandaMaxima)
  if (metric === 'perCapita') return energiaPerCapitaKwh(row.energia, poblacion)
  const current = finiteNumber(row.energia)
  const baseline = meanEnergiaPrevios(index, fechas, fecha, regionId)
  return pctDiff(current, baseline)
}

export function formatEnergiaMapValue(
  metric: EnergiaMapMetric,
  value: number | null | undefined,
): string {
  if (metric === 'energia') return formatGwh(value)
  if (metric === 'pico') return formatMw(value)
  if (metric === 'perCapita') return formatKwhHab(value)
  return formatSignedPct(value)
}

function energiaMapNotes(
  geoId: string,
  scope: EnergiaMapScope,
  metric: EnergiaMapMetric,
  hasValue: boolean,
): string[] {
  const notes: string[] = []
  if (geoId === ENERGIA_GEO_TDF && scope === 'provincias') {
    notes.push(ENERGIA_NOTE_TDF)
    return notes
  }
  if (geoId === ENERGIA_GEO_CABA) notes.push(ENERGIA_NOTE_GBA)
  if (geoId === ENERGIA_GEO_BUENOS_AIRES) notes.push(ENERGIA_NOTE_PBA)
  if (geoId === ENERGIA_GEO_TDF && scope === 'regiones') {
    notes.push('Color de la región Patagonia; la provincia no tiene serie propia')
  }
  if (metric === 'perCapita' && geoId === ENERGIA_GEO_CABA) {
    notes.push('Habitantes de CABA (Censo 2022); la energía es la de GBA')
  }
  if (metric === 'perCapita' && geoId === ENERGIA_GEO_BUENOS_AIRES) {
    notes.push(
      'Habitantes de toda la provincia (Censo 2022); la energía es el interior sin GBA',
    )
  }
  if (!hasValue && notes.length === 0) notes.push('sin datos')
  return notes
}

export function energiaMapUnits(args: {
  rows: readonly EnergiaDemandaRow[]
  fechas: readonly string[]
  fecha: string | null
  scope: EnergiaMapScope
  metric: EnergiaMapMetric
  poblacionByGeo: Record<string, number | null>
}): EnergiaMapUnit[] {
  const index = demandaRowIndex(args.rows)
  const geoIds = Object.keys(ENERGIA_GEO_TO_PROVINCE_REGION)
  return geoIds.map((geoId) => {
    const regionId = energiaMapRegionId(geoId, args.scope)
    const provincialMissing = args.scope === 'provincias' && geoId === ENERGIA_GEO_TDF
    const row =
      provincialMissing || regionId == null
        ? null
        : demandaRowAt(index, args.fecha, regionId)
    const value = energiaMapMetricValue(args.metric, {
      row,
      index,
      fechas: args.fechas,
      fecha: args.fecha,
      regionId: provincialMissing ? null : regionId,
      poblacion: args.poblacionByGeo[geoId] ?? null,
    })
    return {
      geoId,
      regionId,
      row,
      value,
      energia: finiteNumber(row?.energia),
      demandaMaxima: finiteNumber(row?.demandaMaxima),
      horaDemandaMaxima: row?.horaDemandaMaxima ?? null,
      temperaturaMedia: finiteNumber(row?.temperaturaMedia),
      notes: energiaMapNotes(geoId, args.scope, args.metric, value != null),
    }
  })
}

export function energiaMapValues(
  units: readonly EnergiaMapUnit[],
): Record<string, number | null> {
  const values: Record<string, number | null> = {}
  for (const unit of units) values[unit.geoId] = unit.value
  return values
}

export function energiaMapTooltipLines(unit: EnergiaMapUnit | undefined): string[] {
  if (!unit) return []
  const lines: string[] = []
  if (unit.row?.regionNombre) lines.push(unit.row.regionNombre)
  if (unit.demandaMaxima != null) {
    const hora = unit.horaDemandaMaxima ? ` · ${unit.horaDemandaMaxima}` : ''
    lines.push(`Pico ${formatMw(unit.demandaMaxima)}${hora}`)
  }
  if (unit.temperaturaMedia != null) {
    lines.push(`Temp. media ${formatTemp(unit.temperaturaMedia)}`)
  }
  if (unit.energia != null) lines.push(`Energía ${formatGwh(unit.energia)}`)
  lines.push(...unit.notes)
  return lines
}
