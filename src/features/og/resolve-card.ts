import {
  formatMonthYear,
  labelFromFrequency,
  type LabelGranularity,
} from '@/lib/date-granularity'
import { formatDate, formatCompact, formatNumber, formatChange, formatCurrency, formatUsdTrade } from '@/lib/format'
import {
  clipLabel,
  clippedLabel,
  minMaxText,
  periodLabel,
  seriesChange,
  toneFromChange,
} from '@/features/og/card-helpers'
import { memoFetch } from '@/features/og/cache'
import {
  datasetRanking,
  datasetSeriesKey,
  datasetTable,
  rowsLabel,
} from '@/features/og/dataset-cards'
import { resolvePageSelector } from '@/features/og/resolve-pages'
import { specForRoute } from '@/features/og/og-specs'
import { resolveMetric, resolveTilesForRoute } from '@/features/og/resolve'
import type {
  OgBarItem,
  OgCard,
  OgChangeTone,
  OgKpiBlock,
  OgMapSelector,
  OgMetricId,
  OgMultiSeriesSelector,
  OgPageSpec,
  OgRankingSelector,
  OgResolved,
  OgSeriesLine,
  OgSeriesSelector,
  OgSparkPoint,
  OgTile,
} from '@/features/og/types'
import { getDataset, listDatasets } from '@/features/datasets/catalog'
import { lastChange } from '@/features/overview/lib/overview-stats'
import {
  formatMillones,
  latestClosedYear,
  provinceShortName,
} from '@/features/territorio/lib/ejecucion-provincial'
import {
  bestPlazoFijo,
  fetchCuentasRemuneradasArs,
  fetchFciComparatasas,
  fetchPlazoFijo,
  moneyMarketArsFunds,
  toCuentaRemuneradaArsRows,
  toPlazoFijoRows,
} from '@/services/ahorro'
import {
  BCRA_MONETARIA_VARS,
  fetchArgBonds,
  fetchArgCedears,
  fetchArgCorp,
  fetchBcraMonetariaRecent,
  fetchBonosCer,
  fetchDolarCasa,
  fetchDolaresActual,
  fetchLetras,
  filterBonosUsdMep,
  filterCedears,
  filterOns,
  lastDolar,
  mergeDolarHistoryWithLive,
  quoteMovers,
  toLetraRows,
} from '@/services/economia'
import {
  fetchCer,
  fetchEjecucionAnio,
  fetchEjecucionIndex,
} from '@/services/ejecucion-provincial'
import {
  fetchPresupuestoEjecucion,
  fetchPresupuestoFinalidad,
  fetchPresupuestoProvinciasAnio,
  fetchPresupuestoProvinciasIndex,
  fetchPresupuestoProyecto,
  fetchPresupuestoProyectoFinalidad,
} from '@/services/presupuesto'
import {
  finalidadTotal,
  finalidadYear,
  formatShare,
  latestClosedEjecucion,
  latestClosedYearFromList,
  provinceShortName as gastoProvinceShortName,
} from '@/features/gobierno/lib/presupuesto'
import {
  leyAprobadaLabel,
  tramiteTexto,
} from '@/features/gobierno/lib/presupuesto-proyecto'
import { formatMillionScale } from '@/lib/format'
import {
  formatMonto,
  formatMontoCorto,
  rankingBalances,
} from '@/features/economia/lib/balances-empresas'
import { fetchBalancesUltimos } from '@/services/balances-empresas'
import { fetchFeriados } from '@/services/feriados'
import { fetchPrestamosPersonales, toPrestamoPersonalRows } from '@/services/finanzas'
import { fetchDepartamentosIndice } from '@/services/geo'
import { fetchConfianzaGobierno } from '@/services/gobierno'
import { fetchRemUltimo, REM_IPC_INDICADOR, remSerie, remValue } from '@/services/rem'
import { fetchIpcSeries } from '@/services/ipc'
import { fetchSalarios } from '@/services/salarios'
import { fetchComercioExteriorPaisesAnual } from '@/services/comercio-exterior'
import { fetchComercioExteriorProvinciasAnual } from '@/services/comercio-exterior-provincias'
import { fetchActividadProvinciasVab } from '@/services/actividad-provincias'
import { fetchActividadIpiManufacturero } from '@/services/actividad-ipi'
import { fetchSipm } from '@/services/precios-mayoristas'
import { fetchCanastas } from '@/services/canastas'
import { fetchConsumoVentas } from '@/services/consumo'
import { constantIndexSeries, formatSignedPct, ventasYoY } from '@/features/economia/lib/consumo'
import { annualNationalSeries, anioFecha } from '@/features/economia/lib/comercio-exterior'
import {
  anioFecha as provinciaAnioFecha,
  nationalAnnualSeries,
} from '@/features/economia/lib/exportaciones-provincias'
import {
  anioFecha as pbgAnioFecha,
  formatYearLabel as formatPbgYearLabel,
  nationalIndexSeries,
  nationalVab,
} from '@/features/economia/lib/pbg-provincias'
import { periodoToFecha } from '@/features/economia/lib/ipc'
import {
  ipcNacionalPorPeriodo,
  resolveBasePeriodo,
  serieSalarioReal,
} from '@/features/economia/lib/salario-real'
import {
  fetchDelitosDepartamentosAnio,
  fetchDelitosDepartamentosIndex,
  fetchDelitosProvinciasAnio,
  fetchDelitosProvinciasIndex,
} from '@/services/seguridad'
import { buildRanking, fetchProvinciasConPoblacion } from '@/services/territorio'
import { fetchCensoEducacion } from '@/services/censo-educacion'
import {
  categoryCount,
  categoryPercent,
  formatEducacionPercent,
  orderedCategorias,
  resolveCategoryId,
} from '@/features/territorio/lib/censo-educacion'
import { fetchCensoServicios } from '@/services/censo-servicios'
import {
  coberturaPercent,
  formatServiciosPercent,
  indicadorCount,
} from '@/features/territorio/lib/censo-servicios'
import { fetchCensoPoblacion } from '@/services/censo-poblacion'
import {
  crecimientoPercent,
  formatCrecimientoPercent,
} from '@/features/territorio/lib/censo-poblacion'
import { fetchCensoTrabajo } from '@/services/censo-trabajo'
import {
  desocupacionPercent,
  formatTrabajoPercent,
} from '@/features/territorio/lib/censo-trabajo'
import { fetchEphPobreza } from '@/services/eph'
import {
  formatEphPercent,
  formatPeriodo,
  provinciaPromedioDesdeAglomerados,
  totalUnidad,
} from '@/features/territorio/lib/eph-mapa'
import type { Data912Quote, DolarCasa } from '@/types/economia'

const TEXT: OgCard = { kind: 'text' }

function kpiFromTile(tile: OgTile): OgKpiBlock | undefined {
  if (tile.kind !== 'kpi' && tile.kind !== 'sparkline') return undefined
  return {
    label: tile.label,
    valueText: tile.valueText,
    unit: tile.unit,
    changeText: tile.changeText,
    changeTone: tile.changeTone,
    changeAbsText: tile.changeAbsText,
    caption: tile.kind === 'kpi' ? tile.caption : undefined,
  }
}

function seriesFromTile(
  tile: OgTile,
  format: (n: number) => string = (n) => formatNumber(n),
  period?: LabelGranularity,
): OgCard | null {
  if (tile.kind === 'sparkline' && tile.points.length >= 2) {
    const mm = minMaxText(tile.points, format)
    return {
      kind: 'series',
      kpi: kpiFromTile(tile)!,
      points: tile.points,
      stroke: tile.stroke ?? '#2563eb',
      periodLabel: periodLabel(tile.points, period),
      pointUnit: tile.pointUnit,
      period,
      ...mm,
    }
  }
  if (tile.kind === 'kpi') {
    return {
      kind: 'ranking',
      kpi: kpiFromTile(tile),
      items: [
        {
          label: tile.label,
          value: 1,
          note: tile.unit ? `${tile.valueText} ${tile.unit}` : tile.valueText,
        },
      ],
      caption: tile.caption,
    }
  }
  return null
}

/** In a falling market even the best movers can be negative. */
function moversLabel(movers: readonly { pct_change: number }[]): string {
  return movers.every((mover) => mover.pct_change > 0)
    ? 'mayores subas de la última rueda'
    : 'mejores variaciones de la última rueda'
}

export function cedearsCard(raw: Data912Quote[], top: number): OgCard | null {
  const movers = quoteMovers(filterCedears(raw, 'ARS'), top).gainers
  if (!movers.length) return null
  return {
    kind: 'ranking',
    kpi: {
      label: `CEDEAR · ${movers[0]!.symbol}`,
      valueText: formatNumber(movers[0]!.c),
      changeText: formatChange(movers[0]!.pct_change, {
        asPercent: true,
        asRatio: false,
      }),
      changeTone: toneFromChange(movers[0]!.pct_change),
      changeLabel: 'diaria',
    },
    items: movers.map((m) => ({
      label: m.symbol,
      value: m.pct_change,
      note: `${formatNumber(m.pct_change)}%`,
    })),
    caption: `CEDEARs · ${moversLabel(movers)}`,
    valueUnit: '% diario',
  }
}

function rankingFromBars(
  tile: OgTile,
  kpi?: OgKpiBlock,
  caption?: string,
): OgCard | null {
  if (tile.kind !== 'bars' || !tile.items.length) return null
  return {
    kind: 'ranking',
    kpi,
    items: tile.items,
    caption: caption ?? tile.label,
    valueUnit: tile.unit,
  }
}

const SERIES_METRIC: Record<
  Exclude<
    OgSeriesSelector,
    | 'confianza-gobierno'
    | 'rem-ipc'
    | 'cer'
    | 'dataset'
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
  >,
  OgMetricId
> = {
  'inflacion-mensual': 'inflacion-mensual',
  'inflacion-yoy': 'inflacion-yoy',
  'riesgo-pais': 'riesgo-pais',
  reservas: 'reservas',
  'emae-yoy': 'emae-yoy',
  'dolar-oficial': 'dolar-oficial',
  'dolar-blue': 'dolar-blue',
  'fiscal-primario': 'fiscal-primario',
  desempleo: 'desempleo',
  pobreza: 'pobreza',
  poblacion: 'poblacion',
  badlar: 'badlar',
}

/** Declared period of the OG series that are not daily. */
const SERIES_PERIOD: Partial<Record<OgSeriesSelector, LabelGranularity>> = {
  'inflacion-mensual': 'month',
  'inflacion-yoy': 'month',
  'emae-yoy': 'month',
  'fiscal-primario': 'month',
  desempleo: 'quarter',
  pobreza: 'semester',
  poblacion: 'year',
}

async function resolveSeriesSelector(
  selector: OgSeriesSelector,
  points: number,
  route: string,
): Promise<OgCard | null> {
  if (selector === 'dataset') {
    const id = route.split('/')[2]
    return id ? resolveDatasetSeries(decodeURIComponent(id), points) : null
  }
  if (selector === 'confianza-gobierno') return resolveConfianza(points)
  if (selector === 'rem-ipc') return resolveRemIpc(points)
  if (selector === 'cer') return resolveCer(points)
  if (selector === 'ipc-vm') return resolveIpcVm(points)
  if (selector === 'alimentos-vm') return resolveAlimentosVm(points)
  if (selector === 'salario-real') return resolveSalarioReal(points)
  if (selector === 'canastas-cbt') return resolveCanastasCbt(points)
  if (selector === 'consumo-reales') return resolveConsumoReales(points)
  if (selector === 'comercio-exterior-exportaciones') {
    return resolveComercioExteriorExportaciones(points)
  }
  if (selector === 'exportaciones-provincias') {
    return resolveExportacionesProvincias(points)
  }
  if (selector === 'pbg-provincias') {
    return resolvePbgProvincias(points)
  }
  if (selector === 'ipi-manufacturero-yoy') {
    return resolveIpiManufactureroYoy(points)
  }
  if (selector === 'sipm-ipim-yoy') {
    return resolveSipmIpimYoy(points)
  }

  const metric = SERIES_METRIC[selector]
  const tile = await resolveMetric(metric, 'sparkline', points)
  if (!tile) return null
  const format =
    selector === 'reservas'
      ? (n: number) => formatNumber(n, { maximumFractionDigits: 0 })
      : selector === 'poblacion' || selector === 'fiscal-primario'
        ? formatCompact
        : (n: number) => formatNumber(n)
  const period = SERIES_PERIOD[selector]
  const card = seriesFromTile(tile, format, period)
  if (
    card?.kind === 'series' &&
    (selector === 'desempleo' || selector === 'pobreza') &&
    card.kpi.changeText &&
    !card.kpi.changeText.includes('pp')
  ) {
    card.kpi.changeText = `${card.kpi.changeText} pp`
  }
  return card
}

async function resolveConfianza(n: number): Promise<OgCard | null> {
  const series = await memoFetch('confianza-gobierno', () => fetchConfianzaGobierno())
  if (!series?.length) return null
  const last = series[series.length - 1]!
  const pts = series.slice(-n).map((p) => ({ date: p.fecha, value: p.valor }))
  if (pts.length < 2) return null
  const ch = seriesChange(
    series.map((p) => p.valor),
    'delta',
  )
  const mm = minMaxText(pts, (v) => formatNumber(v))
  return {
    kind: 'series',
    kpi: {
      label: 'Confianza en el gobierno',
      valueText: formatNumber(last.valor),
      changeText: ch.text,
      changeTone: ch.tone,
    },
    points: pts,
    stroke: '#a855f7',
    periodLabel: periodLabel(pts, 'month'),
    period: 'month',
    pointUnit: 'índice, de 0 a 5',
    ...mm,
  }
}

async function resolveRemIpc(n: number): Promise<OgCard | null> {
  const rows = await memoFetch('rem-ultimo', () => fetchRemUltimo())
  if (!rows?.length) return null
  const path = remSerie(rows, REM_IPC_INDICADOR, 'mensual')
  const pts: OgSparkPoint[] = []
  for (const row of path) {
    const value = remValue(row)
    if (value == null) continue
    pts.push({ date: row.periodoDesde || row.fecha || row.periodo, value })
  }
  const sliced = pts.slice(0, Math.max(n, 8))
  if (sliced.length < 2) {
    const latest = path.at(-1)
    const value = latest ? remValue(latest) : null
    if (value == null) return null
    return {
      kind: 'ranking',
      kpi: {
        label: 'REM · IPC mensual',
        valueText: formatNumber(value),
        unit: '%',
      },
      items: [],
    }
  }
  const last = sliced[sliced.length - 1]!
  const mm = minMaxText(sliced, (v) => formatNumber(v))
  return {
    kind: 'series',
    kpi: {
      label: 'Expectativa IPC',
      valueText: formatNumber(last.value),
      unit: '%',
      caption: 'Mediana REM',
    },
    points: sliced,
    stroke: '#d97706',
    periodLabel: `REM · ${periodLabel(sliced, 'month')}`,
    period: 'month',
    seriesLabel: 'Inflación mensual esperada, mediana del REM',
    dataDate: '',
    note: `Son proyecciones hasta ${formatMonthYear(last.date)}, no datos observados. El valor destacado es el más lejano.`,
    ...mm,
  }
}

async function resolveCer(n: number): Promise<OgCard | null> {
  const series = await memoFetch('cer-ad', () => fetchCer())
  if (!series?.length) return null
  const pts = series.slice(-n).map((p) => ({ date: p.fecha, value: p.valor }))
  if (pts.length < 2) return null
  const last = pts[pts.length - 1]!
  const ch = seriesChange(
    series.map((p) => p.valor),
    'pct',
  )
  const mm = minMaxText(pts, (v) => formatNumber(v))
  return {
    kind: 'series',
    kpi: {
      label: 'CER',
      valueText: formatNumber(last.value),
      changeText: ch.text,
      changeTone: ch.tone,
    },
    points: pts,
    stroke: '#0ea5e9',
    periodLabel: periodLabel(pts),
    ...mm,
  }
}

async function dolarPoints(casa: DolarCasa, n: number): Promise<OgSeriesLine | null> {
  const [history, liveAll] = await Promise.all([
    memoFetch(`dolar-casa:${casa}`, () => fetchDolarCasa(casa)),
    memoFetch('dolares-actual', () => fetchDolaresActual()),
  ])
  if (!history) return null
  const live = liveAll?.find((q) => q.casa === casa) ?? null
  const series = mergeDolarHistoryWithLive(history, live)
  const last = lastDolar(series)
  if (!last) return null
  const points = series
    .slice(-n)
    .map((p) => ({ date: p.fechaActualizacion ?? p.fecha, value: p.venta }))
  if (points.length < 2) return null
  const change = lastChange(
    series.map((p) => p.venta),
    'pct',
  )
  const labels: Record<string, string> = {
    oficial: 'Oficial',
    blue: 'Blue',
    bolsa: 'MEP',
    contadoconliqui: 'CCL',
  }
  const strokes: Record<string, string> = {
    oficial: '#2563eb',
    blue: '#d97706',
    bolsa: '#059669',
    contadoconliqui: '#7c3aed',
  }
  return {
    label: labels[casa] ?? casa,
    valueText: formatNumber(last.venta),
    unit: 'ARS',
    changeText:
      change == null
        ? undefined
        : formatChange(change, { asPercent: true, asRatio: false }),
    changeTone: toneFromChange(change),
    points,
    stroke: strokes[casa] ?? '#2563eb',
  }
}

async function resolveIpcVm(n: number): Promise<OgCard | null> {
  const series = await memoFetch('ipc-series', () => fetchIpcSeries(), 45_000)
  if (!series?.length) return null
  const points = series
    .filter(
      (row) =>
        row.regionId === 'nacional' &&
        row.aperturaId === 'ipc-0' &&
        row.vm != null &&
        Number.isFinite(row.vm),
    )
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .slice(-n)
    .map((row) => ({ date: periodoToFecha(row.periodo), value: row.vm! }))
  if (points.length < 2) return null
  const last = points[points.length - 1]!
  const change = lastChange(
    points.map((p) => p.value),
    'delta',
  )
  return {
    kind: 'series',
    kpi: {
      label: 'IPC mensual',
      valueText: formatNumber(last.value),
      unit: '%',
      changeText:
        change == null ? undefined : formatChange(change, { asPercent: false }),
      changeTone: change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    },
    points,
    stroke: '#8b5cf6',
    periodLabel: periodLabel(points, 'month'),
    period: 'month',
    ...minMaxText(points, (v) => formatNumber(v)),
  }
}

async function resolveAlimentosVm(n: number): Promise<OgCard | null> {
  const series = await memoFetch('ipc-series', () => fetchIpcSeries(), 45_000)
  if (!series?.length) return null
  const points = series
    .filter(
      (row) =>
        row.regionId === 'nacional' &&
        row.aperturaId === 'coicop-argentina-2019-01' &&
        row.vm != null &&
        Number.isFinite(row.vm),
    )
    .sort((a, b) => a.periodo.localeCompare(b.periodo))
    .slice(-n)
    .map((row) => ({ date: periodoToFecha(row.periodo), value: row.vm! }))
  if (points.length < 2) return null
  const last = points[points.length - 1]!
  const change = lastChange(
    points.map((p) => p.value),
    'delta',
  )
  return {
    kind: 'series',
    kpi: {
      label: 'Alimentos y bebidas',
      valueText: formatNumber(last.value),
      unit: '%',
      changeText:
        change == null ? undefined : formatChange(change, { asPercent: false }),
      changeTone: change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    },
    points,
    stroke: '#16a34a',
    periodLabel: periodLabel(points, 'month'),
    period: 'month',
    ...minMaxText(points, (v) => formatNumber(v)),
  }
}

async function resolveCanastasCbt(n: number): Promise<OgCard | null> {
  const rows = await memoFetch('canastas', () => fetchCanastas(), 45_000)
  if (!rows?.length) return null
  const series = [...rows].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const points = series.slice(-n).map((row) => ({ date: row.fecha, value: row.cbt }))
  if (points.length < 2) return null
  const last = series[series.length - 1]!
  const prev = series[series.length - 2]
  const change =
    prev && prev.cbt !== 0 ? (last.cbt - prev.cbt) / Math.abs(prev.cbt) : null
  return {
    kind: 'series',
    kpi: {
      label: 'CBT adulto equivalente',
      valueText: formatCurrency(last.cbt),
      changeText:
        change == null ? undefined : formatChange(change, { asPercent: true }),
      changeTone:
        change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    },
    points,
    stroke: '#d97706',
    periodLabel: periodLabel(points, 'month'),
    period: 'month',
    pointUnit: 'pesos por adulto equivalente',
    ...minMaxText(points, (v) => formatCurrency(v)),
  }
}

async function resolveConsumoReales(n: number): Promise<OgCard | null> {
  const rows = await memoFetch('consumo-ventas', () => fetchConsumoVentas(), 45_000)
  if (!rows?.length) return null
  const series = constantIndexSeries(rows)
  const points = series.slice(-n).map((row) => ({ date: row.fecha, value: row.value }))
  if (points.length < 2) return null
  const last = series[series.length - 1]!
  const yoy = ventasYoY(rows, 'ventasConstantes')
  return {
    kind: 'series',
    kpi: {
      label: 'Ventas reales de supermercados',
      valueText: formatNumber(last.value),
      unit: 'índice 2017=100',
      changeText: yoy == null ? undefined : formatSignedPct(yoy),
      changeTone: yoy == null ? 'flat' : yoy > 0 ? 'up' : yoy < 0 ? 'down' : 'flat',
      changeLabel: 'interanual',
      caption: formatMonthYear(last.fecha),
    },
    points,
    stroke: '#2563eb',
    periodLabel: periodLabel(points, 'month'),
    period: 'month',
    ...minMaxText(points, (v) => formatNumber(v)),
  }
}

async function resolveIpiManufactureroYoy(n: number): Promise<OgCard | null> {
  const rows = await memoFetch(
    'actividad-ipi-manufacturero',
    () => fetchActividadIpiManufacturero(),
    45_000,
  )
  if (!rows?.length) return null
  const withYoy = rows.filter((row) => row.variacionInteranual != null)
  const points = withYoy.slice(-n).map((row) => ({
    date: row.fecha.length === 7 ? `${row.fecha}-01` : row.fecha,
    value: row.variacionInteranual as number,
  }))
  if (points.length < 2) return null
  const last = withYoy[withYoy.length - 1]!
  const yoy = last.variacionInteranual
  return {
    kind: 'series',
    kpi: {
      label: `IPI manufacturero · ${formatMonthYear(last.fecha)}`,
      valueText: yoy == null ? '—' : formatSignedPct(yoy),
      changeText: yoy == null ? undefined : formatSignedPct(yoy),
      changeTone: yoy == null ? 'flat' : yoy > 0 ? 'up' : yoy < 0 ? 'down' : 'flat',
      caption: 'Variación interanual',
    },
    points,
    stroke: '#0f766e',
    periodLabel: periodLabel(points, 'month'),
    period: 'month',
    pointUnit: '% interanual',
    seriesLabel: 'IPI manufacturero',
    ...minMaxText(points, (v) => formatSignedPct(v)),
  }
}

async function resolveSipmIpimYoy(n: number): Promise<OgCard | null> {
  const rows = await memoFetch('finanzas-sipm', () => fetchSipm(), 45_000)
  if (!rows?.length) return null
  const withYoy = rows.filter(
    (row) => row.indice === 'ipim' && row.variacionInteranual != null,
  )
  const points = withYoy.slice(-n).map((row) => ({
    date: row.fecha.length === 7 ? `${row.fecha}-01` : row.fecha,
    value: row.variacionInteranual as number,
  }))
  if (points.length < 2) return null
  const last = withYoy[withYoy.length - 1]!
  const yoy = last.variacionInteranual
  return {
    kind: 'series',
    kpi: {
      label: `IPIM · ${formatMonthYear(last.fecha)}`,
      valueText: yoy == null ? '—' : formatSignedPct(yoy),
      changeText: yoy == null ? undefined : formatSignedPct(yoy),
      changeTone: yoy == null ? 'flat' : yoy > 0 ? 'up' : yoy < 0 ? 'down' : 'flat',
      caption: 'Variación interanual',
    },
    points,
    stroke: '#0f766e',
    periodLabel: periodLabel(points, 'month'),
    period: 'month',
    pointUnit: '% interanual',
    seriesLabel: 'Precios mayoristas (IPIM)',
    ...minMaxText(points, (v) => formatSignedPct(v)),
  }
}

async function resolvePbgProvincias(n: number): Promise<OgCard | null> {
  const rows = await memoFetch(
    'actividad-provincias-vab',
    () => fetchActividadProvinciasVab(),
    45_000,
  )
  if (!rows?.length) return null
  const series = nationalIndexSeries(rows)
  const points = series.slice(-n).map((row) => ({
    date: pbgAnioFecha(row.anio),
    value: row.value,
  }))
  if (points.length < 2) return null
  const last = series[series.length - 1]!
  const national = nationalVab(rows, last.anio)
  const yoy = national?.variacion
  const change = yoy == null ? null : yoy / 100
  return {
    kind: 'series',
    kpi: {
      label: `Valor agregado · ${formatPbgYearLabel(last.anio, last.estado)}`,
      valueText: `${last.value.toLocaleString('es-AR', { maximumFractionDigits: 1 })} (2004=100)`,
      changeText: change == null ? undefined : formatChange(change, { asPercent: true }),
      changeTone:
        change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    },
    points,
    stroke: '#0f766e',
    periodLabel: periodLabel(points, 'year'),
    period: 'year',
    pointUnit: 'índice 2004=100',
    seriesLabel: 'Valor agregado bruto de las provincias',
    ...minMaxText(points, (v) =>
      v.toLocaleString('es-AR', { maximumFractionDigits: 1 }),
    ),
  }
}

async function resolveExportacionesProvincias(n: number): Promise<OgCard | null> {
  const rows = await memoFetch(
    'comercio-exterior-provincias-anual',
    () => fetchComercioExteriorProvinciasAnual(),
    45_000,
  )
  if (!rows?.length) return null
  const series = nationalAnnualSeries(rows)
  const points = series.slice(-n).map((row) => ({
    date: provinciaAnioFecha(row.anio),
    value: row.total,
  }))
  if (points.length < 2) return null
  const last = series[series.length - 1]!
  const prev = series[series.length - 2]
  const change =
    prev && prev.total !== 0
      ? (last.total - prev.total) / Math.abs(prev.total)
      : null
  return {
    kind: 'series',
    kpi: {
      label: `Exportaciones · ${last.anio}${last.provisorio ? ' (provisorio)' : ''}`,
      valueText: formatUsdTrade(last.total),
      changeText:
        change == null ? undefined : formatChange(change, { asPercent: true }),
      changeTone:
        change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    },
    points,
    stroke: '#2563eb',
    periodLabel: periodLabel(points, 'year'),
    period: 'year',
    pointUnit: 'USD',
    seriesLabel: 'Exportaciones',
    ...minMaxText(points, (v) => formatUsdTrade(v)),
  }
}

async function resolveComercioExteriorExportaciones(n: number): Promise<OgCard | null> {
  const rows = await memoFetch(
    'comercio-exterior-paises-anual',
    () => fetchComercioExteriorPaisesAnual(),
    45_000,
  )
  if (!rows?.length) return null
  const series = annualNationalSeries(rows).filter((row) => !row.parcial)
  const points = series.slice(-n).map((row) => ({
    date: anioFecha(row.anio),
    value: row.exportaciones,
  }))
  if (points.length < 2) return null
  const last = series[series.length - 1]!
  const prev = series[series.length - 2]
  const change =
    prev && prev.exportaciones !== 0
      ? (last.exportaciones - prev.exportaciones) / Math.abs(prev.exportaciones)
      : null
  return {
    kind: 'series',
    kpi: {
      label: `Exportaciones · ${last.anio}`,
      valueText: formatUsdTrade(last.exportaciones),
      changeText:
        change == null ? undefined : formatChange(change, { asPercent: true }),
      changeTone:
        change == null ? 'flat' : change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    },
    points,
    stroke: '#2563eb',
    periodLabel: periodLabel(points, 'year'),
    period: 'year',
    pointUnit: 'USD',
    seriesLabel: 'Exportaciones',
    ...minMaxText(points, (v) => formatUsdTrade(v)),
  }
}

async function resolveSalarioReal(n: number): Promise<OgCard | null> {
  const [salarios, ipc] = await Promise.all([
    memoFetch('salarios', () => fetchSalarios()),
    memoFetch('ipc-series', () => fetchIpcSeries(), 45_000),
  ])
  if (!salarios?.series.length || !ipc?.length) return null
  const ipcByPeriodo = ipcNacionalPorPeriodo(ipc)
  const base = resolveBasePeriodo(undefined, salarios.series, ipcByPeriodo)
  if (!base) return null
  const real = serieSalarioReal({
    salarios: salarios.series,
    ipcByPeriodo,
    sector: 'total',
    basePeriodo: base,
  })
  const points = real.slice(-n).map((p) => ({
    date: periodoToFecha(p.periodo),
    value: p.realRebased,
  }))
  if (points.length < 2) return null
  const last = real[real.length - 1]!
  return {
    kind: 'series',
    kpi: {
      label: 'Salario real',
      valueText: formatNumber(last.realRebased),
      changeText:
        last.realVia == null
          ? undefined
          : formatChange(last.realVia, { asPercent: true, asRatio: false }),
      changeTone:
        last.realVia == null
          ? 'flat'
          : last.realVia > 0
            ? 'up'
            : last.realVia < 0
              ? 'down'
              : 'flat',
      changeLabel: 'interanual',
      caption: `Base ${base} = 100`,
    },
    points,
    stroke: '#0f766e',
    periodLabel: periodLabel(points, 'month'),
    period: 'month',
    ...minMaxText(points, (v) => formatNumber(v)),
  }
}

async function resolveMultiSeries(
  selector: OgMultiSeriesSelector,
  n: number,
): Promise<OgCard | null> {
  if (selector === 'dolar-casas') {
    const lines = (
      await Promise.all([
        dolarPoints('oficial', n),
        dolarPoints('blue', n),
        dolarPoints('bolsa', n),
      ])
    ).filter((s): s is OgSeriesLine => s != null)
    if (lines.length < 2) return null
    return {
      kind: 'multiSeries',
      series: lines,
      periodLabel: periodLabel(lines[0]!.points),
    }
  }

  if (selector === 'inflacion-dual') {
    const [mensual, yoy] = await Promise.all([
      resolveMetric('inflacion-mensual', 'sparkline', n),
      resolveMetric('inflacion-yoy', 'sparkline', n),
    ])
    const series: OgSeriesLine[] = []
    for (const tile of [mensual, yoy]) {
      if (tile?.kind !== 'sparkline') continue
      series.push({
        label: tile.label,
        valueText: tile.valueText,
        unit: tile.unit,
        changeText: tile.changeText,
        changeTone: tile.changeTone,
        points: tile.points,
        pointUnit: tile.pointUnit,
        stroke: tile.stroke ?? '#8b5cf6',
      })
    }
    if (!series.length) return null
    if (series.length === 1) {
      return seriesFromTile(
        mensual?.kind === 'sparkline' ? mensual : yoy!,
        undefined,
        'month',
      )
    }
    return {
      kind: 'multiSeries',
      kpi: mensual ? kpiFromTile(mensual) : undefined,
      series,
      periodLabel: periodLabel(series[0]!.points, 'month'),
      period: 'month',
    }
  }

  const keys = ['badlar', 'tamar', 'depositos30d'] as const
  const lines: OgSeriesLine[] = []
  for (const key of keys) {
    const meta = BCRA_MONETARIA_VARS[key]
    const series = await memoFetch(`bcra:${key}`, () =>
      fetchBcraMonetariaRecent(meta.id, 1),
    )
    if (!series?.length) continue
    const last = series[series.length - 1]!
    const pts = series.slice(-n).map((p) => ({ date: p.fecha, value: p.valor }))
    if (pts.length < 2) continue
    const ch = seriesChange(
      series.map((p) => p.valor),
      'delta',
    )
    lines.push({
      label: meta.shortLabel,
      valueText: formatNumber(last.valor),
      unit: '%',
      changeText: ch.text,
      changeTone: ch.tone,
      points: pts,
      stroke: key === 'badlar' ? '#2563eb' : key === 'tamar' ? '#059669' : '#d97706',
    })
  }
  if (lines.length < 2) return null
  return {
    kind: 'multiSeries',
    series: lines.slice(0, 3),
    periodLabel: periodLabel(lines[0]!.points),
  }
}

async function resolveDelitosRanking(top: number): Promise<OgCard | null> {
  const index = await memoFetch('delitos-index', () => fetchDelitosDepartamentosIndex())
  if (!index) return null
  const [year, names] = await Promise.all([
    memoFetch(`delitos-deptos-${index.ultimoAnio}`, () =>
      fetchDelitosDepartamentosAnio(index.ultimoAnio),
    ),
    memoFetch('geo-deptos-indice', () => fetchDepartamentosIndice()),
  ])
  if (!year) return null
  const byId = new Map((names?.departamentos ?? []).map((d) => [d.id, d]))
  const ranked = [...year.unidades].sort((a, b) => b.total.hechos - a.total.hechos)
  const items: OgBarItem[] = ranked.slice(0, top).map((row) => {
    const meta = byId.get(row.id)
    const label = meta
      ? meta.provinciaNombre && meta.provinciaNombre !== meta.nombre
        ? `${meta.nombre} · ${meta.provinciaNombre}`
        : meta.nombre
      : row.id
    return {
      ...clippedLabel(label, 28),
      value: row.total.hechos,
      note: formatNumber(row.total.hechos, { maximumFractionDigits: 0 }),
    }
  })
  if (!items.length) return null

  let changeText: string | undefined
  let changeTone: OgChangeTone = 'flat'
  const prevYear = index.anios.filter((y) => y < index.ultimoAnio).at(-1)
  if (prevYear != null && year.totales) {
    const prev = await memoFetch(`delitos-deptos-${prevYear}`, () =>
      fetchDelitosDepartamentosAnio(prevYear),
    )
    if (prev?.totales?.hechos) {
      const pct =
        ((year.totales.hechos - prev.totales.hechos) / prev.totales.hechos) * 100
      changeText = formatChange(pct, { asPercent: true, asRatio: false })
      changeTone = toneFromChange(pct, true)
    }
  }

  return {
    kind: 'ranking',
    kpi: {
      label: `Hechos ${year.anio}`,
      valueText: formatCompact(
        year.totales?.hechos ?? ranked.reduce((a, r) => a + r.total.hechos, 0),
      ),
      unit: 'hechos',
      changeText,
      changeTone,
      changeLabel: 'respecto del año anterior',
    },
    items,
    caption: 'Top departamentos · todos los delitos',
    valueUnit: 'hechos',
    total: ranked.length,
    dataDate: String(year.anio),
  }
}

async function loadGastoNacionalYear() {
  const index = await memoFetch('presupuesto-prov-index', () =>
    fetchPresupuestoProvinciasIndex(),
  )
  if (!index?.anios.length) return null
  const years = await Promise.all(
    index.anios
      .slice(-3)
      .map((anio) =>
        memoFetch(`presupuesto-provs-${anio}`, () =>
          fetchPresupuestoProvinciasAnio(anio),
        ),
      ),
  )
  const loaded = years.filter((year): year is NonNullable<typeof year> => year != null)
  const closed = latestClosedYearFromList(loaded)
  return loaded.find((year) => year.anio === closed) ?? loaded.at(-1) ?? null
}

async function loadFiscalYear() {
  const index = await memoFetch('ejecucion-index', () => fetchEjecucionIndex())
  if (!index?.anios.length) return null
  const years = await Promise.all(
    index.anios
      .slice(-3)
      .map((anio) => memoFetch(`ejecucion-${anio}`, () => fetchEjecucionAnio(anio))),
  )
  const loaded = years.filter((y): y is NonNullable<typeof y> => y != null)
  const closed = latestClosedYear(loaded)
  return loaded.find((y) => y.anio === closed) ?? loaded.at(-1) ?? null
}

function fiscalRows(year: NonNullable<Awaited<ReturnType<typeof loadFiscalYear>>>) {
  return year.provincias
    .filter(
      (p) => p.resultadoFinanciero != null && Number.isFinite(p.resultadoFinanciero),
    )
    .map((p) => ({
      id: p.id,
      nombre: provinceShortName(p.id, p.nombre),
      value: p.resultadoFinanciero!,
    }))
}

async function resolveFiscalRanking(): Promise<OgCard | null> {
  const year = await loadFiscalYear()
  if (!year) return null
  const rows = fiscalRows(year).sort((a, b) => b.value - a.value)
  if (rows.length < 2) return null
  const surplus = rows.filter((r) => r.value > 0).slice(0, 3)
  const deficit = [...rows]
    .reverse()
    .filter((r) => r.value < 0)
    .slice(0, 3)
  const items: OgBarItem[] = [
    ...surplus.map((r) => ({
      label: r.nombre,
      value: r.value,
      note: formatMillones(r.value),
      group: 'Superávit',
      highlight: true,
    })),
    ...deficit.map((r) => ({
      label: r.nombre,
      value: r.value,
      note: formatMillones(r.value),
      group: 'Déficit',
    })),
  ]
  const best = surplus[0] ?? rows[0]!
  return {
    kind: 'ranking',
    kpi: {
      label: `Mayor resultado financiero ${year.anio}`,
      valueText: formatMillones(best.value),
      caption: best.nombre,
    },
    items,
    caption: 'Top 3 superávit · top 3 déficit · millones de pesos',
    valueUnit: 'millones de pesos',
    dataDate: String(year.anio),
  }
}

async function resolveProvinciasRanking(top: number): Promise<OgCard | null> {
  const rows = await memoFetch('provincias-poblacion', () =>
    fetchProvinciasConPoblacion(),
  )
  if (!rows) return null
  const ranking = buildRanking(rows).filter((r) => r.poblacion != null)
  if (!ranking.length) return null
  const topRow = ranking[0]!
  return {
    kind: 'ranking',
    kpi: {
      label: topRow.nombre,
      valueText: formatCompact(topRow.poblacion!),
      unit: 'hab.',
    },
    items: ranking.slice(0, top).map((r) => ({
      label: provinceShortName(r.id, r.nombre),
      value: r.poblacion!,
      note: formatCompact(r.poblacion!),
    })),
    caption: 'Población provincial',
    valueUnit: 'habitantes',
    total: ranking.length,
  }
}

async function resolveRankingSelector(
  selector: OgRankingSelector,
  top: number,
): Promise<OgCard | null> {
  switch (selector) {
    case 'delitos-departamentos':
      return resolveDelitosRanking(top)
    case 'fiscal-surplus-deficit':
      return resolveFiscalRanking()
    case 'provincias-poblacion':
      return resolveProvinciasRanking(top)
    case 'bloques-diputados': {
      const tile = await resolveMetric('bloques-diputados', 'bars')
      const kpiTile = await resolveMetric('diputados-total', 'kpi')
      return tile
        ? rankingFromBars(tile, kpiTile ? kpiFromTile(kpiTile) : undefined)
        : null
    }
    case 'bloques-senadores': {
      const tile = await resolveMetric('bloques-senadores', 'bars')
      const kpiTile = await resolveMetric('senadores-total', 'kpi')
      return tile
        ? rankingFromBars(tile, kpiTile ? kpiFromTile(kpiTile) : undefined)
        : null
    }
    case 'elecciones': {
      const tile = await resolveMetric('elecciones-ganador', 'bars')
      const card = tile ? rankingFromBars(tile) : null
      return card
        ? {
            ...card,
            note: 'Son probabilidades implícitas en los precios de Polymarket, un mercado de predicción. No son una encuesta.',
          }
        : null
    }
    case 'letras-tem': {
      const raw = await memoFetch('letras', () => fetchLetras())
      if (!raw) return null
      const rows = toLetraRows(raw).sort((a, b) => b.temPorcentaje - a.temPorcentaje)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `Mejor TEM · ${rows[0]!.ticker}`,
          valueText: formatNumber(rows[0]!.temPorcentaje),
          unit: '%',
        },
        items: rows.slice(0, top).map((r) => ({
          label: r.ticker,
          value: r.temPorcentaje,
          note: `${formatNumber(r.temPorcentaje)}%`,
        })),
        caption: 'Letras · TEM',
        valueUnit: '% TEM',
        total: rows.length,
      }
    }
    case 'balances-activo': {
      const rows = await memoFetch('balances-ultimos', () => fetchBalancesUltimos())
      if (!rows) return null
      const { items } = rankingBalances(rows, {
        metrica: 'activo',
        grupo: 'todas',
        limite: top,
      })
      const first = items[0]
      if (!first) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `Mayor activo · ${clipLabel(first.row.nombre, 28)}`,
          valueText: formatMonto(first.valor, first.row.moneda),
        },
        items: items.map(({ row, valor }) => ({
          ...clippedLabel(row.nombre, 24),
          value: valor,
          note: formatMontoCorto(valor, row.moneda),
          detail: `${formatNumber(valor, { maximumFractionDigits: 0 })} ${row.moneda}`,
        })),
        caption: 'Activo según el último balance ante la CNV · B = billones de pesos',
      }
    }
    case 'bonos-cer-tir': {
      const data = await memoFetch('bonos-cer', () => fetchBonosCer())
      if (!data?.bonos.length) return null
      const rows = [...data.bonos]
        .filter((b) => Number.isFinite(b.tirPorcentaje))
        .sort((a, b) => b.tirPorcentaje - a.tirPorcentaje)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `CER · ${rows[0]!.ticker}`,
          valueText: formatNumber(rows[0]!.tirPorcentaje),
          unit: '% TIR',
        },
        items: rows.slice(0, top).map((b) => ({
          label: b.ticker,
          value: b.tirPorcentaje,
          note: `${formatNumber(b.tirPorcentaje)}%`,
        })),
        caption: 'Bonos CER · TIR',
        valueUnit: '% TIR',
        total: rows.length,
      }
    }
    case 'ons-movers': {
      const raw = await memoFetch('arg-corp', () => fetchArgCorp())
      if (!raw) return null
      const movers = quoteMovers(filterOns(raw, 'D'), top).gainers
      if (!movers.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `ON · ${movers[0]!.symbol}`,
          valueText: formatNumber(movers[0]!.c),
          changeText: formatChange(movers[0]!.pct_change, {
            asPercent: true,
            asRatio: false,
          }),
          changeTone: toneFromChange(movers[0]!.pct_change),
          changeLabel: 'diaria',
        },
        items: movers.map((m) => ({
          label: m.symbol,
          value: m.pct_change,
          note: `${formatNumber(m.pct_change)}%`,
        })),
        caption: `ONs · ${moversLabel(movers)}`,
        valueUnit: '% diario',
      }
    }
    case 'cedears-movers': {
      const raw = await memoFetch('arg-cedears', () => fetchArgCedears())
      if (!raw) return null
      return cedearsCard(raw, top)
    }
    case 'bonos-usd': {
      const quotes = await memoFetch('arg-bonds', () => fetchArgBonds())
      if (!quotes) return null
      const rows = filterBonosUsdMep(quotes).sort((a, b) => b.last - a.last)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: rows[0]!.ticker,
          valueText: formatNumber(rows[0]!.last),
          unit: 'USD',
          changeText: formatChange(rows[0]!.pctChange, {
            asPercent: true,
            asRatio: false,
          }),
          changeTone: toneFromChange(rows[0]!.pctChange),
          changeLabel: 'diaria',
        },
        items: rows.slice(0, top).map((b) => ({
          label: b.ticker,
          value: b.last,
          note: formatNumber(b.last),
        })),
        caption: 'Bonos USD · precio MEP',
        valueUnit: 'USD',
        total: rows.length,
      }
    }
    case 'ahorro-tasas': {
      const [pf, cuentas, fci] = await Promise.all([
        memoFetch('plazo-fijo', () => fetchPlazoFijo()),
        memoFetch('cuentas-remuneradas-ars', () => fetchCuentasRemuneradasArs()),
        memoFetch('fci-comparatasas', () => fetchFciComparatasas()),
      ])
      const items: OgBarItem[] = []
      if (pf) {
        const rows = toPlazoFijoRows(pf)
          .map((r) => ({ label: r.entidad, value: r.tnaClientes ?? r.tnaBest }))
          .filter((r): r is { label: string; value: number } => r.value != null)
          .sort((a, b) => b.value - a.value)
        for (const row of rows.slice(0, 2)) {
          items.push({
            ...clippedLabel(`PF · ${row.label}`, 22),
            value: row.value,
            note: `${formatNumber(row.value)}%`,
          })
        }
      }
      if (cuentas) {
        const rows = toCuentaRemuneradaArsRows(cuentas).sort(
          (a, b) => b.tnaPercent - a.tnaPercent,
        )
        for (const row of rows.slice(0, 2)) {
          items.push({
            ...clippedLabel(row.nombre, 22),
            value: row.tnaPercent,
            note: `${formatNumber(row.tnaPercent)}%`,
          })
        }
      }
      if (fci) {
        const best = moneyMarketArsFunds(fci)
          .map((f) => ({ nombre: f.nombre, tna: f.rendimientos?.tnaEstimada ?? null }))
          .filter((f): f is { nombre: string; tna: number } => f.tna != null)
          .sort((a, b) => b.tna - a.tna)[0]
        if (best) {
          items.push({
            ...clippedLabel(`MM · ${best.nombre}`, 22),
            value: best.tna,
            note: `${formatNumber(best.tna)}%`,
          })
        }
      }
      if (!items.length) return null
      const bestPf = pf ? bestPlazoFijo(toPlazoFijoRows(pf)) : null
      const tna = bestPf?.tnaClientes ?? bestPf?.tnaBest
      return {
        kind: 'ranking',
        kpi:
          tna != null
            ? { label: 'Mejor plazo fijo', valueText: formatNumber(tna), unit: '% TNA' }
            : undefined,
        items: items.slice(0, top),
        caption: 'Mejores tasas publicadas · TNA',
        valueUnit: '% TNA',
        note: 'PF: plazo fijo. MM: fondo money market. El resto son cuentas remuneradas.',
      }
    }
    case 'creditos-tna': {
      const raw = await memoFetch('prestamos-personales', () =>
        fetchPrestamosPersonales(),
      )
      if (!raw) return null
      const rows = toPrestamoPersonalRows(raw).filter((r) => r.tnaPercent != null)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: rows[0]!.entidad,
          valueText: formatNumber(rows[0]!.tnaPercent!),
          unit: '% TNA',
        },
        items: rows.slice(0, top).map((r) => ({
          ...clippedLabel(r.entidad, 22),
          value: r.tnaPercent!,
          note: `${formatNumber(r.tnaPercent!)}%`,
        })),
        caption: 'Préstamos personales · menor TNA',
        valueUnit: '% TNA',
        total: rows.length,
      }
    }
    case 'fci-tna': {
      const fci = await memoFetch('fci-comparatasas', () => fetchFciComparatasas())
      if (!fci) return null
      const rows = moneyMarketArsFunds(fci)
        .map((f) => ({ nombre: f.nombre, tna: f.rendimientos?.tnaEstimada ?? null }))
        .filter((f): f is { nombre: string; tna: number } => f.tna != null)
        .sort((a, b) => b.tna - a.tna)
      if (!rows.length) return null
      return {
        kind: 'ranking',
        kpi: {
          label: 'Mejor money market',
          valueText: formatNumber(rows[0]!.tna),
          unit: '% TNA',
        },
        items: rows.slice(0, top).map((r) => ({
          ...clippedLabel(r.nombre, 24),
          value: r.tna,
          note: `${formatNumber(r.tna)}%`,
        })),
        caption: 'FCI money market · TNA estimada',
        valueUnit: '% TNA',
        total: rows.length,
      }
    }
    case 'datasets-count': {
      const datasets = listDatasets()
      const counts = new Map<string, number>()
      for (const d of datasets) counts.set(d.category, (counts.get(d.category) ?? 0) + 1)
      return {
        kind: 'ranking',
        kpi: {
          label: 'Datasets',
          valueText: formatNumber(datasets.length, { maximumFractionDigits: 0 }),
        },
        items: [...counts.entries()].map(([label, value]) => ({
          label,
          value,
          note: String(value),
        })),
        caption: 'Catálogo por categoría',
        valueUnit: 'conjuntos de datos',
      }
    }
    case 'feriados': {
      const year = new Date().getFullYear()
      const items = await memoFetch(`feriados-${year}`, () => fetchFeriados(year))
      if (!items?.length) return null
      const today = new Date().toISOString().slice(0, 10)
      const upcoming = items.filter((f) => f.fecha >= today).slice(0, top)
      const shown = upcoming.length ? upcoming : items.slice(0, top)
      return {
        kind: 'ranking',
        kpi: {
          label: upcoming.length ? 'Próximo feriado' : `Feriados ${year}`,
          valueText: upcoming.length
            ? formatDate(shown[0]!.fecha, 'dd/MM')
            : String(items.length),
          caption: upcoming.length ? shown[0]!.nombre : undefined,
        },
        items: shown.map((f, i) => ({
          ...clippedLabel(f.nombre, 26),
          value: shown.length - i,
          note: formatDate(f.fecha, 'dd/MM'),
          detail: formatDate(f.fecha),
        })),
        caption: `Calendario ${year}`,
        table: {
          caption: `Feriados de ${year}`,
          columns: ['Fecha', 'Nombre', 'Tipo'],
          rows: items.map((f) => [formatDate(f.fecha), f.nombre, f.tipo]),
        },
      }
    }
    case 'presupuesto-finalidades': {
      const [ejecucion, finalidad] = await Promise.all([
        memoFetch('presupuesto-ejecucion', () => fetchPresupuestoEjecucion()),
        memoFetch('presupuesto-finalidad', () => fetchPresupuestoFinalidad()),
      ])
      const closed = latestClosedEjecucion(ejecucion ?? undefined)
      if (!finalidad || !closed) return null
      const year = finalidadYear(finalidad, closed.anio)
      if (!year) return null
      const total = finalidadTotal(year)
      if (total == null || total <= 0) return null
      const ranked = [...year.finalidades].sort((a, b) => b.devengado - a.devengado)
      const items = ranked.slice(0, top).map((item) => ({
        label: item.nombre,
        value: (item.devengado / total) * 100,
        note: formatShare((item.devengado / total) * 100),
      }))
      if (items.length === 0) return null
      const social = ranked.find((item) => item.id === 3)
      return {
        kind: 'ranking',
        kpi: {
          label: `Devengado ${closed.anio}`,
          valueText: formatMillionScale(closed.creditoDevengado),
          unit: 'ARS',
          caption:
            social != null
              ? `Servicios sociales ${formatShare((social.devengado / total) * 100)}`
              : undefined,
        },
        items,
        caption: `Participación del gasto por finalidad · ${closed.anio}`,
        valueUnit: '% del gasto',
        total: ranked.length,
        dataDate: String(closed.anio),
      }
    }
    case 'presupuesto-proyecto-finalidades': {
      const [proyecto, finalidad] = await Promise.all([
        memoFetch('presupuesto-proyecto', () => fetchPresupuestoProyecto()),
        memoFetch('presupuesto-proyecto-finalidad', () =>
          fetchPresupuestoProyectoFinalidad(),
        ),
      ])
      const latest = proyecto?.totales.at(-1)
      if (!finalidad || !latest) return null
      const year = finalidad.serie.find((row) => row.anio === latest.anio)
      if (!year) return null
      const total = year.finalidades.reduce((sum, item) => sum + item.credito, 0)
      if (total <= 0) return null
      const ranked = [...year.finalidades].sort((a, b) => b.credito - a.credito)
      const items = ranked.slice(0, top).map((item) => ({
        label: item.nombre,
        value: (item.credito / total) * 100,
        note: formatShare((item.credito / total) * 100),
      }))
      if (items.length === 0) return null
      return {
        kind: 'ranking',
        kpi: {
          label: `Proyecto ${latest.anio}`,
          valueText: formatMillionScale(latest.gastoTotal),
          unit: 'ARS',
          caption:
            latest.leyAprobada == null
              ? leyAprobadaLabel(latest.leyAprobada, tramiteTexto(latest))
              : undefined,
        },
        items,
        caption: `Participación del gasto por finalidad · proyecto ${latest.anio}`,
        valueUnit: '% del gasto',
        total: ranked.length,
        dataDate: `proyecto ${latest.anio}`,
      }
    }
    case 'gasto-nacional-provincias': {
      const year = await loadGastoNacionalYear()
      if (!year) return null
      const ranked = [...year.provincias].sort((a, b) => b.devengado - a.devengado)
      const items = ranked.slice(0, top).map((row) => ({
        label: gastoProvinceShortName(row.id, row.nombre),
        value: row.devengado,
        note: formatMillionScale(row.devengado),
      }))
      if (items.length === 0) return null
      const topRow = ranked[0]
      return {
        kind: 'ranking',
        kpi: topRow
          ? {
              label: gastoProvinceShortName(topRow.id, topRow.nombre),
              valueText: formatMillionScale(topRow.devengado),
              unit: 'ARS',
              caption: `Devengado ${year.anio}`,
            }
          : undefined,
        items,
        caption: `Devengado ${year.anio} · millones de pesos`,
        valueUnit: 'millones de pesos',
        total: ranked.length,
        dataDate: String(year.anio),
      }
    }
    default:
      return null
  }
}

async function resolveMapSelector(selector: OgMapSelector): Promise<OgCard | null> {
  if (selector === 'provincias-poblacion') {
    const ranking = await resolveProvinciasRanking(5)
    const rows = await memoFetch('provincias-poblacion', () =>
      fetchProvinciasConPoblacion(),
    )
    if (!ranking || ranking.kind !== 'ranking' || !rows) return ranking
    return {
      kind: 'map',
      kpi: ranking.kpi,
      items: ranking.items,
      caption: ranking.caption,
      palette: 'blues',
      valueUnit: 'habitantes',
      regions: rows.map((r) => ({ id: r.id, value: r.poblacion })),
    }
  }

  if (selector === 'fiscal-resultado') {
    const ranking = await resolveFiscalRanking()
    const year = await loadFiscalYear()
    if (!ranking || ranking.kind !== 'ranking' || !year) return ranking
    return {
      kind: 'map',
      kpi: ranking.kpi,
      items: ranking.items,
      caption: ranking.caption,
      palette: 'deficitSurplus',
      valueUnit: 'millones de pesos',
      regionsCaption: `Resultado financiero ${year.anio}`,
      dataDate: ranking.dataDate,
      regions: year.provincias.map((p) => ({
        id: p.id,
        value: p.resultadoFinanciero,
      })),
    }
  }

  if (selector === 'censo-educacion') {
    const data = await memoFetch('censo-educacion-2022-25', () =>
      fetchCensoEducacion('25'),
    )
    if (!data) return null
    const categorias = orderedCategorias(data.categorias)
    const categoryId = resolveCategoryId(categorias, undefined)
    const category = categorias.find((item) => item.id === categoryId)
    if (!category) return null
    const ranked = [...data.provincias]
      .map((row) => ({
        row,
        value: categoryPercent(categoryCount(row.categorias, category.id), row.total),
      }))
      .filter((item) => item.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    const nacional = categoryPercent(
      categoryCount(data.pais.categorias, category.id),
      data.pais.total,
    )
    return {
      kind: 'map',
      kpi: {
        label: 'Promedio país',
        valueText: formatEducacionPercent(nacional),
      },
      palette: 'blues',
      regions: data.provincias.map((row) => ({
        id: row.id,
        value: categoryPercent(categoryCount(row.categorias, category.id), row.total),
      })),
      items: ranked.slice(0, 5).map((item) => ({
        label: provinceShortName(item.row.id, item.row.nombre),
        value: item.value ?? 0,
        note: formatEducacionPercent(item.value),
      })),
      caption: `${category.nombre} · 25 años y más · Censo 2022`,
      valueUnit: '% de la población',
      dataDate: 'Censo 2022',
    }
  }

  if (selector === 'censo-servicios') {
    const data = await memoFetch('censo-servicios-2022', () => fetchCensoServicios())
    if (!data) return null
    const ranked = [...data.provincias]
      .map((row) => ({
        row,
        value: coberturaPercent(indicadorCount(row.indicadores, 'cloacas'), row.total),
      }))
      .filter((item) => item.value != null)
      .sort((a, b) => (a.value ?? 0) - (b.value ?? 0))
    const nacional = coberturaPercent(
      indicadorCount(data.pais.indicadores, 'cloacas'),
      data.pais.total,
    )
    return {
      kind: 'map',
      kpi: {
        label: 'Promedio país',
        valueText: formatServiciosPercent(nacional),
      },
      palette: 'blues',
      regions: data.provincias.map((row) => {
        const coverage = coberturaPercent(
          indicadorCount(row.indicadores, 'cloacas'),
          row.total,
        )
        return {
          id: row.id,
          // Invert so darker blues mark lower sewer coverage on the OG map.
          value: coverage == null ? null : 100 - coverage,
        }
      }),
      items: ranked.slice(0, 5).map((item) => ({
        label: provinceShortName(item.row.id, item.row.nombre),
        value: item.value ?? 0,
        note: formatServiciosPercent(item.value),
      })),
      caption: 'Hogares con cloacas · Censo 2022 · menor cobertura primero',
      valueUnit: '% de los hogares',
      regionsCaption: 'Hogares con cloacas · Censo 2022',
      regionValue: (value) => 100 - value,
      dataDate: 'Censo 2022',
      note: 'En el mapa, un color más oscuro indica menor cobertura.',
    }
  }

  if (selector === 'censo-poblacion') {
    const data = await memoFetch('censo-poblacion-2022', () => fetchCensoPoblacion())
    if (!data) return null
    const ranked = [...data.provincias]
      .map((row) => ({
        row,
        value: crecimientoPercent(row.poblacion, row.poblacion2010),
      }))
      .filter((item) => item.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    const nacional = crecimientoPercent(data.pais.poblacion, data.pais.poblacion2010)
    return {
      kind: 'map',
      kpi: {
        label: 'Crecimiento país',
        valueText: formatCrecimientoPercent(nacional),
        caption:
          data.pais.poblacion != null
            ? `${formatCompact(data.pais.poblacion)} hab.`
            : undefined,
      },
      palette: 'deficitSurplus',
      regions: data.provincias.map((row) => ({
        id: row.id,
        value: crecimientoPercent(row.poblacion, row.poblacion2010),
      })),
      items: ranked.slice(0, 5).map((item) => ({
        label: provinceShortName(item.row.id, item.row.nombre),
        value: item.value ?? 0,
        note: formatCrecimientoPercent(item.value),
      })),
      caption: 'Crecimiento 2010–2022 · Censo 2022 y Censo 2010',
      valueUnit: '% de crecimiento',
      dataDate: 'Censo 2022',
    }
  }

  if (selector === 'censo-trabajo') {
    const data = await memoFetch('censo-trabajo-2022', () => fetchCensoTrabajo())
    if (!data) return null
    const ranked = [...data.provincias]
      .map((row) => ({
        row,
        value: desocupacionPercent(row.actividad.ocupados, row.actividad.desocupados),
      }))
      .filter((item) => item.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    const nacional = desocupacionPercent(
      data.pais.actividad.ocupados,
      data.pais.actividad.desocupados,
    )
    return {
      kind: 'map',
      kpi: {
        label: 'Desocupación país',
        valueText: formatTrabajoPercent(nacional),
      },
      palette: 'greenToRed',
      regions: data.provincias.map((row) => ({
        id: row.id,
        value: desocupacionPercent(row.actividad.ocupados, row.actividad.desocupados),
      })),
      items: ranked.slice(0, 5).map((item) => ({
        label: provinceShortName(item.row.id, item.row.nombre),
        value: item.value ?? 0,
        note: formatTrabajoPercent(item.value),
      })),
      caption: 'Desocupación · Censo 2022 · 14 años y más',
      valueUnit: '% de desocupación',
      dataDate: 'Censo 2022',
    }
  }

  if (selector === 'eph-pobreza') {
    const data = await memoFetch('eph-pobreza', () => fetchEphPobreza())
    if (!data) return null
    const aglomerados = data.aglomerados.filter((row) => row.tipo === 'aglomerado')
    if (aglomerados.length < 2) return null
    const ranked = [...aglomerados]
      .map((row) => ({ row, value: row.ultimo.pobrezaPersonas }))
      .filter((item) => item.value != null)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
    const total = totalUnidad(data.aglomerados)
    return {
      kind: 'map',
      kpi: {
        label: 'Pobreza 31 aglomerados',
        valueText: formatEphPercent(total?.ultimo.pobrezaPersonas ?? null),
        caption: total ? formatPeriodo(total.ultimo.periodo) : undefined,
      },
      palette: 'greenToRed',
      regions: provinciaPromedioDesdeAglomerados(
        aglomerados.map((row) => ({
          tipo: row.tipo,
          provinciaId: row.provinciaId,
          departamentos: row.departamentos,
          value: row.ultimo.pobrezaPersonas,
        })),
      ),
      items: ranked.slice(0, 5).map((item) => ({
        label: item.row.nombre,
        value: item.value ?? 0,
        note: formatEphPercent(item.value),
      })),
      caption: `Pobreza (personas) · EPH ${total ? formatPeriodo(total.ultimo.periodo) : ''}`.trim(),
      valueUnit: '% de las personas',
      itemsCaption: `Aglomerados con mayor pobreza: primeros 5 de ${ranked.length}`,
      dataDate: total ? formatPeriodo(total.ultimo.periodo) : undefined,
      note: 'El valor de cada provincia es el promedio simple de sus aglomerados urbanos relevados, no una medición provincial.',
    }
  }

  if (selector === 'gasto-nacional') {
    const year = await loadGastoNacionalYear()
    const ranking = await resolveRankingSelector(
      'gasto-nacional-provincias',
      5,
    )
    if (!year) return ranking
    const regions = year.provincias
      .filter((row) => Number.isFinite(row.devengado))
      .map((row) => ({ id: row.id, value: row.devengado }))
    if (regions.length === 0) return ranking
    return {
      kind: 'map',
      kpi: ranking?.kind === 'ranking' ? ranking.kpi : undefined,
      items: ranking?.kind === 'ranking' ? ranking.items : [],
      caption: ranking?.kind === 'ranking' ? ranking.caption : `Devengado ${year.anio}`,
      palette: 'blues',
      valueUnit: 'millones de pesos',
      dataDate: String(year.anio),
      regions,
    }
  }

  const index = await memoFetch('delitos-prov-index', () => fetchDelitosProvinciasIndex())
  if (!index) return resolveDelitosRanking(5)
  const year = await memoFetch(`delitos-provs-${index.ultimoAnio}`, () =>
    fetchDelitosProvinciasAnio(index.ultimoAnio),
  )
  if (!year) return resolveDelitosRanking(5)
  const ranked = [...year.unidades].sort((a, b) => b.total.hechos - a.total.hechos)
  const names = await memoFetch('provincias-poblacion', () =>
    fetchProvinciasConPoblacion(),
  )
  const nameById = new Map((names ?? []).map((p) => [p.id, p.nombre]))
  return {
    kind: 'map',
    kpi: {
      label: `Hechos ${year.anio}`,
      valueText: formatCompact(year.totales?.hechos ?? 0),
      unit: 'hechos',
    },
    palette: 'greenToRed',
    regions: year.unidades.map((u) => ({ id: u.id, value: u.total.hechos })),
    items: ranked.slice(0, 5).map((row) => ({
      label: provinceShortName(row.id, nameById.get(row.id) ?? row.id),
      value: row.total.hechos,
      note: formatNumber(row.total.hechos, { maximumFractionDigits: 0 }),
    })),
    caption: 'Hechos por provincia',
    valueUnit: 'hechos',
    dataDate: String(year.anio),
  }
}

async function resolveDatasetSeries(
  datasetId: string,
  n: number,
): Promise<OgCard | null> {
  const dataset = getDataset(datasetId)
  if (!dataset?.chartable) return null
  const rows = await memoFetch(`dataset:${datasetId}`, () => dataset.fetcher())
  if (!rows?.length) return null
  const key = datasetSeriesKey(dataset, rows)
  if (!key) return null
  const series = rows.flatMap((row) => {
    const value = row[key]
    return typeof value === 'number' && Number.isFinite(value)
      ? [{ date: String(row.fecha), value }]
      : []
  })
  if (series.length < 2) return null
  const last = series[series.length - 1]!
  const unit = dataset.unit || undefined
  const changeMode = unit?.includes('%') ? 'delta' : 'pct'
  const ch = seriesChange(
    series.map((p) => p.value),
    changeMode,
  )
  const points = series.slice(-n)
  const format =
    dataset.unit === 'hab.' || Math.abs(last.value) >= 10000
      ? formatCompact
      : (v: number) => formatNumber(v)
  const mm = minMaxText(points, format)
  const changeText =
    ch.text && unit?.includes('%') && changeMode === 'delta' ? `${ch.text} pp` : ch.text
  const period = labelFromFrequency(dataset.frequency)
  return {
    kind: 'series',
    kpi: {
      label: dataset.name,
      valueText: format(last.value),
      unit,
      changeText,
      changeTone: ch.tone,
    },
    points,
    stroke: '#2563eb',
    periodLabel: periodLabel(points, period),
    period,
    table: datasetTable(
      dataset,
      rows.slice(-n).reverse(),
      rows.length > n
        ? `últimas ${n} de ${formatNumber(rows.length)} filas`
        : rowsLabel(rows.length),
    ),
    ...mm,
  }
}

async function resolveDatasetRoute(route: string): Promise<OgCard> {
  const id = decodeURIComponent(route.slice('/datos/'.length))
  const dataset = getDataset(id)
  if (!dataset) return TEXT
  if (dataset.chartable) {
    return (await resolveDatasetSeries(id, 90)) ?? TEXT
  }
  const rows = await memoFetch(`dataset:${id}`, () => dataset.fetcher())
  return rows?.length ? datasetRanking(dataset, rows) : TEXT
}

async function resolveSpec(route: string, spec: OgPageSpec): Promise<OgCard | null> {
  switch (spec.kind) {
    case 'text':
      return TEXT
    case 'page':
      return resolvePageSelector(spec.selector, route)
    case 'series':
      return resolveSeriesSelector(spec.selector, spec.points ?? 60, route)
    case 'ranking':
      return resolveRankingSelector(spec.selector, spec.top ?? 5)
    case 'multiSeries':
      return resolveMultiSeries(spec.selector, spec.points ?? 60)
    case 'map':
      return resolveMapSelector(spec.selector)
    case 'tiles': {
      const tiles = await resolveTilesForRoute(route)
      return tiles.length ? { kind: 'tiles', tiles } : TEXT
    }
  }
}

/** Resolve a page card; any failure falls back to the text layout. */
export async function resolveOgForRoute(route: string): Promise<OgResolved> {
  const spec = specForRoute(route)
  const expectsData = spec?.kind !== 'text'
  try {
    const card = spec
      ? ((await resolveSpec(route, spec)) ?? TEXT)
      : await resolveDatasetRoute(route)
    return { expectsData, card }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.warn(`[og] route ${route}: ${message}`)
    return { expectsData, card: TEXT }
  }
}
