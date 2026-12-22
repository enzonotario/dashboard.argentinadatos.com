import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChartLine, Percent, Stack } from '@phosphor-icons/react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { filterByRange } from '@/features/economia/lib/range'
import {
  BCRA_SERIES_FOOTNOTE,
  toChartPoints,
} from '@/features/economia/lib/bcra-series'
import {
  AGREGADOS_NOMINAL_LINES,
  AGREGADOS_REAL_LINES,
  deflateByCer,
  formatMoneyKpi,
  formatPercentKpi,
  moneyKpiFooter,
  moneyKpiStats,
  percentKpiFooter,
  percentKpiStats,
  yoyGrowthSeries,
} from '@/features/economia/lib/agregados-monetarios'
import { useBcraSerie } from '@/hooks/economia/use-bcra-series'
import { useCerIndex } from '@/hooks/territorio/useEjecucionProvincial'
import { formatDate, formatMillionScale, formatNumber } from '@/lib/format'
import { BCRA_SERIES_SOURCES } from '@/services/bcra-series'
import type { ChartRange } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'

const SOURCE_CATALOG = [BCRA_SERIES_SOURCES.catalog]

function isShortRange(range: ChartRange): boolean {
  return range === '1M' || range === '6M' || range === '1A'
}

function formatPercentAxis(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${formatNumber(value, { maximumFractionDigits: 0 })}%`
}

export function AgregadosMonetariosPage() {
  const [nominalRange, setNominalRange] = useState<ChartRange>('5A')
  const [realRange, setRealRange] = useState<ChartRange>('5A')
  const [yoyRange, setYoyRange] = useState<ChartRange>('5A')

  const baseQ = useBcraSerie('base-monetaria')
  const m1Q = useBcraSerie('m1')
  const m2Q = useBcraSerie('m2')
  const m3Q = useBcraSerie('m3')
  const m2PrivQ = useBcraSerie('m2-privado')
  const m2VarQ = useBcraSerie('m2-privado-variacion-interanual')
  const cerQ = useCerIndex()

  const baseStats = useMemo(() => moneyKpiStats(baseQ.data), [baseQ.data])
  const m2PrivStats = useMemo(() => moneyKpiStats(m2PrivQ.data), [m2PrivQ.data])
  const m3Stats = useMemo(() => moneyKpiStats(m3Q.data), [m3Q.data])
  const m2VarStats = useMemo(() => percentKpiStats(m2VarQ.data), [m2VarQ.data])

  const kpiLoading =
    baseQ.isLoading || m2PrivQ.isLoading || m3Q.isLoading || m2VarQ.isLoading
  const kpiError =
    baseQ.isError || m2PrivQ.isError || m3Q.isError || m2VarQ.isError

  const nominalBySlug = useMemo(
    () => ({
      'base-monetaria': baseQ.data,
      m1: m1Q.data,
      m2: m2Q.data,
      m3: m3Q.data,
    }),
    [baseQ.data, m1Q.data, m2Q.data, m3Q.data],
  )

  const nominalLoading =
    baseQ.isLoading || m1Q.isLoading || m2Q.isLoading || m3Q.isLoading
  const nominalError =
    baseQ.isError || m1Q.isError || m2Q.isError || m3Q.isError

  const nominalChart = useMemo(() => {
    return AGREGADOS_NOMINAL_LINES.map((line) => ({
      id: line.slug,
      name: line.name,
      type: 'line' as const,
      data: toChartPoints(
        filterByRange(nominalBySlug[line.slug] ?? [], nominalRange),
      ),
    }))
  }, [nominalBySlug, nominalRange])

  const realReady = Boolean(cerQ.data?.length) && !cerQ.isError
  const realLoading = nominalLoading || cerQ.isLoading
  const realError = nominalError

  const realChart = useMemo(() => {
    if (realReady) {
      return AGREGADOS_REAL_LINES.map((line) => ({
        id: `${line.slug}-real`,
        name: line.name,
        type: 'line' as const,
        data: filterByRange(
          deflateByCer(nominalBySlug[line.slug], cerQ.data).map((p) => ({
            fecha: p.date,
            valor: p.value,
          })),
          realRange,
        ).map((p) => ({ date: p.fecha, value: p.valor })),
      }))
    }
    return AGREGADOS_REAL_LINES.map((line) => ({
      id: `${line.slug}-yoy`,
      name: `${line.name} YoY`,
      type: 'line' as const,
      data: filterByRange(
        yoyGrowthSeries(nominalBySlug[line.slug]).map((p) => ({
          fecha: p.date,
          valor: p.value,
        })),
        realRange,
      ).map((p) => ({ date: p.fecha, value: p.valor })),
    }))
  }, [cerQ.data, nominalBySlug, realRange, realReady])

  const yoyChart = useMemo(
    () => [
      {
        id: 'm2-privado-variacion-interanual',
        name: 'M2 privado var. interanual',
        type: 'bar' as const,
        diverging: true,
        data: toChartPoints(filterByRange(m2VarQ.data ?? [], yoyRange)),
      },
    ],
    [m2VarQ.data, yoyRange],
  )

  const lastUpdated =
    baseStats.lastDate ??
    m2PrivStats.lastDate ??
    m3Stats.lastDate ??
    m2VarStats.lastDate

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Agregados monetarios
          </h1>
          <p className="text-muted-foreground text-xs">
            Base monetaria y agregados M1, M2 y M3 publicados por el BCRA, en
            millones de pesos.{' '}
            <Link
              to="/economia/monetario"
              className="underline-offset-2 hover:underline"
            >
              Ver monetario
            </Link>
            {' · '}
            <Link
              to="/economia/balance-bcra"
              className="underline-offset-2 hover:underline"
            >
              Balance del BCRA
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
          label="Base monetaria"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatMoneyKpi(baseStats.last)
          }
          footer={moneyKpiFooter(
            baseStats,
            baseStats.lastDate ? formatDate(baseStats.lastDate) : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="agregados-kpi-base"
        />
        <MapKpi
          label="M2 privado"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatMoneyKpi(m2PrivStats.last)
          }
          footer={moneyKpiFooter(
            m2PrivStats,
            m2PrivStats.lastDate ? formatDate(m2PrivStats.lastDate) : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="agregados-kpi-m2-privado"
        />
        <MapKpi
          label="M3"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatMoneyKpi(m3Stats.last)
          }
          footer={moneyKpiFooter(
            m3Stats,
            m3Stats.lastDate ? formatDate(m3Stats.lastDate) : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="agregados-kpi-m3"
        />
        <MapKpi
          label="M2 privado var. interanual"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatPercentKpi(m2VarStats.last)
          }
          footer={percentKpiFooter(
            m2VarStats,
            m2VarStats.lastDate ? formatDate(m2VarStats.lastDate) : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="agregados-kpi-m2-var"
        />
      </div>

      <DashboardSection
        title="Evolución nominal"
        description="Base monetaria, M1, M2 y M3 en millones de pesos corrientes."
        icon={ChartLine}
        tone="savings"
      >
        <DashboardPanel
          title="Evolución nominal"
          description="Millones de ARS · base monetaria, M1, M2 y M3"
          panelKey="agregados-evolucion-nominal"
          loading={nominalLoading}
          error={
            nominalError ? 'No se pudieron cargar los agregados monetarios' : null
          }
          empty={
            !nominalLoading &&
            !nominalError &&
            nominalChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={lastUpdated ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={nominalRange}
              onChange={(id) => setNominalRange(id as ChartRange)}
              aria-label="Rango evolución nominal"
            />
          }
        >
          <TimeSeriesChart
            series={nominalChart}
            height={320}
            formatValue={formatMillionScale}
            xAxisYearLabels={!isShortRange(nominalRange)}
            xAxisMonthLabels={isShortRange(nominalRange)}
            unionDates
          />
          <MapLegendNote>
            Valores en millones de pesos. M = millones; mil M = miles de
            millones; B = billones.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Términos reales"
        description="Agregados deflactados por el CER, en pesos de la última fecha disponible."
        icon={Stack}
        tone="activity"
      >
        <DashboardPanel
          title="Términos reales"
          description={
            realReady
              ? 'Millones de ARS · deflactado por CER a pesos de la última fecha'
              : '% · variación interanual de cada agregado'
          }
          panelKey="agregados-terminos-reales"
          loading={realLoading}
          error={
            realError ? 'No se pudieron cargar los agregados en términos reales' : null
          }
          empty={
            !realLoading &&
            !realError &&
            realChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={lastUpdated ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={realRange}
              onChange={(id) => setRealRange(id as ChartRange)}
              aria-label="Rango términos reales"
            />
          }
        >
          <TimeSeriesChart
            series={realChart}
            height={300}
            formatValue={realReady ? formatMillionScale : (v) => `${formatNumber(v)}%`}
            yAxisFormatter={realReady ? undefined : formatPercentAxis}
            xAxisYearLabels={!isShortRange(realRange)}
            xAxisMonthLabels={isShortRange(realRange)}
            unionDates
          />
          <MapLegendNote>
            {realReady
              ? 'Cada serie se divide por el CER del mismo día y se reexpresa en pesos de la última fecha con CER. El CER es ArgentinaDatos, con datos de BCRA.'
              : 'Sin CER disponible se muestra la variación interanual de cada agregado.'}
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="M2 privado interanual"
        description="Variación interanual del promedio móvil de 30 días del M2 privado."
        icon={Percent}
        tone="risk"
      >
        <DashboardPanel
          title="M2 privado var. interanual"
          description="% · promedio móvil de 30 días"
          panelKey="agregados-m2-var"
          loading={m2VarQ.isLoading}
          error={
            m2VarQ.isError
              ? 'No se pudo cargar la variación interanual del M2 privado'
              : null
          }
          empty={
            !m2VarQ.isLoading &&
            !m2VarQ.isError &&
            yoyChart[0]!.data.length === 0
          }
          sources={SOURCE_CATALOG}
          updatedAt={m2VarStats.lastDate ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={yoyRange}
              onChange={(id) => setYoyRange(id as ChartRange)}
              aria-label="Rango variación interanual M2 privado"
            />
          }
        >
          <TimeSeriesChart
            series={yoyChart}
            height={260}
            showLegend={false}
            formatValue={(v) => `${formatNumber(v)}%`}
            yAxisFormatter={formatPercentAxis}
            xAxisYearLabels={!isShortRange(yoyRange)}
            xAxisMonthLabels={isShortRange(yoyRange)}
          />
          <MapLegendNote>
            Serie publicada por el BCRA: variación interanual del promedio móvil
            de 30 días del M2 privado.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: 'ArgentinaDatos',
          url: BCRA_SERIES_SOURCES.catalog.url,
          frequency: 'Diaria',
          unit: 'millones de ARS / %',
          lastDataDate: lastUpdated,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {BCRA_SERIES_FOOTNOTE}
      </p>
    </div>
  )
}
