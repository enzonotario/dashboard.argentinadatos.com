import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChartBar, ChartLine, Percent } from '@phosphor-icons/react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { filterByRange } from '@/features/economia/lib/range'
import {
  BCRA_SERIES_FOOTNOTE,
  toChartPoints,
} from '@/features/economia/lib/bcra-series'
import {
  formatTna,
  inflationYoYPoints,
  latestMonthlyBars,
  realRateSeries,
  TASAS_ACTIVAS_DAILY,
  TASAS_ACTIVAS_MONTHLY,
  TASAS_ACTIVAS_REAL_LINES,
  tasaKpiFooter,
  tasaKpiStats,
} from '@/features/economia/lib/tasas-activas'
import { useBcraSerie } from '@/hooks/economia/use-bcra-series'
import { useInflacionInteranual } from '@/hooks/economia/use-inflacion'
import { formatSeriesDate } from '@/lib/date-granularity'
import { formatDate, formatNumber } from '@/lib/format'
import { BCRA_SERIES_SOURCES } from '@/services/bcra-series'
import type { ChartRange } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'

const SOURCE_CATALOG = [BCRA_SERIES_SOURCES.catalog]

function formatTnaAxis(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${formatNumber(value, { maximumFractionDigits: 0 })}%`
}

/** Short ranges span about a year, so month labels read better than years. */
function isShortRange(range: ChartRange): boolean {
  return range === '1M' || range === '6M' || range === '1A'
}

export function TasasActivasPage() {
  const [monthlyRange, setMonthlyRange] = useState<ChartRange>('5A')
  const [dailyRange, setDailyRange] = useState<ChartRange>('1A')
  const [realRange, setRealRange] = useState<ChartRange>('5A')

  const personalesQ = useBcraSerie('tasa-personales')
  const tarjetasQ = useBcraSerie('tasa-tarjetas')
  const hipUvaQ = useBcraSerie('tasa-hipotecarios-uva')
  const adelantosEmpQ = useBcraSerie('tasa-adelantos-empresas')
  const baibarQ = useBcraSerie('tasa-baibar')

  const adelantosQ = useBcraSerie('tasa-adelantos')
  const documentosQ = useBcraSerie('tasa-documentos')
  const hipotecariosQ = useBcraSerie('tasa-hipotecarios')
  const prendariosQ = useBcraSerie('tasa-prendarios')
  const personalesFijaQ = useBcraSerie('tasa-personales-fija')

  const inflacionYoYQ = useInflacionInteranual()

  const personalesStats = useMemo(
    () => tasaKpiStats(personalesQ.data),
    [personalesQ.data],
  )
  const tarjetasStats = useMemo(
    () => tasaKpiStats(tarjetasQ.data),
    [tarjetasQ.data],
  )
  const hipUvaStats = useMemo(() => tasaKpiStats(hipUvaQ.data), [hipUvaQ.data])
  const adelantosEmpStats = useMemo(
    () => tasaKpiStats(adelantosEmpQ.data),
    [adelantosEmpQ.data],
  )

  const kpiLoading =
    personalesQ.isLoading ||
    tarjetasQ.isLoading ||
    hipUvaQ.isLoading ||
    adelantosEmpQ.isLoading
  const kpiError =
    personalesQ.isError ||
    tarjetasQ.isError ||
    hipUvaQ.isError ||
    adelantosEmpQ.isError

  const monthlyBySlug = useMemo(
    () => ({
      'tasa-adelantos': adelantosQ.data,
      'tasa-documentos': documentosQ.data,
      'tasa-hipotecarios': hipotecariosQ.data,
      'tasa-hipotecarios-uva': hipUvaQ.data,
      'tasa-prendarios': prendariosQ.data,
      'tasa-personales-fija': personalesFijaQ.data,
      'tasa-tarjetas': tarjetasQ.data,
    }),
    [
      adelantosQ.data,
      documentosQ.data,
      hipotecariosQ.data,
      hipUvaQ.data,
      prendariosQ.data,
      personalesFijaQ.data,
      tarjetasQ.data,
    ],
  )

  const monthlyLoading =
    adelantosQ.isLoading ||
    documentosQ.isLoading ||
    hipotecariosQ.isLoading ||
    hipUvaQ.isLoading ||
    prendariosQ.isLoading ||
    personalesFijaQ.isLoading ||
    tarjetasQ.isLoading
  const monthlyError =
    adelantosQ.isError ||
    documentosQ.isError ||
    hipotecariosQ.isError ||
    hipUvaQ.isError ||
    prendariosQ.isError ||
    personalesFijaQ.isError ||
    tarjetasQ.isError

  const barItems = useMemo(
    () => latestMonthlyBars(monthlyBySlug),
    [monthlyBySlug],
  )

  const monthlyChart = useMemo(() => {
    return TASAS_ACTIVAS_MONTHLY.map((line) => ({
      id: line.slug,
      name: line.name,
      type: 'line' as const,
      data: toChartPoints(
        filterByRange(monthlyBySlug[line.slug] ?? [], monthlyRange),
      ),
    }))
  }, [monthlyBySlug, monthlyRange])

  const dailyBySlug = useMemo(
    () => ({
      'tasa-personales': personalesQ.data,
      'tasa-adelantos-empresas': adelantosEmpQ.data,
      'tasa-baibar': baibarQ.data,
    }),
    [personalesQ.data, adelantosEmpQ.data, baibarQ.data],
  )

  const dailyLoading =
    personalesQ.isLoading || adelantosEmpQ.isLoading || baibarQ.isLoading
  const dailyError =
    personalesQ.isError || adelantosEmpQ.isError || baibarQ.isError

  const dailyChart = useMemo(() => {
    return TASAS_ACTIVAS_DAILY.map((line) => ({
      id: line.slug,
      name: line.name,
      type: 'line' as const,
      data: toChartPoints(
        filterByRange(dailyBySlug[line.slug] ?? [], dailyRange),
      ),
    }))
  }, [dailyBySlug, dailyRange])

  const realBySlug = useMemo(
    () => ({
      'tasa-personales-fija': personalesFijaQ.data,
      'tasa-tarjetas': tarjetasQ.data,
      'tasa-documentos': documentosQ.data,
    }),
    [personalesFijaQ.data, tarjetasQ.data, documentosQ.data],
  )

  const realLoading =
    personalesFijaQ.isLoading ||
    tarjetasQ.isLoading ||
    documentosQ.isLoading ||
    inflacionYoYQ.isLoading
  const realError =
    personalesFijaQ.isError ||
    tarjetasQ.isError ||
    documentosQ.isError ||
    inflacionYoYQ.isError

  const nominalVsInflation = useMemo(() => {
    const lines = TASAS_ACTIVAS_REAL_LINES.map((line) => ({
      id: `${line.slug}-tna`,
      name: `${line.name} TNA`,
      type: 'line' as const,
      data: toChartPoints(
        filterByRange(realBySlug[line.slug] ?? [], realRange),
      ),
    }))
    return [
      ...lines,
      {
        id: 'inflacion-interanual',
        name: 'Inflación interanual',
        type: 'line' as const,
        data: inflationYoYPoints(
          filterByRange(inflacionYoYQ.data ?? [], realRange),
        ),
      },
    ]
  }, [realBySlug, inflacionYoYQ.data, realRange])

  const realRateChart = useMemo(() => {
    return TASAS_ACTIVAS_REAL_LINES.map((line) => ({
      id: `${line.slug}-real`,
      name: `${line.name} real`,
      type: 'bar' as const,
      diverging: true,
      data: filterByRange(
        realRateSeries(realBySlug[line.slug], inflacionYoYQ.data).map((p) => ({
          fecha: p.date,
          valor: p.value,
        })),
        realRange,
      ).map((p) => ({ date: p.fecha, value: p.valor })),
    }))
  }, [realBySlug, inflacionYoYQ.data, realRange])

  const lastUpdated =
    personalesStats.lastDate ??
    adelantosEmpStats.lastDate ??
    tarjetasStats.lastDate ??
    hipUvaStats.lastDate
  const monthlyDates = useMemo(
    () => (tarjetasQ.data ?? []).map((p) => p.fecha),
    [tarjetasQ.data],
  )

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Tasas activas</h1>
          <p className="text-muted-foreground text-xs">
            Tasas de interés de préstamos del BCRA por línea de crédito, en %
            TNA. Las series diarias y mensuales se publican por separado.{' '}
            <Link
              to="/economia/depositos-prestamos"
              className="underline-offset-2 hover:underline"
            >
              Ver depósitos y préstamos
            </Link>
            {' · '}
            <Link
              to="/economia/balance-bcra"
              className="underline-offset-2 hover:underline"
            >
              Balance del BCRA
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label="Personales"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatTna(personalesStats.last)
          }
          footer={tasaKpiFooter(
            personalesStats,
            personalesStats.lastDate
              ? formatDate(personalesStats.lastDate)
              : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="tasas-activas-kpi-personales"
        />
        <MapKpi
          label="Tarjetas"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatTna(tarjetasStats.last)
          }
          footer={tasaKpiFooter(
            tarjetasStats,
            tarjetasStats.lastDate
              ? formatSeriesDate(tarjetasStats.lastDate, monthlyDates)
              : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="tasas-activas-kpi-tarjetas"
        />
        <MapKpi
          label="Hipotecarios UVA"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatTna(hipUvaStats.last)
          }
          footer={tasaKpiFooter(
            hipUvaStats,
            hipUvaStats.lastDate
              ? formatSeriesDate(hipUvaStats.lastDate, monthlyDates)
              : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="tasas-activas-kpi-hipotecarios-uva"
        />
        <MapKpi
          label="Adelantos empresas"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatTna(adelantosEmpStats.last)
          }
          footer={tasaKpiFooter(
            adelantosEmpStats,
            adelantosEmpStats.lastDate
              ? formatDate(adelantosEmpStats.lastDate)
              : '—',
          )}
          sources={SOURCE_CATALOG}
          panelKey="tasas-activas-kpi-adelantos-empresas"
        />
      </div>

      <DashboardSection
        title="Tasa por línea"
        description="Último valor mensual de cada línea de crédito, en % TNA."
        icon={ChartBar}
        tone="risk"
      >
        <DashboardPanel
          title="Tasa por línea"
          description="% TNA · último dato mensual de cada línea"
          panelKey="tasas-activas-por-linea"
          loading={monthlyLoading}
          error={
            monthlyError ? 'No se pudieron cargar las tasas mensuales' : null
          }
          empty={!monthlyLoading && !monthlyError && barItems.length === 0}
          sources={SOURCE_CATALOG}
          updatedAt={tarjetasStats.lastDate ?? undefined}
          updatedAtDates={monthlyDates}
        >
          <HorizontalBarChart
            items={barItems}
            unit="% TNA"
            labelWidth={120}
            valueFormatter={(v) => formatNumber(v)}
            axisFormatter={formatTnaAxis}
          />
          <MapLegendNote>
            Ordenadas de mayor a menor según el último dato publicado de cada
            serie mensual.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Evolución"
        description="Series mensuales de tasas activas por línea de crédito."
        icon={ChartLine}
        tone="savings"
      >
        <DashboardPanel
          title="Evolución"
          description="% TNA · series mensuales"
          panelKey="tasas-activas-evolucion"
          loading={monthlyLoading}
          error={
            monthlyError ? 'No se pudieron cargar las tasas mensuales' : null
          }
          empty={
            !monthlyLoading &&
            !monthlyError &&
            monthlyChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={tarjetasStats.lastDate ?? undefined}
          updatedAtDates={monthlyDates}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={monthlyRange}
              onChange={(id) => setMonthlyRange(id as ChartRange)}
              aria-label="Rango evolución tasas mensuales"
            />
          }
        >
          <TimeSeriesChart
            series={monthlyChart}
            height={320}
            formatValue={(v) => `${formatNumber(v)}%`}
            yAxisFormatter={formatTnaAxis}
            xAxisYearLabels={!isShortRange(monthlyRange)}
            xAxisMonthLabels={isShortRange(monthlyRange)}
            unionDates
          />
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Tasas diarias"
        description="Personales, adelantos a empresas y préstamos entre bancos (BAIBAR)."
        icon={ChartLine}
        tone="fx"
      >
        <DashboardPanel
          title="Tasas diarias"
          description="% TNA · personales, adelantos empresas y BAIBAR"
          panelKey="tasas-activas-diarias"
          loading={dailyLoading}
          error={dailyError ? 'No se pudieron cargar las tasas diarias' : null}
          empty={
            !dailyLoading &&
            !dailyError &&
            dailyChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={personalesStats.lastDate ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={dailyRange}
              onChange={(id) => setDailyRange(id as ChartRange)}
              aria-label="Rango tasas diarias"
            />
          }
        >
          <TimeSeriesChart
            series={dailyChart}
            height={300}
            formatValue={(v) => `${formatNumber(v)}%`}
            yAxisFormatter={formatTnaAxis}
            xAxisYearLabels={!isShortRange(dailyRange)}
            xAxisMonthLabels={isShortRange(dailyRange)}
            unionDates
          />
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Tasa real"
        description="TNA mensual frente a la inflación interanual y tasa real aproximada."
        icon={Percent}
        tone="risk"
      >
        <DashboardPanel
          title="Tasa real"
          description="% · TNA vs inflación interanual y tasa real aproximada"
          panelKey="tasas-activas-real"
          loading={realLoading}
          error={
            realError
              ? 'No se pudo calcular la tasa real'
              : null
          }
          empty={
            !realLoading &&
            !realError &&
            realRateChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={tarjetasStats.lastDate ?? undefined}
          updatedAtDates={monthlyDates}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={realRange}
              onChange={(id) => setRealRange(id as ChartRange)}
              aria-label="Rango tasa real"
            />
          }
        >
          <TimeSeriesChart
            series={nominalVsInflation}
            height={280}
            formatValue={(v) => `${formatNumber(v)}%`}
            yAxisFormatter={formatTnaAxis}
            xAxisYearLabels={!isShortRange(realRange)}
            xAxisMonthLabels={isShortRange(realRange)}
            unionDates
          />
          <TimeSeriesChart
            series={realRateChart}
            height={240}
            formatValue={(v) => `${formatNumber(v)}%`}
            yAxisFormatter={formatTnaAxis}
            xAxisYearLabels={!isShortRange(realRange)}
            xAxisMonthLabels={isShortRange(realRange)}
            unionDates
          />
          <MapLegendNote>
            Tasa real aproximada = (1 + TNA/100) / (1 + inflación interanual/100)
            − 1. Se alinea cada TNA mensual con la inflación interanual del mismo
            mes. El resultado es una aproximación: la TNA no es una tasa efectiva
            anual y la inflación publicada puede rezagarse respecto del mes de la
            tasa. Inflación: ArgentinaDatos, con datos de INDEC.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: 'ArgentinaDatos',
          url: BCRA_SERIES_SOURCES.catalog.url,
          frequency: 'Diaria y mensual',
          unit: '% TNA',
          lastDataDate: lastUpdated,
        }}
        dates={
          personalesStats.lastDate || adelantosEmpStats.lastDate
            ? undefined
            : monthlyDates
        }
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {BCRA_SERIES_FOOTNOTE}
      </p>
    </div>
  )
}
