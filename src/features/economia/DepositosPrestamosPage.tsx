import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Buildings, CurrencyDollar, Percent, Stack } from '@phosphor-icons/react'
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
  DEPOSITOS_PESOS_BY_TYPE,
  DEPOSITOS_USD_LINES,
  formatStockArs,
  formatStockUsd,
  kpiStockFooter,
  loanDepositRatio,
  PRESTAMOS_PESOS_BY_LINE,
  stockStats,
  toChartPoints,
  toShareSeries,
} from '@/features/economia/lib/bcra-series'
import { useBcraSerie } from '@/hooks/economia/use-bcra-series'
import { formatMillionScale, formatNumber, formatPercent } from '@/lib/format'
import { BCRA_SERIES_SOURCES } from '@/services/bcra-series'
import type { ChartRange } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'

const SOURCE_CATALOG = [BCRA_SERIES_SOURCES.catalog]

function formatShareAxis(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${formatNumber(value, { maximumFractionDigits: 0 })}%`
}

export function DepositosPrestamosPage() {
  /** Closest CHART_RANGES option to the requested ~3-year default. */
  const [depPesosRange, setDepPesosRange] = useState<ChartRange>('5A')
  const [depUsdRange, setDepUsdRange] = useState<ChartRange>('10A')
  const [prestamosRange, setPrestamosRange] = useState<ChartRange>('5A')
  const [prestamosUsdRange, setPrestamosUsdRange] = useState<ChartRange>('10A')
  const [ratioRange, setRatioRange] = useState<ChartRange>('10A')
  const [prestamosMode, setPrestamosMode] = useState<'nivel' | 'share'>('nivel')

  const depPrivPesosQ = useBcraSerie('depositos-privados-pesos')
  const depPrivUsdQ = useBcraSerie('depositos-privados-usd')
  const prestPrivPesosQ = useBcraSerie('prestamos-privados-pesos')
  const prestPrivUsdQ = useBcraSerie('prestamos-privados-usd')

  const depCcPesosQ = useBcraSerie('depositos-cuentas-corrientes-pesos')
  const depCaPesosQ = useBcraSerie('depositos-cajas-ahorro-pesos')
  const depPfTradQ = useBcraSerie('depositos-plazo-fijo-tradicional-pesos')
  const depPfUvaQ = useBcraSerie('depositos-plazo-fijo-uva-pesos')

  const depCaUsdQ = useBcraSerie('depositos-cajas-ahorro-usd')
  const depPfUsdQ = useBcraSerie('depositos-plazo-fijo-usd')

  const prestAdelantosQ = useBcraSerie('prestamos-adelantos-pesos')
  const prestDocsQ = useBcraSerie('prestamos-documentos-pesos')
  const prestHipQ = useBcraSerie('prestamos-hipotecarios-pesos')
  const prestPrendQ = useBcraSerie('prestamos-prendarios-pesos')
  const prestPersQ = useBcraSerie('prestamos-personales-pesos')
  const prestTarjQ = useBcraSerie('prestamos-tarjetas-pesos')
  const prestOtrosQ = useBcraSerie('prestamos-otros-pesos')

  const kpiLoading =
    depPrivPesosQ.isLoading ||
    depPrivUsdQ.isLoading ||
    prestPrivPesosQ.isLoading ||
    prestPrivUsdQ.isLoading
  const kpiError =
    depPrivPesosQ.isError ||
    depPrivUsdQ.isError ||
    prestPrivPesosQ.isError ||
    prestPrivUsdQ.isError

  const depPrivPesosStats = useMemo(
    () => stockStats(depPrivPesosQ.data),
    [depPrivPesosQ.data],
  )
  const depPrivUsdStats = useMemo(
    () => stockStats(depPrivUsdQ.data),
    [depPrivUsdQ.data],
  )
  const prestPrivPesosStats = useMemo(
    () => stockStats(prestPrivPesosQ.data),
    [prestPrivPesosQ.data],
  )
  const prestPrivUsdStats = useMemo(
    () => stockStats(prestPrivUsdQ.data),
    [prestPrivUsdQ.data],
  )

  const lastUpdated =
    depPrivPesosStats.lastDate ??
    depPrivUsdStats.lastDate ??
    prestPrivPesosStats.lastDate ??
    prestPrivUsdStats.lastDate

  const depositosPesosByType = useMemo(() => {
    const bySlug = {
      'depositos-cuentas-corrientes-pesos': depCcPesosQ.data,
      'depositos-cajas-ahorro-pesos': depCaPesosQ.data,
      'depositos-plazo-fijo-tradicional-pesos': depPfTradQ.data,
      'depositos-plazo-fijo-uva-pesos': depPfUvaQ.data,
    } as const
    return DEPOSITOS_PESOS_BY_TYPE.map((item) => ({
      id: item.slug,
      name: item.name,
      type: 'area' as const,
      stack: 'depositos-pesos',
      data: toChartPoints(filterByRange(bySlug[item.slug] ?? [], depPesosRange)),
    }))
  }, [
    depCcPesosQ.data,
    depCaPesosQ.data,
    depPfTradQ.data,
    depPfUvaQ.data,
    depPesosRange,
  ])

  const depositosUsdLines = useMemo(() => {
    const bySlug = {
      'depositos-privados-usd': depPrivUsdQ.data,
      'depositos-cajas-ahorro-usd': depCaUsdQ.data,
      'depositos-plazo-fijo-usd': depPfUsdQ.data,
    } as const
    return DEPOSITOS_USD_LINES.map((item) => ({
      id: item.slug,
      name: item.name,
      type: 'line' as const,
      data: toChartPoints(filterByRange(bySlug[item.slug] ?? [], depUsdRange)),
    }))
  }, [depPrivUsdQ.data, depCaUsdQ.data, depPfUsdQ.data, depUsdRange])

  const prestamosPesosNivel = useMemo(() => {
    const bySlug = {
      'prestamos-adelantos-pesos': prestAdelantosQ.data,
      'prestamos-documentos-pesos': prestDocsQ.data,
      'prestamos-hipotecarios-pesos': prestHipQ.data,
      'prestamos-prendarios-pesos': prestPrendQ.data,
      'prestamos-personales-pesos': prestPersQ.data,
      'prestamos-tarjetas-pesos': prestTarjQ.data,
      'prestamos-otros-pesos': prestOtrosQ.data,
    } as const
    return PRESTAMOS_PESOS_BY_LINE.map((item) => ({
      id: item.slug,
      name: item.name,
      data: toChartPoints(
        filterByRange(bySlug[item.slug] ?? [], prestamosRange),
      ),
    }))
  }, [
    prestAdelantosQ.data,
    prestDocsQ.data,
    prestHipQ.data,
    prestPrendQ.data,
    prestPersQ.data,
    prestTarjQ.data,
    prestOtrosQ.data,
    prestamosRange,
  ])

  const prestamosPesosChart = useMemo(() => {
    if (prestamosMode === 'share') return toShareSeries(prestamosPesosNivel)
    return prestamosPesosNivel.map((s) => ({
      ...s,
      type: 'area' as const,
      stack: 'prestamos-pesos',
    }))
  }, [prestamosMode, prestamosPesosNivel])

  const prestamosUsdChart = useMemo(
    () => [
      {
        id: 'prestamos-privados-usd',
        name: 'Préstamos privados USD',
        type: 'line' as const,
        data: toChartPoints(
          filterByRange(prestPrivUsdQ.data ?? [], prestamosUsdRange),
        ),
      },
    ],
    [prestPrivUsdQ.data, prestamosUsdRange],
  )

  const ratioChart = useMemo(
    () => [
      {
        id: 'ratio-prestamos-depositos',
        name: 'Préstamos / depósitos',
        type: 'line' as const,
        data: filterByRange(
          loanDepositRatio(prestPrivPesosQ.data, depPrivPesosQ.data).map(
            (p) => ({ fecha: p.date, valor: p.value }),
          ),
          ratioRange,
        ).map((p) => ({ date: p.fecha, value: p.valor })),
      },
    ],
    [prestPrivPesosQ.data, depPrivPesosQ.data, ratioRange],
  )

  const depPesosLoading =
    depCcPesosQ.isLoading ||
    depCaPesosQ.isLoading ||
    depPfTradQ.isLoading ||
    depPfUvaQ.isLoading
  const depPesosError =
    depCcPesosQ.isError ||
    depCaPesosQ.isError ||
    depPfTradQ.isError ||
    depPfUvaQ.isError

  const depUsdLoading =
    depPrivUsdQ.isLoading || depCaUsdQ.isLoading || depPfUsdQ.isLoading
  const depUsdError =
    depPrivUsdQ.isError || depCaUsdQ.isError || depPfUsdQ.isError

  const prestamosLoading =
    prestAdelantosQ.isLoading ||
    prestDocsQ.isLoading ||
    prestHipQ.isLoading ||
    prestPrendQ.isLoading ||
    prestPersQ.isLoading ||
    prestTarjQ.isLoading ||
    prestOtrosQ.isLoading
  const prestamosError =
    prestAdelantosQ.isError ||
    prestDocsQ.isError ||
    prestHipQ.isError ||
    prestPrendQ.isError ||
    prestPersQ.isError ||
    prestTarjQ.isError ||
    prestOtrosQ.isError

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Depósitos y préstamos
          </h1>
          <p className="text-muted-foreground text-xs">
            Stocks diarios del BCRA para el sector privado no financiero, en
            millones de pesos y dólares.{' '}
            <Link
              to="/economia/tasas-activas"
              className="underline-offset-2 hover:underline"
            >
              Ver tasas activas
            </Link>
            .
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label="Depósitos privados · ARS"
          loading={kpiLoading}
          displayValue={
            kpiError
              ? 'Error al cargar'
              : formatStockArs(depPrivPesosStats.last)
          }
          footer={kpiStockFooter(depPrivPesosStats, 'ARS')}
          sources={SOURCE_CATALOG}
          panelKey="dep-prest-kpi-depositos-pesos"
        />
        <MapKpi
          label="Depósitos privados · USD"
          loading={kpiLoading}
          displayValue={
            kpiError ? 'Error al cargar' : formatStockUsd(depPrivUsdStats.last)
          }
          footer={kpiStockFooter(depPrivUsdStats, 'USD')}
          sources={SOURCE_CATALOG}
          panelKey="dep-prest-kpi-depositos-usd"
        />
        <MapKpi
          label="Préstamos privados · ARS"
          loading={kpiLoading}
          displayValue={
            kpiError
              ? 'Error al cargar'
              : formatStockArs(prestPrivPesosStats.last)
          }
          footer={kpiStockFooter(prestPrivPesosStats, 'ARS')}
          sources={SOURCE_CATALOG}
          panelKey="dep-prest-kpi-prestamos-pesos"
        />
        <MapKpi
          label="Préstamos privados · USD"
          loading={kpiLoading}
          displayValue={
            kpiError
              ? 'Error al cargar'
              : formatStockUsd(prestPrivUsdStats.last)
          }
          footer={kpiStockFooter(prestPrivUsdStats, 'USD')}
          sources={SOURCE_CATALOG}
          panelKey="dep-prest-kpi-prestamos-usd"
        />
      </div>

      <DashboardSection
        title="Depósitos en pesos"
        description="Composición por tipo de cuenta del sector privado no financiero."
        icon={Stack}
        tone="savings"
      >
        <DashboardPanel
          title="Depósitos en pesos por tipo"
          description="Millones de ARS · cuentas corrientes, cajas de ahorro y plazos fijos"
          panelKey="dep-prest-depositos-pesos"
          loading={depPesosLoading}
          error={depPesosError ? 'No se pudieron cargar los depósitos en pesos' : null}
          empty={
            !depPesosLoading &&
            !depPesosError &&
            depositosPesosByType.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={lastUpdated ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={depPesosRange}
              onChange={(id) => setDepPesosRange(id as ChartRange)}
              aria-label="Rango depósitos pesos"
            />
          }
        >
          <TimeSeriesChart
            series={depositosPesosByType}
            height={300}
            formatValue={formatMillionScale}
            xAxisYearLabels
            unionDates
          />
          <MapLegendNote>
            Valores en millones de pesos. El apilado suma los principales tipos
            de depósito en moneda local.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Depósitos en dólares"
        description="Evolución del stock en moneda extranjera (dolarización de depósitos)."
        icon={CurrencyDollar}
        tone="fx"
      >
        <DashboardPanel
          title="Depósitos en USD"
          description="Millones de USD · total, cajas de ahorro y plazo fijo"
          panelKey="dep-prest-depositos-usd"
          loading={depUsdLoading}
          error={depUsdError ? 'No se pudieron cargar los depósitos en USD' : null}
          empty={
            !depUsdLoading &&
            !depUsdError &&
            depositosUsdLines.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={depPrivUsdStats.lastDate ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={depUsdRange}
              onChange={(id) => setDepUsdRange(id as ChartRange)}
              aria-label="Rango depósitos USD"
            />
          }
        >
          <TimeSeriesChart
            series={depositosUsdLines}
            height={300}
            formatValue={formatMillionScale}
            xAxisYearLabels
            unionDates
          />
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Préstamos en pesos"
        description="Líneas de crédito al sector privado en moneda local."
        icon={Buildings}
        tone="savings"
      >
        <DashboardPanel
          title="Préstamos en pesos por línea"
          description="Millones de ARS · o participación porcentual del total"
          panelKey="dep-prest-prestamos-pesos"
          loading={prestamosLoading}
          error={
            prestamosError ? 'No se pudieron cargar los préstamos en pesos' : null
          }
          empty={
            !prestamosLoading &&
            !prestamosError &&
            prestamosPesosChart.every((s) => s.data.length === 0)
          }
          sources={SOURCE_CATALOG}
          updatedAt={prestPrivPesosStats.lastDate ?? undefined}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <SegmentedTabs
                tabs={[
                  { id: 'nivel', label: 'Nivel' },
                  { id: 'share', label: 'Participación %' },
                ]}
                value={prestamosMode}
                onChange={(id) => setPrestamosMode(id as 'nivel' | 'share')}
                aria-label="Modo préstamos pesos"
              />
              <SegmentedTabs
                tabs={[...CHART_RANGES]}
                value={prestamosRange}
                onChange={(id) => setPrestamosRange(id as ChartRange)}
                aria-label="Rango préstamos pesos"
              />
            </div>
          }
        >
          <TimeSeriesChart
            series={prestamosPesosChart}
            height={320}
            formatValue={
              prestamosMode === 'share'
                ? (v) => formatPercent(v, false)
                : formatMillionScale
            }
            yAxisFormatter={
              prestamosMode === 'share' ? formatShareAxis : undefined
            }
            xAxisYearLabels
            unionDates
          />
          <MapLegendNote>
            {prestamosMode === 'share'
              ? 'Participación de cada línea sobre el total diario de las series mostradas.'
              : 'Valores en millones de pesos. Incluye adelantos, documentos, hipotecarios, prendarios, personales, tarjetas y otros.'}
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Préstamos en dólares"
        description="Stock total de préstamos privados en moneda extranjera."
        icon={CurrencyDollar}
        tone="fx"
      >
        <DashboardPanel
          title="Préstamos privados en USD"
          description="Millones de USD"
          panelKey="dep-prest-prestamos-usd"
          loading={prestPrivUsdQ.isLoading}
          error={
            prestPrivUsdQ.isError
              ? 'No se pudieron cargar los préstamos en USD'
              : null
          }
          empty={
            !prestPrivUsdQ.isLoading &&
            !prestPrivUsdQ.isError &&
            prestamosUsdChart[0]!.data.length === 0
          }
          sources={SOURCE_CATALOG}
          updatedAt={prestPrivUsdStats.lastDate ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={prestamosUsdRange}
              onChange={(id) => setPrestamosUsdRange(id as ChartRange)}
              aria-label="Rango préstamos USD"
            />
          }
        >
          <TimeSeriesChart
            series={prestamosUsdChart}
            height={260}
            showLegend={false}
            formatValue={formatMillionScale}
            xAxisYearLabels
          />
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Ratio préstamos / depósitos"
        description="Relación entre préstamos y depósitos privados en pesos."
        icon={Percent}
        tone="risk"
      >
        <DashboardPanel
          title="Préstamos / depósitos (pesos)"
          description="Ratio en % · stocks privados en moneda local"
          panelKey="dep-prest-ratio"
          loading={prestPrivPesosQ.isLoading || depPrivPesosQ.isLoading}
          error={
            prestPrivPesosQ.isError || depPrivPesosQ.isError
              ? 'No se pudo calcular el ratio'
              : null
          }
          empty={
            !prestPrivPesosQ.isLoading &&
            !depPrivPesosQ.isLoading &&
            !prestPrivPesosQ.isError &&
            !depPrivPesosQ.isError &&
            ratioChart[0]!.data.length === 0
          }
          sources={SOURCE_CATALOG}
          updatedAt={lastUpdated ?? undefined}
          actions={
            <SegmentedTabs
              tabs={[...CHART_RANGES]}
              value={ratioRange}
              onChange={(id) => setRatioRange(id as ChartRange)}
              aria-label="Rango ratio"
            />
          }
        >
          <TimeSeriesChart
            series={ratioChart}
            height={260}
            showLegend={false}
            formatValue={(v) => formatPercent(v, false)}
            yAxisFormatter={formatShareAxis}
            xAxisYearLabels
          />
          <MapLegendNote>
            Ratio = préstamos privados en pesos / depósitos privados en pesos.
          </MapLegendNote>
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
