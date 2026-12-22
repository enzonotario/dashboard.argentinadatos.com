import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Bank, ChartLine, Stack } from '@phosphor-icons/react'
import {
  TimeSeriesChart,
  type TimeSeriesSeries,
} from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { filterByRange } from '@/features/economia/lib/range'
import {
  BCRA_SERIES_FOOTNOTE,
  kpiStockFooter,
  stockStats,
  toChartPoints,
} from '@/features/economia/lib/bcra-series'
import {
  FACTORES_BASE_LINES,
  PASIVOS_REMUNERADOS_LINES,
  formatBalanceArs,
  formatBalanceUsd,
  lastAlignedSum,
  monthlySumFlows,
  seriesAllZero,
} from '@/features/economia/lib/balance-bcra'
import { moneyKpiFooter, moneyKpiStats } from '@/features/economia/lib/agregados-monetarios'
import { useBcraSerie } from '@/hooks/economia/use-bcra-series'
import { formatDate, formatMillionScale } from '@/lib/format'
import { BCRA_SERIES_SOURCES } from '@/services/bcra-series'
import type { ChartRange } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'

const SOURCE_CATALOG = [BCRA_SERIES_SOURCES.catalog]

function isShortRange(range: ChartRange): boolean {
  return range === '1M' || range === '6M' || range === '1A'
}

export function BalanceBcraPage() {
  const [pasivosRange, setPasivosRange] = useState<ChartRange>('5A')
  const [factoresRange, setFactoresRange] = useState<ChartRange>('1A')
  const [tesoroRange, setTesoroRange] = useState<ChartRange>('5A')

  const reservasQ = useBcraSerie('reservas-internacionales')
  const adelantosQ = useBcraSerie('adelantos-transitorios')
  const tesoroQ = useBcraSerie('depositos-tesoro-bcra')
  const letrasPesosQ = useBcraSerie('letras-bcra-pesos')
  const letrasUsdQ = useBcraSerie('letras-bcra-usd')
  const leliqQ = useBcraSerie('leliq')
  const pasesPasivosQ = useBcraSerie('pases-pasivos')

  const factorTotalQ = useBcraSerie('factor-total')
  const factorPrivQ = useBcraSerie('factor-compras-divisas-privado')
  const factorTesoroFxQ = useBcraSerie('factor-compras-divisas-tesoro')
  const factorAdelantosQ = useBcraSerie('factor-adelantos-transitorios')
  const factorUtilQ = useBcraSerie('factor-utilidades')
  const factorRestoQ = useBcraSerie('factor-resto-tesoro')
  const factorPasesQ = useBcraSerie('factor-pases')
  const factorLeliqQ = useBcraSerie('factor-leliq')
  const factorRedescQ = useBcraSerie('factor-redescuentos')
  const factorIntQ = useBcraSerie('factor-intereses')
  const factorLebacQ = useBcraSerie('factor-lebac')
  const factorLefiQ = useBcraSerie('factor-letras-fiscales-liquidez')
  const factorOtrosQ = useBcraSerie('factor-otros')

  const reservasStats = useMemo(
    () => stockStats(reservasQ.data),
    [reservasQ.data],
  )
  const adelantosStats = useMemo(
    () => moneyKpiStats(adelantosQ.data),
    [adelantosQ.data],
  )
  const tesoroStats = useMemo(() => moneyKpiStats(tesoroQ.data), [tesoroQ.data])

  const pasivosKpi = useMemo(
    () =>
      lastAlignedSum([
        letrasPesosQ.data,
        letrasUsdQ.data,
        leliqQ.data,
        pasesPasivosQ.data,
      ]),
    [letrasPesosQ.data, letrasUsdQ.data, leliqQ.data, pasesPasivosQ.data],
  )

  const kpiLoading =
    reservasQ.isLoading ||
    adelantosQ.isLoading ||
    tesoroQ.isLoading ||
    letrasPesosQ.isLoading ||
    letrasUsdQ.isLoading ||
    leliqQ.isLoading ||
    pasesPasivosQ.isLoading
  const kpiError =
    reservasQ.isError ||
    adelantosQ.isError ||
    tesoroQ.isError ||
    letrasPesosQ.isError ||
    letrasUsdQ.isError ||
    leliqQ.isError ||
    pasesPasivosQ.isError

  const pasivosBySlug = useMemo(
    () => ({
      'letras-bcra-pesos': letrasPesosQ.data,
      'letras-bcra-usd': letrasUsdQ.data,
      leliq: leliqQ.data,
      'pases-pasivos': pasesPasivosQ.data,
    }),
    [letrasPesosQ.data, letrasUsdQ.data, leliqQ.data, pasesPasivosQ.data],
  )

  const pasivosLoading =
    letrasPesosQ.isLoading ||
    letrasUsdQ.isLoading ||
    leliqQ.isLoading ||
    pasesPasivosQ.isLoading
  const pasivosError =
    letrasPesosQ.isError ||
    letrasUsdQ.isError ||
    leliqQ.isError ||
    pasesPasivosQ.isError

  const pasivosChart = useMemo(() => {
    return PASIVOS_REMUNERADOS_LINES.map((line) => ({
      id: line.slug,
      name: line.name,
      type: 'area' as const,
      stack: 'pasivos-remunerados',
      data: toChartPoints(
        filterByRange(pasivosBySlug[line.slug] ?? [], pasivosRange),
      ),
    })).filter((s) => !seriesAllZero(s.data))
  }, [pasivosBySlug, pasivosRange])

  const factoresBySlug = useMemo(
    () => ({
      'factor-compras-divisas-privado': factorPrivQ.data,
      'factor-compras-divisas-tesoro': factorTesoroFxQ.data,
      'factor-adelantos-transitorios': factorAdelantosQ.data,
      'factor-utilidades': factorUtilQ.data,
      'factor-resto-tesoro': factorRestoQ.data,
      'factor-pases': factorPasesQ.data,
      'factor-leliq': factorLeliqQ.data,
      'factor-redescuentos': factorRedescQ.data,
      'factor-intereses': factorIntQ.data,
      'factor-lebac': factorLebacQ.data,
      'factor-letras-fiscales-liquidez': factorLefiQ.data,
      'factor-otros': factorOtrosQ.data,
    }),
    [
      factorPrivQ.data,
      factorTesoroFxQ.data,
      factorAdelantosQ.data,
      factorUtilQ.data,
      factorRestoQ.data,
      factorPasesQ.data,
      factorLeliqQ.data,
      factorRedescQ.data,
      factorIntQ.data,
      factorLebacQ.data,
      factorLefiQ.data,
      factorOtrosQ.data,
    ],
  )

  const factoresLoading =
    factorTotalQ.isLoading ||
    factorPrivQ.isLoading ||
    factorTesoroFxQ.isLoading ||
    factorAdelantosQ.isLoading ||
    factorUtilQ.isLoading ||
    factorRestoQ.isLoading ||
    factorPasesQ.isLoading ||
    factorLeliqQ.isLoading ||
    factorRedescQ.isLoading ||
    factorIntQ.isLoading ||
    factorLebacQ.isLoading ||
    factorLefiQ.isLoading ||
    factorOtrosQ.isLoading
  const factoresError =
    factorTotalQ.isError ||
    factorPrivQ.isError ||
    factorTesoroFxQ.isError ||
    factorAdelantosQ.isError ||
    factorUtilQ.isError ||
    factorRestoQ.isError ||
    factorPasesQ.isError ||
    factorLeliqQ.isError ||
    factorRedescQ.isError ||
    factorIntQ.isError ||
    factorLebacQ.isError ||
    factorLefiQ.isError ||
    factorOtrosQ.isError

  const factoresChart = useMemo(() => {
    const bars: TimeSeriesSeries[] = FACTORES_BASE_LINES.map((line) => ({
      id: line.slug,
      name: line.name,
      type: 'bar' as const,
      stack: 'factores-base',
      data: monthlySumFlows(
        filterByRange(factoresBySlug[line.slug] ?? [], factoresRange),
      ),
    })).filter((s) => !seriesAllZero(s.data))
    const total: TimeSeriesSeries = {
      id: 'factor-total',
      name: 'Total',
      type: 'line',
      data: monthlySumFlows(
        filterByRange(factorTotalQ.data ?? [], factoresRange),
      ),
      lineWidth: 2,
      z: 4,
    }
    return [...bars, total]
  }, [factoresBySlug, factorTotalQ.data, factoresRange])

  const tesoroChart = useMemo(
    () => [
      {
        id: 'adelantos-transitorios',
        name: 'Adelantos transitorios',
        type: 'line' as const,
        data: toChartPoints(filterByRange(adelantosQ.data ?? [], tesoroRange)),
      },
      {
        id: 'depositos-tesoro-bcra',
        name: 'Depósitos del Tesoro en el BCRA',
        type: 'line' as const,
        data: toChartPoints(filterByRange(tesoroQ.data ?? [], tesoroRange)),
      },
    ],
    [adelantosQ.data, tesoroQ.data, tesoroRange],
  )

  const lastUpdated =
    reservasStats.lastDate ??
    adelantosStats.lastDate ??
    tesoroStats.lastDate ??
    pasivosKpi.fecha

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Balance del BCRA
          </h1>
          <p className="text-muted-foreground text-xs">
            Reservas, pasivos remunerados y factores de explicación de la base
            monetaria. Stocks en millones de pesos, salvo reservas en dólares.{' '}
            <Link
              to="/economia/reservas"
              className="underline-offset-2 hover:underline"
            >
              Ver reservas
            </Link>
            {' · '}
            <Link
              to="/economia/agregados-monetarios"
              className="underline-offset-2 hover:underline"
            >
              Agregados monetarios
            </Link>
            {' · '}
            <Link
              to="/economia/monetario"
              className="underline-offset-2 hover:underline"
            >
              Monetario
            </Link>
            {' · '}
            <Link
              to="/economia/tasas-activas"
              className="underline-offset-2 hover:underline"
            >
              Tasas activas
            </Link>
            .
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label="Reservas internacionales"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatBalanceUsd(reservasStats.last)
          }
          footer={kpiStockFooter(reservasStats, 'USD')}
          sources={SOURCE_CATALOG}
          panelKey="balance-bcra-kpi-reservas"
        />
        <MapKpi
          label="Adelantos transitorios"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatBalanceArs(adelantosStats.last)
          }
          footer={moneyKpiFooter(
            adelantosStats,
            adelantosStats.lastDate ? formatDate(adelantosStats.lastDate) : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="balance-bcra-kpi-adelantos"
        />
        <MapKpi
          label="Depósitos del Tesoro"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatBalanceArs(tesoroStats.last)
          }
          footer={moneyKpiFooter(
            tesoroStats,
            tesoroStats.lastDate ? formatDate(tesoroStats.lastDate) : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="balance-bcra-kpi-tesoro"
        />
        <MapKpi
          label="Pasivos remunerados"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatBalanceArs(pasivosKpi.value)
          }
          footer={
            pasivosKpi.fecha
              ? `${formatDate(pasivosKpi.fecha)} · letras + pases pasivos + LELIQ`
              : 'letras + pases pasivos + LELIQ'
          }
          sources={SOURCE_CATALOG}
          panelKey="balance-bcra-kpi-pasivos"
        />
      </div>

      <DashboardSection
        title="Pasivos remunerados"
        description="Letras en pesos, letras en moneda extranjera, LELIQ y pases pasivos."
        icon={Stack}
        tone="savings"
      >
        <DashboardPanel
          title="Pasivos remunerados"
          description="Millones de ARS · letras, LELIQ y pases pasivos"
          panelKey="balance-bcra-pasivos"
          loading={pasivosLoading}
          error={
            pasivosError
              ? 'No se pudieron cargar los pasivos remunerados'
              : null
          }
          empty={
            !pasivosLoading &&
            !pasivosError &&
            pasivosChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={pasivosKpi.fecha ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={pasivosRange}
              onChange={(id) => setPasivosRange(id as ChartRange)}
              aria-label="Rango pasivos remunerados"
            />
          }
        >
          <TimeSeriesChart
            series={pasivosChart}
            height={320}
            formatValue={formatMillionScale}
            xAxisYearLabels={!isShortRange(pasivosRange)}
            xAxisMonthLabels={isShortRange(pasivosRange)}
            unionDates
          />
          <MapLegendNote>
            Las letras en moneda extranjera se publican valuadas en pesos. Las
            series que quedan en cero en todo el rango elegido se omiten de la
            leyenda. El paso de LELIQ a pases y luego a letras fiscales se ve
            mejor en 5A o MAX.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Factores de la base"
        description="Suma mensual de los flujos diarios que explican la variación de la base monetaria."
        icon={ChartLine}
        tone="activity"
      >
        <DashboardPanel
          title="Factores de explicación de la base"
          description="Millones de ARS · suma mensual por factor y total"
          panelKey="balance-bcra-factores"
          loading={factoresLoading}
          error={
            factoresError
              ? 'No se pudieron cargar los factores de la base monetaria'
              : null
          }
          empty={
            !factoresLoading &&
            !factoresError &&
            factoresChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={factorTotalQ.data?.at(-1)?.fecha}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={factoresRange}
              onChange={(id) => setFactoresRange(id as ChartRange)}
              aria-label="Rango factores de la base"
            />
          }
        >
          <TimeSeriesChart
            series={factoresChart}
            height={340}
            formatValue={formatMillionScale}
            xAxisYearLabels={!isShortRange(factoresRange)}
            xAxisMonthLabels={isShortRange(factoresRange)}
            unionDates
          />
          <MapLegendNote>
            Cada barra es la suma del mes de un factor diario. Los factores en
            cero durante todo el rango se omiten. La línea es el total de
            factores.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Tesoro y adelantos"
        description="Adelantos transitorios al Gobierno y depósitos del Tesoro en el BCRA."
        icon={Bank}
        tone="public"
      >
        <DashboardPanel
          title="Adelantos y depósitos del Tesoro"
          description="Millones de ARS"
          panelKey="balance-bcra-tesoro"
          loading={adelantosQ.isLoading || tesoroQ.isLoading}
          error={
            adelantosQ.isError || tesoroQ.isError
              ? 'No se pudieron cargar adelantos y depósitos del Tesoro'
              : null
          }
          empty={
            !adelantosQ.isLoading &&
            !tesoroQ.isLoading &&
            !adelantosQ.isError &&
            !tesoroQ.isError &&
            tesoroChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={adelantosStats.lastDate ?? tesoroStats.lastDate ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={tesoroRange}
              onChange={(id) => setTesoroRange(id as ChartRange)}
              aria-label="Rango adelantos y depósitos del Tesoro"
            />
          }
        >
          <TimeSeriesChart
            series={tesoroChart}
            height={280}
            formatValue={formatMillionScale}
            xAxisYearLabels={!isShortRange(tesoroRange)}
            xAxisMonthLabels={isShortRange(tesoroRange)}
            unionDates
          />
        </DashboardPanel>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: 'ArgentinaDatos',
          url: BCRA_SERIES_SOURCES.catalog.url,
          frequency: 'Diaria',
          unit: 'millones de ARS / USD',
          lastDataDate: lastUpdated,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {BCRA_SERIES_FOOTNOTE}
      </p>
    </div>
  )
}
