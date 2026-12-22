import { useMemo, useState } from 'react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { MapKpi, MapLegendNote } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { filterByRange } from '@/features/economia/lib/range'
import {
  BANDAS_SINCE,
  bandasKpis,
  BCRA_SERIES_FOOTNOTE,
  buildBandasChartSeries,
  formatBandPercent,
  formatFxKpi,
} from '@/features/economia/lib/bcra-series'
import { useBcraSerie } from '@/hooks/economia/use-bcra-series'
import { useChartThemeTokens } from '@/lib/chart-theme'
import { formatArsPrice, formatDate } from '@/lib/format'
import { BCRA_SERIES_SOURCES } from '@/services/bcra-series'
import type { ChartRange } from '@/types/economia'
import { CHART_RANGES } from '@/types/economia'
import { ChartLine } from '@phosphor-icons/react'

const SOURCE_BANDAS = [BCRA_SERIES_SOURCES.serie('tipo-cambio-mayorista')]

function sinceBandas<T extends { fecha: string }>(rows: T[] | undefined): T[] {
  return (rows ?? []).filter((p) => p.fecha >= BANDAS_SINCE)
}

/** Bands exist since 2025-04, so multi-year ranges add nothing. */
const BANDAS_RANGES = CHART_RANGES.filter((r) => r.id !== '5A' && r.id !== '10A')

export function BandasCambiariasPanel() {
  const [range, setRange] = useState<ChartRange>('MAX')
  const [showMinorista, setShowMinorista] = useState(true)
  const tokens = useChartThemeTokens()

  const mayoristaQ = useBcraSerie('tipo-cambio-mayorista')
  const minoristaQ = useBcraSerie('tipo-cambio-minorista')
  const inferiorQ = useBcraSerie('banda-inferior')
  const superiorQ = useBcraSerie('banda-superior')

  const loading =
    mayoristaQ.isLoading ||
    inferiorQ.isLoading ||
    superiorQ.isLoading ||
    (showMinorista && minoristaQ.isLoading)
  const error =
    mayoristaQ.isError || inferiorQ.isError || superiorQ.isError

  const mayorista = useMemo(
    () => sinceBandas(mayoristaQ.data),
    [mayoristaQ.data],
  )
  const minorista = useMemo(
    () => sinceBandas(minoristaQ.data),
    [minoristaQ.data],
  )
  const inferior = useMemo(
    () => sinceBandas(inferiorQ.data),
    [inferiorQ.data],
  )
  const superior = useMemo(
    () => sinceBandas(superiorQ.data),
    [superiorQ.data],
  )

  const kpis = useMemo(
    () => bandasKpis(mayorista, inferior, superior),
    [mayorista, inferior, superior],
  )

  const chartSeries = useMemo(() => {
    const cut = (rows: typeof mayorista) => filterByRange(rows, range)
    return buildBandasChartSeries({
      inferior: cut(inferior),
      superior: cut(superior),
      mayorista: cut(mayorista),
      minorista: cut(minorista),
      showMinorista,
      bandColor: tokens.muted,
    })
  }, [
    inferior,
    superior,
    mayorista,
    minorista,
    range,
    showMinorista,
    tokens.muted,
  ])

  const empty =
    !loading &&
    !error &&
    chartSeries.filter((s) => s.name).every((s) => s.data.length === 0)

  return (
    <DashboardSection
      title="Bandas cambiarias"
      description="Tipo de cambio mayorista dentro del corredor de flotación del BCRA (desde abril 2025)."
      icon={ChartLine}
      tone="fx"
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label="Mayorista"
          loading={loading}
          displayValue={error ? 'Error al cargar' : formatFxKpi(kpis.mayorista)}
          footer={kpis.fecha ? formatDate(kpis.fecha) : '—'}
          sources={SOURCE_BANDAS}
          panelKey="bandas-kpi-mayorista"
        />
        <MapKpi
          label="Techo de la banda"
          loading={loading}
          displayValue={error ? 'Error al cargar' : formatFxKpi(kpis.techo)}
          footer={kpis.fecha ? formatDate(kpis.fecha) : '—'}
          sources={SOURCE_BANDAS}
          panelKey="bandas-kpi-techo"
        />
        <MapKpi
          label="Distancia al techo"
          loading={loading}
          displayValue={
            error ? 'Error al cargar' : formatBandPercent(kpis.distanciaTecho)
          }
          footer="(techo / mayorista − 1)"
          sources={SOURCE_BANDAS}
          panelKey="bandas-kpi-distancia"
        />
        <MapKpi
          label="Posición en la banda"
          loading={loading}
          displayValue={
            error ? 'Error al cargar' : formatBandPercent(kpis.posicionBanda)
          }
          footer="0% = piso · 100% = techo"
          sources={SOURCE_BANDAS}
          panelKey="bandas-kpi-posicion"
        />
      </div>

      <DashboardPanel
        title="Mayorista dentro de la banda"
        description="Corredor piso–techo y tipo de cambio mayorista (BCRA)"
        panelKey="bandas-cambiarias"
        loading={loading}
        error={error ? 'No se pudieron cargar las bandas cambiarias' : null}
        empty={empty}
        sources={SOURCE_BANDAS}
        updatedAt={kpis.fecha ?? undefined}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              tabs={[
                { id: 'con', label: 'Con minorista' },
                { id: 'sin', label: 'Solo mayorista' },
              ]}
              value={showMinorista ? 'con' : 'sin'}
              onChange={(id) => setShowMinorista(id === 'con')}
              aria-label="Minorista"
            />
            <SegmentedTabs
              tabs={BANDAS_RANGES}
              value={range}
              onChange={(id) => setRange(id as ChartRange)}
              aria-label="Rango bandas"
            />
          </div>
        }
      >
        <TimeSeriesChart
          series={chartSeries}
          height={300}
          formatValue={formatArsPrice}
          unionDates
          xAxisMonthLabels
        />
        <MapLegendNote>
          El área sombreada es el corredor entre banda inferior y superior. La
          línea principal es el tipo de cambio mayorista. {BCRA_SERIES_FOOTNOTE}
        </MapLegendNote>
      </DashboardPanel>
    </DashboardSection>
  )
}
