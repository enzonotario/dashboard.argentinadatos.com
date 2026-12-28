import { SERIES_API_URL, seriesGet, type SeriesPoint } from '@/services/api'
import {
  EPH_SOURCES,
  fetchEphPobrezaSeries,
  fetchEphTrabajoSeries,
} from '@/services/eph'
import type { EphPobrezaSeriePunto, EphTrabajoSeriePunto } from '@/types/eph'
import type { SeriesBundle, SeriesMeta, SeriesStats } from '@/types/sociedad'
import { SeriesPointSchema } from '@/types/sociedad'

const SERIES_BASE = 'https://apis.datos.gob.ar/series/api/series/'

export const SOCIEDAD_SERIES = {
  desempleo: '42.3_EPH_PUNTUATAL_0_M_30',
  actividad: '43.2_ECTAT_0_T_33',
  empleo: '44.2_ECTET_0_T_30',
  pobrezaPersonas: '64.2_POBLACION_NUA_0_0_34_74',
  pobrezaHogares: '63.2_HOGARES_PONUA_0_0_33_21',
  lineaPobreza: '150.1_LA_POBREZA_0_D_13',
  lineaIndigencia: '150.1_LA_INDICIA_0_D_16',
  poblacionAnual: '9.1_POB_2004_A_9',
  poblacionTrimestral: '9.2_P_2004_T_9',
  salarios: '149.1_TL_INDIIOS_OCTU_0_21',
  ripte: '158.1_REPTE_0_0_5',
  ipc: '148.3_INIVELNAL_DICI_M_26',
} as const

type SociedadSeriesKey = keyof typeof SOCIEDAD_SERIES

const META: Record<SociedadSeriesKey, Omit<SeriesMeta, 'id' | 'sourceUrl' | 'apiUrl'>> = {
  desempleo: {
    name: 'Desocupación',
    description: 'Tasa de desocupación total (EPH continua)',
    unit: '%',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  actividad: {
    name: 'Actividad',
    description: 'Tasa de actividad total (EPH continua)',
    unit: '%',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  empleo: {
    name: 'Empleo',
    description: 'Tasa de empleo total (EPH continua)',
    unit: '%',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  pobrezaPersonas: {
    name: 'Pobreza (personas)',
    description: 'Población bajo la línea de pobreza',
    unit: '%',
    frequency: 'Semestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  pobrezaHogares: {
    name: 'Pobreza (hogares)',
    description: 'Hogares bajo la línea de pobreza',
    unit: '%',
    frequency: 'Semestral',
    agency: 'datos.gob.ar',
    asRatio: true,
  },
  lineaPobreza: {
    name: 'Línea de pobreza',
    description: 'Canasta básica total por adulto equivalente (ARS)',
    unit: 'ARS',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  lineaIndigencia: {
    name: 'Línea de indigencia',
    description: 'Canasta básica alimentaria por adulto equivalente (ARS)',
    unit: 'ARS',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  poblacionAnual: {
    name: 'Población',
    description: 'Población de Argentina (estimación anual)',
    unit: 'hab.',
    frequency: 'Anual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  poblacionTrimestral: {
    name: 'Población (trimestral)',
    description: 'Población de Argentina (estimación trimestral)',
    unit: 'hab.',
    frequency: 'Trimestral',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  salarios: {
    name: 'Índice de salarios',
    description: 'Índice de salarios (base oct-2016)',
    unit: 'índice',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  ripte: {
    name: 'RIPTE',
    description: 'Remuneración Imponible Promedio de los Trabajadores Estables',
    unit: 'ARS',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
  ipc: {
    name: 'IPC nacional',
    description: 'Índice de Precios al Consumidor (base dic-2016)',
    unit: 'índice',
    frequency: 'Mensual',
    agency: 'datos.gob.ar',
    asRatio: false,
  },
}

function seriesApiUrl(id: string): string {
  return `${SERIES_BASE}?ids=${encodeURIComponent(id)}&sort=desc&limit=5000`
}

function buildMeta(key: SociedadSeriesKey): SeriesMeta {
  const base = META[key]
  const id = SOCIEDAD_SERIES[key]
  return {
    ...base,
    id,
    sourceUrl: 'https://www.indec.gob.ar/',
    apiUrl: seriesApiUrl(id),
  }
}

function validatePoints(points: SeriesPoint[]): SeriesPoint[] {
  return points.map((p) => SeriesPointSchema.parse(p))
}

export async function fetchSociedadSeries(key: SociedadSeriesKey): Promise<SeriesBundle> {
  const id = SOCIEDAD_SERIES[key]
  const { series } = await seriesGet([id])
  return {
    meta: buildMeta(key),
    points: validatePoints(series[0] ?? []),
  }
}

/** Finite numeric points only, ascending by date. */
export function numericPoints(points: SeriesPoint[]): Array<{ date: string; value: number }> {
  return points
    .filter((p): p is { date: string; value: number } => p.value != null && Number.isFinite(p.value))
    .slice()
}

export function computeSeriesStats(points: SeriesPoint[]): SeriesStats {
  const nums = numericPoints(points)
  if (nums.length === 0) {
    return {
      last: null,
      lastDate: null,
      previous: null,
      previousDate: null,
      delta: null,
      deltaPct: null,
      min: null,
      max: null,
      count: 0,
    }
  }
  const last = nums[nums.length - 1]!
  const previous = nums.length > 1 ? nums[nums.length - 2]! : null
  const values = nums.map((p) => p.value)
  const delta = previous ? last.value - previous.value : null
  const deltaPct =
    previous && previous.value !== 0 ? (last.value - previous.value) / Math.abs(previous.value) : null
  return {
    last: last.value,
    lastDate: last.date,
    previous: previous?.value ?? null,
    previousDate: previous?.date ?? null,
    delta,
    deltaPct,
    min: Math.min(...values),
    max: Math.max(...values),
    count: nums.length,
  }
}

/**
 * Real wage index = (índice salarios / IPC) for overlapping months.
 * Bases differ (oct-2016 vs dic-2016); useful for Δ%, not absolute level.
 */
export function computeSalarioReal(
  salarios: SeriesPoint[],
  ipc: SeriesPoint[],
): SeriesBundle {
  const ipcMap = new Map(
    numericPoints(ipc).map((p) => [p.date.slice(0, 7), p] as const),
  )
  const points: SeriesPoint[] = []
  for (const s of numericPoints(salarios)) {
    const ipcPoint = ipcMap.get(s.date.slice(0, 7))
    if (!ipcPoint || ipcPoint.value === 0) continue
    points.push({ date: s.date, value: (s.value / ipcPoint.value) * 100 })
  }
  return {
    meta: {
      id: 'salario-real-computado',
      name: 'Salario real (índice)',
      description: 'Índice de salarios / IPC × 100 (solapamiento mensual)',
      unit: 'índice',
      frequency: 'Mensual',
      agency: 'datos.gob.ar',
      sourceUrl: 'https://www.indec.gob.ar/',
      apiUrl: SERIES_API_URL,
      asRatio: false,
    },
    points,
  }
}

/** First quarter taken from the ArgentinaDatos EPH series (2016-T2). */
export const LABOR_SPLICE_DATE = '2016-04-01'
/** First semester taken from the ArgentinaDatos EPH series (2016-S2). */
export const POVERTY_SPLICE_DATE = '2016-07-01'
/** First semester of the period without official poverty figures (2007-S1). */
const POVERTY_GAP_START = '2007-01-01'
const EPH_TOTAL_ID = '00'

type SeriesSource = { name: string; url: string }

interface EphSplice<Row> {
  spliceDate: string
  source: SeriesSource
  load: () => Promise<Row[]>
  dateOf: (row: Row) => string
  /** Normalizes datos.gob.ar points before splicing or falling back to them. */
  normalizeLegacy?: (points: SeriesPoint[]) => SeriesPoint[]
}

/** Share one in-flight EPH download across the fetchers of the same dataset. */
function sharedEphTotal<Row extends { aglomeradoId: string }>(
  fetchRows: () => Promise<Row[]>,
): () => Promise<Row[]> {
  let pending: Promise<Row[]> | null = null
  return () => {
    pending ??= fetchRows()
      .then((rows) => rows.filter((row) => row.aglomeradoId === EPH_TOTAL_ID))
      .finally(() => {
        pending = null
      })
    return pending
  }
}

/** First day of the `index`-th period of the year. */
function periodStart(year: number, index: number, months: number): string {
  return `${year}-${String((index - 1) * months + 1).padStart(2, '0')}-01`
}

/** Drop floating-point noise (0.2689999999999999 → 0.269). */
function cleanRatio(value: number): number {
  return Number(value.toPrecision(12))
}

/**
 * datos.gob.ar dates poverty one semester late, so move every point back.
 * The 2007-S1 to 2016-S1 gap stays empty: the only value dated there is a
 * single-quarter reading, not a semester.
 */
function shiftPovertyHistory(points: SeriesPoint[]): SeriesPoint[] {
  return points.map((point) => {
    const year = Number(point.date.slice(0, 4))
    const secondHalf = Number(point.date.slice(5, 7)) >= 7
    const date = secondHalf ? periodStart(year, 1, 6) : periodStart(year - 1, 2, 6)
    const inGap = date >= POVERTY_GAP_START && date < POVERTY_SPLICE_DATE
    const value = inGap || point.value == null ? null : cleanRatio(point.value)
    return { date, value }
  })
}

const LABOR_SPLICE: EphSplice<EphTrabajoSeriePunto> = {
  spliceDate: LABOR_SPLICE_DATE,
  source: EPH_SOURCES.trabajoSeries,
  load: sharedEphTotal(fetchEphTrabajoSeries),
  dateOf: (row) => periodStart(row.anio, row.trimestre, 3),
}

const POVERTY_SPLICE: EphSplice<EphPobrezaSeriePunto> = {
  spliceDate: POVERTY_SPLICE_DATE,
  source: EPH_SOURCES.pobrezaSeries,
  load: sharedEphTotal(fetchEphPobrezaSeries),
  dateOf: (row) => periodStart(row.anio, row.semestre, 6),
  normalizeLegacy: shiftPovertyHistory,
}

const LABOR_FIELDS = {
  desempleo: 'desocupacion',
  actividad: 'actividad',
  empleo: 'empleo',
} as const satisfies Partial<Record<SociedadSeriesKey, keyof EphTrabajoSeriePunto>>

const POVERTY_FIELDS = {
  pobrezaPersonas: 'pobrezaPersonas',
  pobrezaHogares: 'pobrezaHogares',
} as const satisfies Partial<Record<SociedadSeriesKey, keyof EphPobrezaSeriePunto>>

async function fetchEphPoints<Row>(
  key: SociedadSeriesKey,
  splice: EphSplice<Row>,
  percentOf: (row: Row) => number | null,
): Promise<SeriesPoint[]> {
  const byDate = new Map<string, SeriesPoint>()
  for (const row of await splice.load()) {
    const date = splice.dateOf(row)
    if (date < splice.spliceDate) continue
    const percent = percentOf(row)
    byDate.set(date, {
      date,
      value:
        percent == null || !Number.isFinite(percent) ? null : cleanRatio(percent / 100),
    })
  }
  const points = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
  if (!points.some((point) => point.value != null)) {
    throw new Error(`Empty EPH series: ${key}`)
  }
  return validatePoints(points)
}

async function fetchLegacySeries<Row>(
  key: SociedadSeriesKey,
  splice: EphSplice<Row>,
): Promise<SeriesBundle> {
  const bundle = await fetchSociedadSeries(key)
  return splice.normalizeLegacy
    ? { ...bundle, points: splice.normalizeLegacy(bundle.points) }
    : bundle
}

/**
 * datos.gob.ar before `spliceDate` and ArgentinaDatos EPH from then on.
 * Falls back to whichever source is available.
 */
async function fetchSplicedSeries<Row>(
  key: SociedadSeriesKey,
  splice: EphSplice<Row>,
  percentOf: (row: Row) => number | null,
): Promise<SeriesBundle> {
  const [legacy, current] = await Promise.allSettled([
    fetchLegacySeries(key, splice),
    fetchEphPoints(key, splice, percentOf),
  ])
  if (current.status === 'rejected') {
    if (legacy.status === 'fulfilled') return legacy.value
    throw new Error(`No series available: ${key}`, { cause: current.reason })
  }
  const history =
    legacy.status === 'fulfilled'
      ? legacy.value.points.filter((point) => point.date < splice.spliceDate)
      : []
  return {
    meta: {
      ...buildMeta(key),
      agency: splice.source.name,
      apiUrl: splice.source.url,
    },
    points: [...history, ...current.value],
  }
}

function fetchLaborSeries(key: keyof typeof LABOR_FIELDS): Promise<SeriesBundle> {
  return fetchSplicedSeries(key, LABOR_SPLICE, (row) => row[LABOR_FIELDS[key]])
}

function fetchPovertySeries(key: keyof typeof POVERTY_FIELDS): Promise<SeriesBundle> {
  return fetchSplicedSeries(key, POVERTY_SPLICE, (row) => row[POVERTY_FIELDS[key]])
}

/** Source badges for the spliced bundles actually loaded. */
function splicedSources(
  fallback: SeriesSource,
  bundles: Array<SeriesBundle | undefined>,
): SeriesSource[] {
  const sources = new Map<string, SeriesSource>()
  for (const bundle of bundles) {
    if (bundle && !sources.has(bundle.meta.agency)) {
      sources.set(bundle.meta.agency, {
        name: bundle.meta.agency,
        url: bundle.meta.apiUrl,
      })
    }
  }
  return sources.size > 0 ? [...sources.values()] : [fallback]
}

export function laborSeriesSources(
  ...bundles: Array<SeriesBundle | undefined>
): SeriesSource[] {
  return splicedSources(LABOR_SPLICE.source, bundles)
}

export function povertySeriesSources(
  ...bundles: Array<SeriesBundle | undefined>
): SeriesSource[] {
  return splicedSources(POVERTY_SPLICE.source, bundles)
}

export async function fetchDesempleo(): Promise<SeriesBundle> {
  return fetchLaborSeries('desempleo')
}

export async function fetchActividad(): Promise<SeriesBundle> {
  return fetchLaborSeries('actividad')
}

export async function fetchEmpleo(): Promise<SeriesBundle> {
  return fetchLaborSeries('empleo')
}

export async function fetchPobrezaPersonas(): Promise<SeriesBundle> {
  return fetchPovertySeries('pobrezaPersonas')
}

export async function fetchPobrezaHogares(): Promise<SeriesBundle> {
  return fetchPovertySeries('pobrezaHogares')
}

export async function fetchLineaPobreza(): Promise<SeriesBundle> {
  return fetchSociedadSeries('lineaPobreza')
}

export async function fetchLineaIndigencia(): Promise<SeriesBundle> {
  return fetchSociedadSeries('lineaIndigencia')
}

export async function fetchPoblacion(mode: 'anual' | 'trimestral' = 'anual'): Promise<SeriesBundle> {
  return fetchSociedadSeries(mode === 'anual' ? 'poblacionAnual' : 'poblacionTrimestral')
}

export async function fetchSalarios(): Promise<SeriesBundle> {
  return fetchSociedadSeries('salarios')
}

export async function fetchRipte(): Promise<SeriesBundle> {
  return fetchSociedadSeries('ripte')
}

export async function fetchIpc(): Promise<SeriesBundle> {
  return fetchSociedadSeries('ipc')
}

export async function fetchSalarioReal(): Promise<SeriesBundle> {
  const [salarios, ipc] = await Promise.all([fetchSalarios(), fetchIpc()])
  return computeSalarioReal(salarios.points, ipc.points)
}

export function seriesToCsv(bundle: SeriesBundle): string {
  const header = 'fecha,valor'
  const rows = bundle.points.map((p) => `${p.date},${p.value ?? ''}`)
  return [header, ...rows].join('\n')
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export { SERIES_API_URL }
