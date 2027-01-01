/** Resolved OG card: drawn by `markup.ts` and read as text by `snapshot.ts`. */
import type { LabelGranularity } from '@/lib/date-granularity'

export type OgChangeTone = 'up' | 'down' | 'flat'

export type OgKind = 'ranking' | 'series' | 'multiSeries' | 'map' | 'tiles' | 'text'

export interface OgSparkPoint {
  date: string
  value: number
}

export interface OgBarItem {
  label: string
  value: number
  /** Optional formatted note (e.g. "+12,3%"). */
  note?: string
  /** Highlight bar (e.g. oficial / benchmark). */
  highlight?: boolean
  /** Tied for first place (drawn in a distinct color). */
  tied?: boolean
  /** Optional group label (e.g. Superávit / Déficit). */
  group?: string
  /** Full label when `label` is clipped to fit the image. */
  name?: string
  /** Exact table value when neither `note` nor `value` is the full figure. */
  detail?: string
}

export interface OgTable {
  caption: string
  columns: string[]
  rows: string[][]
}

export interface OgDumbbellItem {
  label: string
  left: number
  right: number
  note?: string
}

interface OgTileBase {
  label: string
  source?: string
}

export interface OgKpiTile extends OgTileBase {
  kind: 'kpi'
  valueText: string
  unit?: string
  changeText?: string
  changeTone?: OgChangeTone
  /** Absolute change next to percent (e.g. pb for riesgo país). */
  changeAbsText?: string
  /** Short context line under the value (wraps up to two lines). */
  caption?: string
}

export interface OgSparklineTile extends OgTileBase {
  kind: 'sparkline'
  valueText: string
  unit?: string
  changeText?: string
  changeTone?: OgChangeTone
  changeAbsText?: string
  points: OgSparkPoint[]
  stroke?: string
  /** Unit of the raw `points` when it differs from `unit`. */
  pointUnit?: string
}

export interface OgBarsTile extends OgTileBase {
  kind: 'bars'
  items: OgBarItem[]
  /** Axis unit hint shown in the header. */
  unit?: string
}

export interface OgDumbbellTile extends OgTileBase {
  kind: 'dumbbell'
  items: OgDumbbellItem[]
  leftName: string
  rightName: string
}

export type OgTile = OgKpiTile | OgSparklineTile | OgBarsTile | OgDumbbellTile

/** Declarative tile request in index-page specs. */
export type OgMetricId =
  | 'dolar-oficial'
  | 'dolar-blue'
  | 'dolar-mep'
  | 'dolar-ccl'
  | 'dolar-vs-oficial'
  | 'riesgo-pais'
  | 'inflacion-mensual'
  | 'inflacion-yoy'
  | 'reservas'
  | 'emae-yoy'
  | 'emae-nivel'
  | 'plazo-fijo-best'
  | 'billetera-best'
  | 'money-market-best'
  | 'letras-best-tem'
  | 'letras-median-tem'
  | 'letras-tem-bars'
  | 'al30d'
  | 'gd30d'
  | 'bono-cer-top'
  | 'ons-top'
  | 'cedear-top'
  | 'badlar'
  | 'tamar'
  | 'uva'
  | 'base-monetaria'
  | 'diputados-total'
  | 'senadores-total'
  | 'bloques-diputados'
  | 'bloques-senadores'
  | 'fiscal-primario'
  | 'desempleo'
  | 'pobreza'
  | 'poblacion'
  | 'provincias-top'
  | 'delitos-total'
  | 'datasets-count'
  | 'elecciones-ganador'
  | 'elecciones-candidato-1'
  | 'elecciones-candidato-2'
  | 'elecciones-candidato-3'

export type OgTileSpec =
  | { kind: 'kpi'; metric: OgMetricId }
  | { kind: 'sparkline'; metric: OgMetricId; points?: number }
  | { kind: 'bars'; metric: OgMetricId }
  | { kind: 'dumbbell'; metric: OgMetricId }

export type OgSeriesSelector =
  | 'inflacion-mensual'
  | 'inflacion-yoy'
  | 'riesgo-pais'
  | 'reservas'
  | 'emae-yoy'
  | 'dolar-oficial'
  | 'dolar-blue'
  | 'fiscal-primario'
  | 'desempleo'
  | 'pobreza'
  | 'poblacion'
  | 'confianza-gobierno'
  | 'rem-ipc'
  | 'badlar'
  | 'cer'
  | 'ipc-vm'
  | 'alimentos-vm'
  | 'salario-real'
  | 'canastas-cbt'
  | 'consumo-reales'
  | 'comercio-exterior-exportaciones'
  | 'exportaciones-provincias'
  | 'pbg-provincias'
  | 'ipi-manufacturero-yoy'
  | 'sipm-ipim-yoy'
  | 'dataset'

export type OgRankingSelector =
  | 'delitos-departamentos'
  | 'fiscal-surplus-deficit'
  | 'presupuesto-finalidades'
  | 'presupuesto-proyecto-finalidades'
  | 'gasto-nacional-provincias'
  | 'provincias-poblacion'
  | 'bloques-diputados'
  | 'bloques-senadores'
  | 'elecciones'
  | 'letras-tem'
  | 'balances-activo'
  | 'bonos-cer-tir'
  | 'ons-movers'
  | 'cedears-movers'
  | 'ahorro-tasas'
  | 'creditos-tna'
  | 'fci-tna'
  | 'datasets-count'
  | 'feriados'
  | 'bonos-usd'

export type OgMultiSeriesSelector = 'dolar-casas' | 'inflacion-dual' | 'monetario-tasas'

export type OgMapSelector =
  | 'provincias-poblacion'
  | 'fiscal-resultado'
  | 'delitos-provincias'
  | 'gasto-nacional'
  | 'censo-educacion'
  | 'censo-servicios'
  | 'censo-poblacion'
  | 'censo-trabajo'
  | 'eph-pobreza'

/** Pages whose card follows the page's own metric instead of a shared one. */
export type OgPageSelector =
  | 'mercado'
  | 'turismo'
  | 'rigi'
  | 'puestos-trabajo'
  | 'balanza-pagos'
  | 'balance-cambiario'
  | 'mercado-cambios'
  | 'energia'
  | 'depositos-prestamos'
  | 'tasas-activas'
  | 'agregados-monetarios'
  | 'balance-bcra'
  | 'votaciones'
  | 'elecciones-encuestas'
  | 'elecciones-resultados'
  | 'elecciones-provincia'
  | 'distribucion-ingreso'
  | 'clima'

/** One OG spec per page: kind + data selector. */
export type OgPageSpec =
  | { kind: 'text' }
  | { kind: 'page'; selector: OgPageSelector }
  | { kind: 'series'; selector: OgSeriesSelector; points?: number }
  | { kind: 'ranking'; selector: OgRankingSelector; top?: number }
  | { kind: 'multiSeries'; selector: OgMultiSeriesSelector; points?: number }
  | { kind: 'map'; selector: OgMapSelector }
  | { kind: 'tiles'; tiles: readonly OgTileSpec[] }

export interface OgKpiBlock {
  label: string
  valueText: string
  unit?: string
  changeText?: string
  changeTone?: OgChangeTone
  changeAbsText?: string
  /** What the change compares with (e.g. "interanual"). */
  changeLabel?: string
  caption?: string
}

export interface OgSeriesLine {
  label: string
  valueText: string
  unit?: string
  changeText?: string
  changeTone?: OgChangeTone
  changeLabel?: string
  points: OgSparkPoint[]
  stroke: string
  /** Unit of the raw `points` when it differs from `unit`. */
  pointUnit?: string
}

export interface OgMapRegion {
  id: string
  value: number | null
}

/** Only used by the text version of the page. */
export interface OgCardText {
  /** Replaces the table derived from the card. */
  table?: OgTable
  /** Date of the data when the card has no dated points. */
  dataDate?: string
  /** Caveat a reader needs to interpret the values. */
  note?: string
  /** Headline values of the page that do not fit in the image. */
  extraKpis?: OgKpiBlock[]
  /** Source of the values, when the card read others only to choose it. */
  endpoints?: string[]
}

export type OgCard = OgCardText &
  (
    | { kind: 'text' }
    | {
        kind: 'series'
        kpi: OgKpiBlock
        points: OgSparkPoint[]
        stroke: string
        periodLabel: string
        minText: string
        maxText: string
        pointUnit?: string
        /** Name of the series when the KPI label also names one period. */
        seriesLabel?: string
        period?: LabelGranularity
        formatPoint?: (value: number) => string
        /** Status of a point that is not final, e.g. "provisorio". */
        pointStatus?: (date: string) => string | null
      }
    | {
        kind: 'ranking'
        kpi?: OgKpiBlock
        items: OgBarItem[]
        caption?: string
        /** Unit of `items[].value`; the table then shows the plain number. */
        valueUnit?: string
        /** How many rows the ranking was cut from. */
        total?: number
      }
    | {
        kind: 'multiSeries'
        kpi?: OgKpiBlock
        series: OgSeriesLine[]
        periodLabel: string
        period?: LabelGranularity
      }
    | {
        kind: 'map'
        kpi?: OgKpiBlock
        regions: OgMapRegion[]
        items: OgBarItem[]
        palette: 'blues' | 'greenToRed' | 'deficitSurplus'
        caption?: string
        /** Unit of the province values. */
        valueUnit: string
        /** Undoes transformations made only for the color scale. */
        regionValue?: (value: number) => number
        /** What the province values are, when `caption` describes `items`. */
        regionsCaption?: string
        /** Set when provinces and `items` measure different things. */
        itemsCaption?: string
      }
    | { kind: 'tiles'; tiles: OgTile[] }
  )

export interface OgPageMeta {
  title: string
  section: string
  description: string
}

export interface OgRenderOptions {
  siteUrl: string
  accent: string
  buildDateLabel: string
}

export interface OgResolved {
  /** The route declares data, so a card without it is a failed fetch. */
  expectsData: boolean
  card: OgCard
}
