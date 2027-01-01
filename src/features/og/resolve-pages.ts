/**
 * Cards of the pages with their own metric. Each one reads the service of the
 * page and applies the same selection as its default view.
 */
import {
  AGREGADOS_NOMINAL_LINES,
  formatMoneyKpi,
  formatPercentKpi,
  formatPercentPoints,
  formatYoyRatio,
  moneyKpiStats,
  percentKpiStats,
} from '@/features/economia/lib/agregados-monetarios'
import {
  lastAlignedSum,
  PASIVOS_REMUNERADOS_LINES,
} from '@/features/economia/lib/balance-bcra'
import {
  fieldSeries,
  filterLastMonths,
  seriesStatsForField,
} from '@/features/economia/lib/balance-cambiario'
import {
  formatStockArs,
  formatStockUsd,
  stockStats,
} from '@/features/economia/lib/bcra-series'
import {
  completeDemandaRows,
  demandaForRegion,
  formatMw,
  seriesPoints,
} from '@/features/economia/lib/energia'
import {
  buildLaborIndex,
  statusMarker,
  TOTAL_SECTOR,
} from '@/features/economia/lib/puestos-trabajo'
import {
  approvedTotals,
  formatUsdMillions as formatRigiUsd,
  investmentBySector,
} from '@/features/economia/lib/rigi'
import {
  cuentaCorrienteSeries,
  formatUsdMillions,
  quarterToChartDate,
} from '@/features/economia/lib/sector-externo'
import {
  formatTna,
  formatTnaPp,
  latestMonthlyBars,
  TASAS_ACTIVAS_MONTHLY,
  tasaKpiStats,
} from '@/features/economia/lib/tasas-activas'
import { formatCount, intlSaldoSeries, intlSeries } from '@/features/economia/lib/turismo'
import {
  basePorcentajeLabel,
  candidatoName,
  cargoLabel,
  compareElections,
  defaultElection,
  eleccionLabel,
  electionCargos,
  formatEleccionDate,
  formatPct,
  hasResults,
  partyName,
  recuentoLabel,
  resultCargos,
  resultRef,
  sortCargos,
  sortedParties,
  tipoLabel,
  turnoutTotals,
  withRecuento,
} from '@/features/gobierno/lib/elecciones'
import {
  formatPollCell,
  formatPollDates,
  formatPollPct,
  formatPollSample,
  MIN_POLLS_VISIBLE,
  pollRows,
  pollSeries,
  scenarioLabel,
  spaceColors,
} from '@/features/gobierno/lib/elecciones-encuestas'
import {
  ELECCION_PROVINCIAS,
  eleccionProvinciaName,
  eleccionProvinciaPath,
} from '@/features/gobierno/lib/elecciones-provincias'
import {
  clippedLabel,
  minMaxText,
  periodLabel,
  toneFromChange,
} from '@/features/og/card-helpers'
import { memoFetch } from '@/features/og/cache'
import { formatRaw } from '@/features/og/raw-format'
import type {
  OgCard,
  OgKpiBlock,
  OgPageSelector,
  OgSeriesLine,
  OgSparkPoint,
} from '@/features/og/types'
import { dateToQuarter, quarterPoints } from '@/features/shared/quarterly-labor'
import {
  desigualdadRow,
  formatBrecha,
  formatGini,
  formatPeriodo,
  formatPesosNominales,
  giniSeries,
} from '@/features/sociedad/lib/ingresos'
import {
  coldestStation,
  finiteNumber,
  formatObservationStamp,
  formatTemp,
  isAntarcticStation,
  nationalMedianTemp,
} from '@/features/territorio/lib/clima'
import type { LabelGranularity } from '@/lib/date-granularity'
import { formatChange, formatDate, formatNumber } from '@/lib/format'
import { fetchBalanceCambiario } from '@/services/balance-cambiario'
import { fetchBcraSerie } from '@/services/bcra-series'
import { fetchClimaEstadoTiempo } from '@/services/clima'
import {
  ELECCIONES_ENCUESTAS_ID,
  ELECCIONES_SOURCES,
  fetchElecciones,
  fetchEncuestas,
  fetchResultadosElectorales,
} from '@/services/elecciones'
import { fetchEnergiaDemanda } from '@/services/energia'
import { fetchEphIngresosDesigualdad } from '@/services/eph-ingresos'
import {
  cheapestBrokerPerEntity,
  fetchBrokerComisiones,
  toBrokerComisionRows,
} from '@/services/finanzas'
import {
  fetchGeneracionIngresoIngresos,
  fetchGeneracionIngresoMeta,
  fetchGeneracionIngresoPuestos,
} from '@/services/generacion-ingreso'
import { fetchDiputadosActas, fetchSenadoActas } from '@/services/gobierno'
import { fetchMercadoCambios } from '@/services/mercado-cambios'
import { fetchRigiProyectos } from '@/services/rigi'
import { fetchBalanzaPagos } from '@/services/sector-externo'
import { fetchTurismoInternacional } from '@/services/turismo'
import type { BcraSeriePunto } from '@/types/bcra-series'
import type { EphIngresosDesigualdadRow } from '@/types/eph-ingresos'
import type {
  GeneracionIngresoIngresosRow,
  GeneracionIngresoMeta,
  GeneracionIngresoPuestosRow,
} from '@/types/generacion-ingreso'
import type { BalanzaPagosRow } from '@/types/sector-externo'
import { ENERGIA_SADI_ID } from '@/types/energia'
import type {
  Eleccion,
  EleccionResultadoRef,
  EleccionTipo,
  Encuesta,
  ResultadoElectoral,
  ResultadosElectorales,
} from '@/types/elecciones'

const SLOW_TIMEOUT_MS = 45_000
const BLUE = '#2563eb'
const GREEN = '#059669'
const AMBER = '#d97706'
const VIOLET = '#7c3aed'
const USD_MILLIONS = 'millones de USD'
const ARS_MILLIONS = 'millones de ARS'

/** Percent change against the same month or quarter of the previous year. */
function yearOverYear(points: readonly OgSparkPoint[]): number | null {
  const last = points.at(-1)
  if (!last) return null
  const date = `${Number(last.date.slice(0, 4)) - 1}${last.date.slice(4)}`
  const previous = points.find((point) => point.date === date)?.value
  return previous ? ((last.value - previous) / Math.abs(previous)) * 100 : null
}

function yoyBits(
  points: readonly OgSparkPoint[],
): Pick<OgKpiBlock, 'changeText' | 'changeTone' | 'changeLabel'> {
  const change = yearOverYear(points)
  if (change == null) return {}
  return {
    changeText: formatChange(change, { asPercent: true, asRatio: false }),
    changeTone: toneFromChange(change),
    changeLabel: 'interanual',
  }
}

/** Change of a balance that can switch sign, where a percentage misleads. */
function yoyDelta(
  points: readonly OgSparkPoint[],
  format: (value: number) => string,
): Pick<OgKpiBlock, 'changeText' | 'changeTone' | 'changeLabel'> {
  const last = points.at(-1)
  if (!last) return {}
  const date = `${Number(last.date.slice(0, 4)) - 1}${last.date.slice(4)}`
  const previous = points.find((point) => point.date === date)?.value
  if (previous == null) return {}
  const delta = last.value - previous
  return {
    changeText: `${delta > 0 ? '+' : ''}${format(delta)}`,
    changeTone: toneFromChange(delta),
    changeLabel: 'interanual',
  }
}

/** KPI label marked when its value, the last point, is not final. */
function withStatus(
  label: string,
  points: readonly OgSparkPoint[],
  statusOf: (date: string) => string | null,
): string {
  const last = points.at(-1)
  const status = last && statusOf(last.date)
  return status ? `${label} (${status})` : label
}

function seriesCard(args: {
  kpi: OgKpiBlock
  points: OgSparkPoint[]
  stroke: string
  pointUnit: string
  format: (value: number) => string
  period?: LabelGranularity
  formatPoint?: (value: number) => string
  seriesLabel?: string
  pointStatus?: (date: string) => string | null
  note?: string
  extraKpis?: OgKpiBlock[]
}): OgCard | null {
  const { format, ...card } = args
  if (card.points.length < 2) return null
  return {
    kind: 'series',
    ...card,
    periodLabel: periodLabel(card.points, card.period),
    ...minMaxText(card.points, format),
  }
}

function multiSeriesCard(
  lines: readonly OgSeriesLine[],
  period?: LabelGranularity,
): OgCard | null {
  const series = lines.filter((line) => line.points.length >= 2)
  const first = series[0]
  if (!first) return null
  return {
    kind: 'multiSeries',
    series,
    period,
    periodLabel: periodLabel(first.points, period),
  }
}

function bcraSerie(slug: string) {
  return memoFetch(`bcra-serie:${slug}`, () => fetchBcraSerie(slug), SLOW_TIMEOUT_MS)
}

/* ---------------------------------------------------------------- economia */

async function resolveMercado(): Promise<OgCard | null> {
  const data = await memoFetch('brokers-comisiones', () => fetchBrokerComisiones())
  if (!data) return null
  const rows = toBrokerComisionRows(data.comisiones).filter(
    (row) => row.producto === 'acciones',
  )
  const best = cheapestBrokerPerEntity(rows)
  const first = best[0]
  if (!first) return null
  return {
    kind: 'ranking',
    kpi: {
      label: `Menor comisión · ${first.entidad}`,
      valueText: formatNumber(first.tasaPercent!),
      unit: '%',
    },
    items: best.slice(0, 6).map((row) => ({
      ...clippedLabel(row.entidad, 24),
      value: row.tasaPercent!,
      note: `${formatNumber(row.tasaPercent!)}%`,
    })),
    caption: 'Comisión de brokers por operar acciones · menor tasa',
    dataDate: data.fechaActualizacion ? formatDate(data.fechaActualizacion) : undefined,
    table: {
      caption: `Comisión por operar acciones, menor tasa de cada entidad (${best.length} entidades)`,
      columns: ['Entidad', 'Plan', 'Moneda', 'Tasa (%)', 'Derecho de mercado (%)'],
      rows: best.map((row) => [
        row.entidad,
        row.planLabel,
        row.moneda ?? '—',
        formatRaw(row.tasaPercent!),
        row.derechoMercadoPercent == null ? '—' : formatRaw(row.derechoMercadoPercent),
      ]),
    },
  }
}

async function resolveTurismo(): Promise<OgCard | null> {
  const rows = await memoFetch(
    'turismo-internacional',
    () => fetchTurismoInternacional(),
    SLOW_TIMEOUT_MS,
  )
  if (!rows) return null
  const line = (
    label: string,
    points: OgSparkPoint[],
    stroke: string,
    delta = false,
  ) => ({
    label,
    valueText: formatCount(points.at(-1)?.value),
    unit: 'turistas',
    ...(delta ? yoyDelta(points, formatCount) : yoyBits(points)),
    points: points.slice(-36),
    stroke,
  })
  return multiSeriesCard(
    [
      line('Turismo receptivo', intlSeries({ rows, tipo: 'receptivo' }), GREEN),
      line('Turismo emisivo', intlSeries({ rows, tipo: 'emisivo' }), AMBER),
      line('Saldo', intlSaldoSeries(rows), BLUE, true),
    ],
    'month',
  )
}

async function resolveRigi(): Promise<OgCard | null> {
  const projects = await memoFetch('rigi-proyectos', () => fetchRigiProyectos())
  if (!projects?.length) return null
  const totals = approvedTotals(projects)
  return {
    kind: 'ranking',
    kpi: {
      label: `Inversión aprobada · ${totals.cantidad} proyectos`,
      valueText: formatRigiUsd(totals.inversion),
    },
    items: investmentBySector(projects).map((row) => ({
      label: row.label,
      value: row.inversion,
      note: formatRigiUsd(row.inversion),
    })),
    caption: 'Inversión aprobada por sector · millones de USD',
    valueUnit: USD_MILLIONS,
  }
}

async function resolvePuestosTrabajo(): Promise<OgCard | null> {
  const [jobs, income, meta] = await Promise.all([
    memoFetch(
      'generacion-puestos',
      () => fetchGeneracionIngresoPuestos(),
      SLOW_TIMEOUT_MS,
    ),
    memoFetch(
      'generacion-ingresos',
      () => fetchGeneracionIngresoIngresos(),
      SLOW_TIMEOUT_MS,
    ),
    memoFetch('generacion-meta', () => fetchGeneracionIngresoMeta()),
  ])
  return jobs ? puestosCard(jobs, income ?? [], meta) : null
}

/** `meta` says which years are not final; without it that cannot be known. */
export function puestosCard(
  jobs: readonly GeneracionIngresoPuestosRow[],
  income: readonly GeneracionIngresoIngresosRow[],
  meta: GeneracionIngresoMeta | null,
): OgCard | null {
  const marker = statusMarker(meta ?? undefined)
  const pointStatus = (date: string) => marker.statusOf(dateToQuarter(date))
  const index = buildLaborIndex(jobs, income)
  const total = [...index.jobs.values()].filter((row) => row.sectorId === TOTAL_SECTOR)
  const points = quarterPoints(total, (row) => row.puestos)
  return seriesCard({
    kpi: {
      label: withStatus('Puestos de trabajo', points, pointStatus),
      valueText: formatNumber(points.at(-1)?.value ?? NaN, { maximumFractionDigits: 0 }),
      unit: 'miles',
      ...yoyBits(points),
    },
    points: points.slice(-36),
    stroke: BLUE,
    pointUnit: 'miles de puestos',
    seriesLabel: 'Puestos de trabajo',
    pointStatus,
    note: !meta
      ? 'La fuente no informó qué períodos son provisorios.'
      : marker.summary
        ? `Datos no definitivos: ${marker.summary}.`
        : undefined,
    format: (value) => formatNumber(value, { maximumFractionDigits: 0 }),
    period: 'quarter',
  })
}

async function resolveBalanzaPagos(): Promise<OgCard | null> {
  const rows = await memoFetch('balanza-pagos', () => fetchBalanzaPagos())
  return rows ? balanzaPagosCard(rows) : null
}

export function balanzaPagosCard(rows: readonly BalanzaPagosRow[]): OgCard | null {
  const points = cuentaCorrienteSeries({ rows, period: 'trimestral' }).total
  const provisional = new Set(
    rows.filter((row) => row.provisorio).map((row) => quarterToChartDate(row.fecha)),
  )
  const pointStatus = (date: string) => (provisional.has(date) ? 'provisorio' : null)
  return seriesCard({
    kpi: {
      label: withStatus('Cuenta corriente', points, pointStatus),
      valueText: formatUsdMillions(points.at(-1)?.value),
      ...yoyDelta(points, formatUsdMillions),
    },
    points: points.slice(-36),
    stroke: BLUE,
    seriesLabel: 'Cuenta corriente',
    pointStatus,
    pointUnit: USD_MILLIONS,
    format: formatUsdMillions,
    period: 'quarter',
  })
}

async function resolveBalanceCambiario(): Promise<OgCard | null> {
  const rows = await memoFetch('balance-cambiario', () => fetchBalanceCambiario())
  if (!rows?.length) return null
  const points = fieldSeries(rows, 'cuentaCorriente')
  const stats = seriesStatsForField(rows, 'cuentaCorriente')
  return seriesCard({
    kpi: {
      label: 'Cuenta corriente cambiaria',
      valueText: formatUsdMillions(stats.last ?? points.at(-1)?.value),
      ...yoyDelta(points, formatUsdMillions),
    },
    points: fieldSeries(filterLastMonths(rows, '36'), 'cuentaCorriente'),
    stroke: BLUE,
    pointUnit: USD_MILLIONS,
    format: formatUsdMillions,
    period: 'month',
  })
}

async function resolveMercadoCambios(): Promise<OgCard | null> {
  const rows = await memoFetch('mercado-cambios', () => fetchMercadoCambios())
  if (!rows) return null
  const sorted = [...rows].sort((a, b) => a.fecha.localeCompare(b.fecha))
  const line = (
    label: string,
    field: 'ingresos' | 'egresos' | 'neto',
    stroke: string,
  ): OgSeriesLine => {
    const points = sorted.flatMap((row) =>
      row[field] == null ? [] : [{ date: row.fecha, value: row[field] }],
    )
    return {
      label,
      valueText: formatUsdMillions(points.at(-1)?.value),
      ...(field === 'neto' ? yoyDelta(points, formatUsdMillions) : yoyBits(points)),
      points: points.slice(-60),
      pointUnit: USD_MILLIONS,
      stroke,
    }
  }
  return multiSeriesCard(
    [
      line('Ingresos', 'ingresos', GREEN),
      line('Egresos', 'egresos', AMBER),
      line('Neto', 'neto', BLUE),
    ],
    'month',
  )
}

async function resolveEnergia(): Promise<OgCard | null> {
  const rows = await memoFetch(
    'energia-demanda',
    () => fetchEnergiaDemanda(),
    SLOW_TIMEOUT_MS,
  )
  if (!rows) return null
  const points = seriesPoints(
    demandaForRegion(completeDemandaRows(rows), ENERGIA_SADI_ID),
    'demandaMaxima',
  )
  const last = points.at(-1)
  const previous = points.at(-2)
  const change =
    last && previous?.value
      ? ((last.value - previous.value) / previous.value) * 100
      : null
  return seriesCard({
    kpi: {
      label: 'Demanda máxima diaria · SADI',
      valueText: formatMw(last?.value),
      changeText:
        change == null
          ? undefined
          : formatChange(change, { asPercent: true, asRatio: false }),
      changeTone: toneFromChange(change),
      changeLabel: 'respecto del día anterior',
    },
    points: points.slice(-90),
    stroke: AMBER,
    pointUnit: 'MW',
    format: formatMw,
  })
}

async function resolveDepositosPrestamos(): Promise<OgCard | null> {
  const line = async (
    slug: string,
    label: string,
    currency: 'ARS' | 'USD',
    stroke: string,
  ): Promise<OgSeriesLine[]> => {
    const rows = await bcraSerie(slug)
    if (!rows?.length) return []
    const stats = stockStats(rows)
    const format = currency === 'ARS' ? formatStockArs : formatStockUsd
    return [
      {
        label,
        valueText: format(rows.at(-1)!.valor),
        changeText:
          stats.delta1M == null
            ? undefined
            : `${stats.delta1M > 0 ? '+' : ''}${format(stats.delta1M)}`,
        changeTone: toneFromChange(stats.delta1M),
        changeLabel: 'en un mes',
        points: rows.slice(-60).map((row) => ({ date: row.fecha, value: row.valor })),
        pointUnit: currency === 'ARS' ? ARS_MILLIONS : USD_MILLIONS,
        stroke,
      },
    ]
  }
  const lines = await Promise.all([
    line('depositos-privados-pesos', 'Depósitos en pesos', 'ARS', BLUE),
    line('prestamos-privados-pesos', 'Préstamos en pesos', 'ARS', AMBER),
    line('depositos-privados-usd', 'Depósitos en dólares', 'USD', GREEN),
    line('prestamos-privados-usd', 'Préstamos en dólares', 'USD', VIOLET),
  ])
  return multiSeriesCard(lines.flat())
}

async function resolveTasasActivas(): Promise<OgCard | null> {
  const [personales, ...monthly] = await Promise.all([
    bcraSerie('tasa-personales'),
    ...TASAS_ACTIVAS_MONTHLY.map(({ slug }) => bcraSerie(slug)),
  ])
  const bySlug = Object.fromEntries(
    TASAS_ACTIVAS_MONTHLY.map(({ slug }, index) => [slug, monthly[index] ?? undefined]),
  )
  const items = latestMonthlyBars(bySlug)
  if (!items.length) return null
  const stats = tasaKpiStats(personales ?? undefined)
  const lines = TASAS_ACTIVAS_MONTHLY.flatMap(({ slug, name }) => {
    const rows = bySlug[slug]
    return rows?.length ? [{ name, last: rows.at(-1)! }] : []
  }).sort((a, b) => b.last.valor - a.last.valor)
  const lastMonth = lines
    .map(({ last }) => last.fecha)
    .sort()
    .at(-1)!
  return {
    kind: 'ranking',
    kpi:
      stats.last == null
        ? undefined
        : {
            label: 'Préstamos personales',
            valueText: formatTna(stats.last),
            changeText: stats.delta1A == null ? undefined : formatTnaPp(stats.delta1A),
            changeTone: toneFromChange(stats.delta1A),
            changeLabel: 'en 12 meses',
            caption: stats.lastDate ? formatDate(stats.lastDate) : undefined,
          },
    items: items.map((item) => ({
      label: item.label,
      value: item.value,
      note: `${formatNumber(item.value)}%`,
    })),
    caption: 'Tasas de préstamos por línea · TNA del último mes',
    dataDate: formatDate(lastMonth),
    table: {
      caption: 'Tasa nominal anual de cada línea, último dato mensual',
      columns: ['Línea', 'Fecha', 'TNA (%)'],
      rows: lines.map(({ name, last }) => [
        name,
        formatDate(last.fecha),
        formatRaw(last.valor),
      ]),
    },
  }
}

async function resolveAgregadosMonetarios(): Promise<OgCard | null> {
  const strokes = [BLUE, GREEN, AMBER, VIOLET]
  const lines = await Promise.all(
    AGREGADOS_NOMINAL_LINES.map(
      async ({ slug, name }, index): Promise<OgSeriesLine[]> => {
        const rows = await bcraSerie(slug)
        if (!rows?.length) return []
        const stats = moneyKpiStats(rows)
        return [
          {
            label: name,
            valueText: formatMoneyKpi(stats.last),
            changeText:
              stats.yoyRatio == null ? undefined : formatYoyRatio(stats.yoyRatio),
            changeTone: toneFromChange(stats.yoyRatio),
            changeLabel: 'interanual',
            points: rows.slice(-60).map((row) => ({ date: row.fecha, value: row.valor })),
            pointUnit: ARS_MILLIONS,
            stroke: strokes[index % strokes.length]!,
          },
        ]
      },
    ),
  )
  const card = multiSeriesCard(lines.flat())
  const [privado, variacion] = await Promise.all([
    bcraSerie('m2-privado'),
    bcraSerie('m2-privado-variacion-interanual'),
  ])
  return card && { ...card, extraKpis: privateM2Kpis(privado, variacion) }
}

export function privateM2Kpis(
  privado: BcraSeriePunto[] | null,
  variacion: BcraSeriePunto[] | null,
): OgKpiBlock[] {
  const stock = moneyKpiStats(privado ?? undefined)
  const yoy = percentKpiStats(variacion ?? undefined)
  return [
    ...(stock.last == null
      ? []
      : [
          {
            label: 'M2 privado',
            valueText: formatRaw(stock.last),
            unit: ARS_MILLIONS,
            changeText:
              stock.yoyRatio == null ? undefined : formatYoyRatio(stock.yoyRatio),
            changeLabel: 'interanual',
            caption: formatDate(stock.lastDate!),
          },
        ]),
    ...(yoy.last == null
      ? []
      : [
          {
            label: 'M2 privado, variación interanual',
            valueText: formatPercentKpi(yoy.last),
            changeText:
              yoy.delta30d == null ? undefined : formatPercentPoints(yoy.delta30d),
            changeLabel: 'en 30 días',
            caption: `${formatDate(yoy.lastDate!)} · serie publicada por el BCRA`,
          },
        ]),
  ]
}

async function resolveBalanceBcra(): Promise<OgCard | null> {
  const line = async (
    slug: string,
    label: string,
    currency: 'ARS' | 'USD',
    stroke: string,
  ): Promise<OgSeriesLine[]> => {
    const rows = await bcraSerie(slug)
    if (!rows?.length) return []
    const stats = moneyKpiStats(rows)
    const format = currency === 'ARS' ? formatStockArs : formatStockUsd
    return [
      {
        label,
        valueText: format(stats.last),
        changeText:
          stats.delta30d == null
            ? undefined
            : `${stats.delta30d > 0 ? '+' : ''}${format(stats.delta30d)}`,
        changeTone: toneFromChange(stats.delta30d),
        changeLabel: 'en 30 días',
        points: rows.slice(-60).map((row) => ({ date: row.fecha, value: row.valor })),
        pointUnit: currency === 'ARS' ? ARS_MILLIONS : USD_MILLIONS,
        stroke,
      },
    ]
  }
  const lines = await Promise.all([
    line('reservas-internacionales', 'Reservas internacionales', 'USD', GREEN),
    line('adelantos-transitorios', 'Adelantos transitorios', 'ARS', AMBER),
    line('depositos-tesoro-bcra', 'Depósitos del Tesoro', 'ARS', BLUE),
  ])
  const card = multiSeriesCard(lines.flat())
  const liabilities = await Promise.all(
    PASIVOS_REMUNERADOS_LINES.map(({ slug }) => bcraSerie(slug)),
  )
  return card && { ...card, extraKpis: remuneratedLiabilitiesKpi(liabilities) }
}

/** Omitted when a component is missing: a partial sum would read as the total. */
export function remuneratedLiabilitiesKpi(
  series: readonly (BcraSeriePunto[] | null)[],
): OgKpiBlock[] {
  const loaded = series.flatMap((rows) => (rows?.length ? [rows] : []))
  if (loaded.length < series.length) return []
  const { value, fecha } = lastAlignedSum(loaded)
  if (value == null || !fecha) return []
  return [
    {
      label: 'Pasivos remunerados',
      valueText: formatRaw(value),
      unit: ARS_MILLIONS,
      caption: `${formatDate(fecha)} · letras, pases pasivos y LELIQ`,
    },
  ]
}

/* ---------------------------------------------------------------- gobierno */

const CAMARA_LABEL = { diputados: 'Diputados', senado: 'Senado' } as const

async function votacionesDe(year: number) {
  const [diputados, senado] = await Promise.all([
    memoFetch(
      `actas-diputados-${year}`,
      () => fetchDiputadosActas(year),
      SLOW_TIMEOUT_MS,
    ),
    memoFetch(`actas-senado-${year}`, () => fetchSenadoActas(year), SLOW_TIMEOUT_MS),
  ])
  return {
    camaras: [diputados ? 'Diputados' : null, senado ? 'Senado' : null].filter(Boolean),
    actas: [...(diputados ?? []), ...(senado ?? [])]
      .filter((acta) => acta.fecha)
      .sort((a, b) => b.fecha.localeCompare(a.fecha)),
  }
}

async function resolveVotaciones(): Promise<OgCard | null> {
  const current = new Date().getFullYear()
  let year = current
  let { camaras, actas } = await votacionesDe(year)
  // The first weeks of a year have no votes yet.
  if (!actas.length) {
    year = current - 1
    ;({ camaras, actas } = await votacionesDe(year))
  }
  if (!actas.length) return null
  const recent = actas.slice(0, 20)
  return {
    kind: 'ranking',
    kpi: {
      label: `Votaciones ${year} · ${camaras.join(' y ')}`,
      valueText: formatNumber(actas.length, { maximumFractionDigits: 0 }),
      unit: 'actas',
    },
    items: recent.slice(0, 5).map((acta) => ({
      ...clippedLabel(acta.titulo, 30),
      value: acta.afirmativos,
      note: `${acta.afirmativos} a ${acta.negativos}`,
    })),
    caption: 'Últimas votaciones · votos a favor y en contra',
    dataDate: formatDate(actas[0]!.fecha),
    table: {
      caption: `Últimas ${recent.length} de ${actas.length} votaciones de ${year}`,
      columns: [
        'Fecha',
        'Cámara',
        'Acta',
        'Resultado',
        'Afirmativos',
        'Negativos',
        'Abstenciones',
        'Ausentes',
      ],
      rows: recent.map((acta) => [
        formatDate(acta.fecha),
        CAMARA_LABEL[acta.camara],
        acta.titulo,
        acta.resultado || '—',
        String(acta.afirmativos),
        String(acta.negativos),
        String(acta.abstenciones),
        String(acta.ausentes),
      ]),
    },
  }
}

function loadElecciones() {
  return memoFetch('elecciones', () => fetchElecciones())
}

function loadResultados(ruta: string) {
  return memoFetch(`elecciones:${ruta}`, () => fetchResultadosElectorales(ruta))
}

async function resolveEncuestas(): Promise<OgCard | null> {
  const ruta = (await loadElecciones())?.find(
    (e) => e.id === ELECCIONES_ENCUESTAS_ID,
  )?.encuestas
  const data = ruta
    ? await memoFetch(`elecciones:${ruta}`, () => fetchEncuestas(ruta))
    : null
  return data ? encuestasCard(data.encuestas) : null
}

export function encuestasCard(polls: readonly Encuesta[]): OgCard | null {
  const rows = pollRows(polls, 'candidato')
  const latest = rows[0]
  if (!latest) return null
  const options = pollSeries(rows, spaceColors(polls))
    .filter((option) => option.count >= MIN_POLLS_VISIBLE)
    .slice(0, 6)
  const results = [...latest.poll.resultados].sort((a, b) => b.porcentaje - a.porcentaje)
  const first = results[0]
  if (!first) return null
  const shown = rows.slice(0, 12)
  const scenario = scenarioLabel(latest)
  const source = [latest.poll.encuestadora, scenario].filter(Boolean).join(', ')
  const bars = results.slice(0, 6)
  const marked = (text: string, disabled?: boolean) => (disabled ? `${text} *` : text)
  const disabled = new Set([
    ...bars.filter((result) => result.inhabilitado).map((result) => result.nombre),
    ...options
      .filter((option) => shown.some((row) => row.results.get(option.id)?.inhabilitado))
      .map((option) => option.nombre),
  ])
  return {
    kind: 'ranking',
    kpi: {
      label: `Última encuesta · ${source}`,
      valueText: formatPollPct(first.porcentaje),
      caption: marked(first.nombre, first.inhabilitado),
    },
    items: bars.map((result) => ({
      label: marked(clippedLabel(result.nombre, 26).label, result.inhabilitado),
      name: marked(result.nombre, result.inhabilitado),
      value: result.porcentaje,
      note: formatPollPct(result.porcentaje),
    })),
    caption: [
      `Intención de voto 2027 · ${source}, ${formatPollDates(latest.poll)}`,
      bars.some((result) => result.inhabilitado)
        ? '* inhabilitado para ser candidato'
        : '',
    ]
      .filter(Boolean)
      .join(' · '),
    dataDate: formatDate(latest.poll.hasta),
    note: [
      'Las encuestas usan métodos, muestras y listas de candidatos distintos, por lo que no son comparables entre sí. Compilación de Wikipedia, licencia CC BY-SA 4.0.',
      scenario
        ? `La encuesta destacada publicó ${latest.scenarios} escenarios y aquí se muestra el ${latest.poll.escenario}.`
        : '',
      disabled.size > 0
        ? `* Inhabilitado para ser candidato: ${[...disabled].join(', ')}.`
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    table: {
      caption: `Últimas ${shown.length} de ${rows.length} mediciones por candidato, en %`,
      columns: [
        'Fecha',
        'Encuestadora',
        'Escenario',
        'Muestra',
        ...options.map((option) => option.nombre),
      ],
      rows: shown.map((row) => [
        formatPollDates(row.poll),
        row.poll.encuestadora,
        scenarioLabel(row) ?? '—',
        formatPollSample(row.poll.muestra),
        ...options.map((option) => {
          const result = row.results.get(option.id)
          return marked(formatPollCell(result?.porcentaje), result?.inhabilitado)
        }),
      ]),
    },
  }
}

function electionCard(args: {
  eleccion: Eleccion
  data: ResultadosElectorales
  result: ResultadoElectoral
  cargo: string
  ruta: string
  provinciaId?: string
}): OgCard | null {
  const { eleccion, data, result, cargo, ruta, provinciaId } = args
  const parties = sortedParties(result)
  const leader = parties[0]
  if (!leader) return null
  const base = basePorcentajeLabel(data.basePorcentaje)
  const title = `${cargoLabel(cargo, provinciaId)} · ${eleccionLabel(eleccion)}`
  return {
    kind: 'ranking',
    kpi: {
      label: clippedLabel(partyName(leader.nombre), 30).label,
      valueText: formatPct(leader.porcentaje),
      caption: candidatoName(leader) ?? undefined,
    },
    items: parties.slice(0, 5).map((party) => ({
      ...clippedLabel(partyName(party.nombre), 28),
      value: party.porcentaje,
      note: formatPct(party.porcentaje),
    })),
    caption: `${title} · % de ${base}`,
    dataDate: formatEleccionDate(eleccion.fecha),
    note: data.recuento ? `${recuentoLabel(data.recuento)}.` : undefined,
    endpoints: [ELECCIONES_SOURCES.ruta(ruta).url],
    table: {
      caption: `${title}: ${parties.length} agrupaciones`,
      columns: ['Agrupación', 'Candidatura', 'Votos', `% de ${base}`],
      rows: parties.map((party) => [
        partyName(party.nombre),
        candidatoName(party) ?? '—',
        formatNumber(party.votos, { maximumFractionDigits: 0 }),
        formatNumber(party.porcentaje),
      ]),
    },
  }
}

async function resolveResultados(): Promise<OgCard | null> {
  const eleccion = defaultElection((await loadElecciones()) ?? [])
  const cargo = eleccion ? electionCargos(eleccion)[0] : undefined
  const ref = resultRef(eleccion, cargo)
  if (!eleccion || !cargo || !ref) return null
  const data = withRecuento(await loadResultados(ref.ruta), ref)
  if (!hasResults(data)) return null
  return data.nacional
    ? electionCard({ eleccion, data, result: data.nacional, cargo, ruta: ref.ruta })
    : electionByProvince(eleccion, data, cargo, ref.ruta)
}

/** Parties change between provinces here, so only turnout has a national total. */
function electionByProvince(
  eleccion: Eleccion,
  data: ResultadosElectorales,
  cargo: string,
  ruta: string,
): OgCard | null {
  const title = `${cargoLabel(cargo)} · ${eleccionLabel(eleccion)}`
  const provinces = data.resultados
    .map((row) => ({
      name: eleccionProvinciaName(row.provinciaId, row.provinciaNombre),
      turnout: row.participacion,
      leader: sortedParties(row)[0],
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
  const turnout = provinces
    .flatMap(({ name, turnout: value }) => (value == null ? [] : [{ name, value }]))
    .sort((a, b) => b.value - a.value)
  if (!turnout.length) return null
  const national = turnoutTotals(data.resultados).participacion
  return {
    kind: 'ranking',
    kpi:
      national == null
        ? undefined
        : { label: 'Participación en el país', valueText: formatPct(national) },
    items: turnout.slice(0, 5).map(({ name, value }) => ({
      ...clippedLabel(name, 24),
      value,
      note: formatPct(value),
    })),
    caption: `Mayor participación · ${title}`,
    dataDate: formatEleccionDate(eleccion.fecha),
    note: [
      data.recuento ? `${recuentoLabel(data.recuento)}.` : '',
      'Este cargo se elige por provincia y las agrupaciones cambian en cada una, por eso no hay un total nacional de votos por agrupación.',
    ]
      .filter(Boolean)
      .join(' '),
    endpoints: [ELECCIONES_SOURCES.ruta(ruta).url],
    table: {
      caption: `${title}: agrupación más votada y participación por provincia`,
      columns: [
        'Provincia',
        'Agrupación más votada',
        `% de ${basePorcentajeLabel(data.basePorcentaje)}`,
        'Participación (%)',
      ],
      rows: provinces.map(({ name, leader, turnout: value }) => [
        name,
        leader ? partyName(leader.nombre) : '—',
        leader ? formatNumber(leader.porcentaje) : '—',
        value == null ? '—' : formatNumber(value),
      ]),
    },
  }
}

const TIPOS: readonly EleccionTipo[] = ['general', 'paso', 'balotaje']

async function resolveEleccionProvincia(route: string): Promise<OgCard | null> {
  const provincia = ELECCION_PROVINCIAS.find(
    (p) => eleccionProvinciaPath(p.slug) === route,
  )
  const elecciones = await loadElecciones()
  if (!provincia || !elecciones) return null
  const plan = provinceElections(provincia.id, elecciones)
  const results = await Promise.all(
    plan.past.map(async (item) => ({
      ...item,
      data: withRecuento(await loadResultados(item.ref.ruta), item.ref),
    })),
  )
  return provinceCard(provincia.id, plan, results)
}

interface ProvinceElections {
  cargo: string | undefined
  past: { eleccion: Eleccion; ref: EleccionResultadoRef }[]
  /** Took place but the registry has no results for them. */
  unpublished: Eleccion[]
}

/** Elections behind the default view of a province, oldest first. */
export function provinceElections(
  provinciaId: string,
  elecciones: readonly Eleccion[],
): ProvinceElections {
  const own = (e: Eleccion) => e.provincia?.id === provinciaId
  const relevant = elecciones
    .filter((e) => e.resultados.length > 0 && (e.ambito === 'nacional' || own(e)))
    .sort(compareElections)
  const unpublished = elecciones.filter(
    (e) => own(e) && e.estado === 'realizada' && e.resultados.length === 0,
  )
  const cargos = sortCargos([
    ...new Set([
      ...relevant.flatMap(resultCargos),
      ...unpublished.flatMap((e) => e.cargos),
    ]),
  ])
  const cargo = cargos[0]
  return {
    cargo,
    past: relevant.flatMap((eleccion) => {
      const ref = resultRef(eleccion, cargo)
      return ref ? [{ eleccion, ref }] : []
    }),
    unpublished: unpublished
      .filter((e) => cargo && e.cargos.includes(cargo))
      .sort((a, b) => compareElections(b, a)),
  }
}

/**
 * Latest result of the first election type with data, as the page shows it.
 * `data` is null when the request failed: if that election could be the one to
 * show, there is no card, because an older one would pass as the latest.
 */
export function provinceCard(
  provinciaId: string,
  { cargo, unpublished }: ProvinceElections,
  results: readonly {
    eleccion: Eleccion
    ref: EleccionResultadoRef
    data: ResultadosElectorales | null
  }[],
): OgCard | null {
  if (!cargo) return null
  for (const tipo of TIPOS) {
    const ofType = results.filter((item) => item.eleccion.tipo === tipo)
    for (const { eleccion, ref, data } of [...ofType].reverse()) {
      if (!data) return null
      const result = hasResults(data)
        ? data.resultados.find((row) => row.provinciaId === provinciaId)
        : undefined
      if (!result) continue
      const card = electionCard({
        eleccion,
        data,
        result,
        cargo,
        ruta: ref.ruta,
        provinciaId,
      })
      const missing = unpublished.map(
        (e) =>
          `${e.anio} · ${tipoLabel(e.tipo)} · ${formatEleccionDate(e.fecha)}: sin resultados publicados.`,
      )
      return card && { ...card, note: [card.note, ...missing].filter(Boolean).join(' ') }
    }
  }
  return null
}

/* ------------------------------------------------- sociedad and territorio */

async function resolveDistribucionIngreso(): Promise<OgCard | null> {
  const rows = await memoFetch('eph-desigualdad', () => fetchEphIngresosDesigualdad())
  return rows ? distribucionCard(rows) : null
}

export function distribucionCard(
  rows: readonly EphIngresosDesigualdadRow[],
): OgCard | null {
  const points = giniSeries(rows)
  const period =
    rows
      .map((row) => row.periodo)
      .sort()
      .at(-1) ?? null
  const latest = desigualdadRow(rows, period, 'per-capita-familiar')
  return seriesCard({
    kpi: {
      label: 'Coeficiente de Gini',
      valueText: formatGini(latest?.gini ?? points.at(-1)?.value),
      ...yoyDelta(points, formatGini),
      caption: 'Ingreso per cápita familiar. 0 es igualdad total y 1, desigualdad total',
    },
    points: points.slice(-36),
    stroke: VIOLET,
    pointUnit: 'de 0 a 1',
    format: formatGini,
    formatPoint: formatGini,
    period: 'quarter',
    extraKpis: [
      {
        label: 'Brecha entre deciles 10 y 1',
        value: latest?.brecha,
        format: formatBrecha,
        caption: 'Mediana del decil 10 sobre la del decil 1',
      },
      {
        label: 'Ingreso medio',
        value: latest?.ingresoMedio,
        format: formatPesosNominales,
        caption: 'Per cápita familiar, pesos nominales',
      },
      {
        label: 'Ingreso mediano',
        value: latest?.ingresoMediano,
        format: formatPesosNominales,
        caption: 'Per cápita familiar, pesos nominales',
      },
    ].flatMap(({ label, value, format, caption }) =>
      value == null
        ? []
        : [
            {
              label: `${label}, ${formatPeriodo(period)}`,
              valueText: format(value),
              caption,
            },
          ],
    ),
  })
}

async function resolveClima(): Promise<OgCard | null> {
  const rows = await memoFetch('clima-estado', () => fetchClimaEstadoTiempo())
  if (!rows) return null
  const stations = rows
    .filter((row) => !isAntarcticStation(row) && finiteNumber(row.temperatura) != null)
    .sort((a, b) => b.temperatura! - a.temperatura!)
  const first = stations[0]
  if (!first) return null
  const coldest = coldestStation(rows)
  const stamp = formatObservationStamp(first.fecha, first.hora)
  return {
    kind: 'ranking',
    kpi: {
      label: 'Temperatura mediana del país',
      valueText: formatTemp(nationalMedianTemp(rows)),
      caption: coldest
        ? `Mínima: ${coldest.estacion}, ${formatTemp(coldest.value)}`
        : undefined,
    },
    items: stations.slice(0, 5).map((row) => ({
      ...clippedLabel(row.estacion, 24),
      value: row.temperatura!,
      note: formatTemp(row.temperatura),
    })),
    caption: `Estaciones con mayor temperatura · ${stamp}`,
    dataDate: stamp,
    table: {
      caption: `Últimas observaciones: 20 estaciones con mayor temperatura de ${stations.length}`,
      columns: [
        'Estación',
        'Provincia',
        'Temperatura (°C)',
        'Humedad (%)',
        'Observación',
      ],
      rows: stations
        .slice(0, 20)
        .map((row) => [
          row.estacion,
          row.provincia ?? '—',
          formatRaw(row.temperatura!),
          row.humedad == null ? '—' : formatRaw(row.humedad),
          formatObservationStamp(row.fecha, row.hora),
        ]),
    },
  }
}

const RESOLVERS: Record<OgPageSelector, (route: string) => Promise<OgCard | null>> = {
  mercado: resolveMercado,
  turismo: resolveTurismo,
  rigi: resolveRigi,
  'puestos-trabajo': resolvePuestosTrabajo,
  'balanza-pagos': resolveBalanzaPagos,
  'balance-cambiario': resolveBalanceCambiario,
  'mercado-cambios': resolveMercadoCambios,
  energia: resolveEnergia,
  'depositos-prestamos': resolveDepositosPrestamos,
  'tasas-activas': resolveTasasActivas,
  'agregados-monetarios': resolveAgregadosMonetarios,
  'balance-bcra': resolveBalanceBcra,
  votaciones: resolveVotaciones,
  'elecciones-encuestas': resolveEncuestas,
  'elecciones-resultados': resolveResultados,
  'elecciones-provincia': resolveEleccionProvincia,
  'distribucion-ingreso': resolveDistribucionIngreso,
  clima: resolveClima,
}

export function resolvePageSelector(
  selector: OgPageSelector,
  route: string,
): Promise<OgCard | null> {
  return RESOLVERS[selector](route)
}
