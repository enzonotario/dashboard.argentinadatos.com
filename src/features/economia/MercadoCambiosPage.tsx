import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowsLeftRight, ChartBar, Stack } from '@phosphor-icons/react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DashboardSection } from '@/components/layout/DashboardSection'
import {
  MapKpi,
  MapLegendNote,
  MapSelect,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { MercadoCambiosDesgloseTable } from '@/features/economia/components/MercadoCambiosDesgloseTable'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  MERCADO_CAMBIOS_FOOTNOTE,
  MERCADO_CAMBIOS_RANGES,
  MERCADO_CAMBIOS_SOURCE_LABEL,
  categoryRowsForMonth,
  filterLastMonths,
  formatUsdMillions,
  formatUsdMillionsAxis,
  latestMes,
  mercadoRow,
  previousYearMes,
  resolveMes,
  sectorNetoSeries,
  sectoresForFecha,
  stackedFlowChart,
  uniqueMeses,
  yoyFooter,
  type MercadoCambiosRangeId,
} from '@/features/economia/lib/mercado-cambios'
import {
  useMercadoCambios,
  useMercadoCambiosConceptos,
  useMercadoCambiosMeta,
  useMercadoCambiosSectores,
} from '@/hooks/economia/use-mercado-cambios'
import { formatMonthYear } from '@/lib/date-granularity'
import { MERCADO_CAMBIOS_SOURCES } from '@/services/mercado-cambios'
import { cn } from '@/lib/utils'

const SOURCE_SERIE = [MERCADO_CAMBIOS_SOURCES.serie]
const SOURCE_CONCEPTOS = [MERCADO_CAMBIOS_SOURCES.conceptos]
const SOURCE_SECTORES = [MERCADO_CAMBIOS_SOURCES.sectores]
const SECTOR_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 196 : 128

function signedClass(value: number | null | undefined): string | undefined {
  if (value == null || !Number.isFinite(value) || value === 0) return undefined
  return value > 0 ? 'text-positive' : 'text-negative'
}

export function MercadoCambiosPage() {
  const metaQuery = useMercadoCambiosMeta()
  const serieQuery = useMercadoCambios()
  const conceptosQuery = useMercadoCambiosConceptos()
  const sectoresQuery = useMercadoCambiosSectores()

  const [mes, setMes] = useState<string | null>(null)
  const [flowRange, setFlowRange] = useState<MercadoCambiosRangeId>('60')
  const [sectorRange, setSectorRange] = useState<MercadoCambiosRangeId>('60')
  const [selectedSector, setSelectedSector] = useState<number | null>(null)

  const meta = metaQuery.data
  const rows = useMemo(() => serieQuery.data ?? [], [serieQuery.data])
  const conceptos = useMemo(
    () => conceptosQuery.data ?? [],
    [conceptosQuery.data],
  )
  const sectores = useMemo(
    () => sectoresQuery.data ?? [],
    [sectoresQuery.data],
  )

  const meses = useMemo(() => uniqueMeses(rows), [rows])
  const latestFecha = useMemo(
    () => latestMes(rows, meta?.hasta ?? null),
    [meta, rows],
  )
  const selectedMes = useMemo(
    () => resolveMes(mes, meses, latestFecha),
    [latestFecha, mes, meses],
  )
  const selected = useMemo(
    () => mercadoRow(rows, selectedMes),
    [rows, selectedMes],
  )
  const previousFecha = useMemo(
    () => (selectedMes ? previousYearMes(selectedMes) : null),
    [selectedMes],
  )
  const previous = useMemo(
    () => mercadoRow(rows, previousFecha),
    [previousFecha, rows],
  )
  const previousLabel = previousFecha ? formatMonthYear(previousFecha) : '—'

  const loading = serieQuery.isLoading
  const error = serieQuery.isError
  const conceptosLoading = conceptosQuery.isLoading
  const conceptosError = conceptosQuery.isError
  const sectoresLoading = sectoresQuery.isLoading
  const sectoresError = sectoresQuery.isError

  const categoryRows = useMemo(
    () => categoryRowsForMonth(conceptos, selectedMes, selected),
    [conceptos, selected, selectedMes],
  )

  const flowRows = useMemo(
    () => filterLastMonths(rows, flowRange),
    [flowRange, rows],
  )
  const flowChart = useMemo(() => stackedFlowChart(flowRows), [flowRows])
  const flowSeries = useMemo(
    () => [
      ...flowChart.ingresos.map((series) => ({
        id: series.id,
        name: series.name,
        type: 'bar' as const,
        stack: 'ingresos',
        data: series.data,
      })),
      ...flowChart.egresos.map((series) => ({
        id: series.id,
        name: series.name,
        type: 'bar' as const,
        stack: 'egresos',
        data: series.data,
        hideInLegend: true,
      })),
      {
        id: 'neto',
        name: 'Neto',
        type: 'line' as const,
        data: flowChart.neto,
        z: 4,
      },
    ],
    [flowChart],
  )

  const sectorMonthRows = useMemo(
    () => sectoresForFecha(sectores, selectedMes),
    [sectores, selectedMes],
  )
  const rankingItems = useMemo(
    () =>
      sectorMonthRows.map((row) => ({
        label: row.sectorNombre,
        fullLabel: `${row.sectorNombre}: neto ${formatUsdMillions(row.neto)}, ingresos ${formatUsdMillions(row.ingresos)}, egresos ${formatUsdMillions(row.egresos)}`,
        value: row.neto ?? 0,
        highlight: selectedSector != null && row.sector === selectedSector,
      })),
    [sectorMonthRows, selectedSector],
  )
  const defaultSector = sectorMonthRows[0]?.sector ?? null
  const activeSector =
    selectedSector != null &&
    sectorMonthRows.some((row) => row.sector === selectedSector)
      ? selectedSector
      : defaultSector
  const activeSectorName =
    sectorMonthRows.find((row) => row.sector === activeSector)?.sectorNombre ??
    'Sector'

  const sectorSeriesAll = useMemo(
    () => sectorNetoSeries(sectores, activeSector),
    [activeSector, sectores],
  )
  const sectorChartRows = useMemo(() => {
    const points = sectorSeriesAll.map((point) => ({ fecha: point.date }))
    const filtered = filterLastMonths(points, sectorRange)
    const keep = new Set(filtered.map((row) => row.fecha))
    return sectorSeriesAll.filter((point) => keep.has(point.date))
  }, [sectorRange, sectorSeriesAll])

  const mesSelector = (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      Mes
      <MapSelect
        value={selectedMes ?? ''}
        onChange={(event) => setMes(event.target.value)}
        aria-label="Mes"
        className="w-32"
        disabled={meses.length === 0}
      >
        {[...meses].reverse().map((fecha) => (
          <option key={fecha} value={fecha}>
            {formatMonthYear(fecha)}
          </option>
        ))}
      </MapSelect>
    </label>
  )

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Mercado de cambios
          </h1>
          <p className="text-muted-foreground text-xs">
            Ingresos y egresos mensuales del mercado de cambios del BCRA, en
            millones de dólares. El último mes publicado es{' '}
            {formatMonthYear(latestFecha ?? '')}. Complementa el{' '}
            <Link
              to="/economia/balance-cambiario"
              className="underline-offset-2 hover:underline"
            >
              balance cambiario
            </Link>{' '}
            y la{' '}
            <Link
              to="/economia/balanza-pagos"
              className="underline-offset-2 hover:underline"
            >
              balanza de pagos
            </Link>
            .
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        {mesSelector}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MapKpi
          label={`Ingresos · Entraron · ${formatMonthYear(selectedMes ?? '')}`}
          loading={loading}
          displayValue={
            error ? (
              'Error al cargar'
            ) : (
              <span className="text-positive">
                {formatUsdMillions(selected?.ingresos)}
              </span>
            )
          }
          footer={
            yoyFooter({
              current: selected?.ingresos,
              previous: previous?.ingresos,
              previousLabel,
            }) ?? 'Fondos que ingresaron al mercado'
          }
          sources={SOURCE_SERIE}
          panelKey="mc-kpi-ingresos"
        />
        <MapKpi
          label={`Egresos · Salieron · ${formatMonthYear(selectedMes ?? '')}`}
          loading={loading}
          displayValue={
            error ? (
              'Error al cargar'
            ) : (
              <span className="text-negative">
                {formatUsdMillions(selected?.egresos)}
              </span>
            )
          }
          footer={
            yoyFooter({
              current: selected?.egresos,
              previous: previous?.egresos,
              previousLabel,
            }) ?? 'Fondos que salieron del mercado'
          }
          sources={SOURCE_SERIE}
          panelKey="mc-kpi-egresos"
        />
        <MapKpi
          label={`Neto · ${formatMonthYear(selectedMes ?? '')}`}
          loading={loading}
          displayValue={
            error ? (
              'Error al cargar'
            ) : (
              <span className={signedClass(selected?.neto)}>
                {formatUsdMillions(selected?.neto)}
              </span>
            )
          }
          footer={
            yoyFooter({
              current: selected?.neto,
              previous: previous?.neto,
              previousLabel,
              preferDelta: true,
            }) ?? 'Ingresos menos egresos'
          }
          sources={SOURCE_SERIE}
          panelKey="mc-kpi-neto"
        />
      </div>

      <DashboardSection
        title="Desglose por concepto"
        description="Agrupaciones del árbol de conceptos: ingresos, egresos y neto del mes."
        icon={Stack}
        tone="fx"
      >
        <DashboardPanel
          title={`Conceptos · ${formatMonthYear(selectedMes ?? '')}`}
          description="Seleccione una fila para ver los conceptos hijos"
          panelKey="mc-desglose"
          loading={loading || conceptosLoading}
          error={
            error || conceptosError
              ? 'No se pudo cargar el desglose del mercado de cambios'
              : null
          }
          empty={
            !loading &&
            !conceptosLoading &&
            !error &&
            !conceptosError &&
            categoryRows.length === 0
          }
          sources={SOURCE_CONCEPTOS}
          updatedAt={selectedMes ?? undefined}
          updatedAtDates={meses}
        >
          <MercadoCambiosDesgloseTable rows={categoryRows} />
          <MapLegendNote>
            Cada fila muestra lo que entró, lo que salió y el neto. El ítem de
            memorándum por tarjetas en el exterior no entra en estos totales.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Historia de flujos"
        description="Ingresos apilados hacia arriba, egresos hacia abajo y neto como línea."
        icon={ChartBar}
        tone="markets"
      >
        <DashboardPanel
          title="Ingresos, egresos y neto"
          description="Millones de dólares, por grupo de conceptos"
          panelKey="mc-historia"
          loading={loading}
          error={
            error ? 'No se pudo cargar la historia del mercado de cambios' : null
          }
          empty={
            !loading &&
            !error &&
            flowSeries.every((series) => series.data.length === 0)
          }
          sources={SOURCE_SERIE}
          updatedAt={latestFecha ?? undefined}
          updatedAtDates={meses}
          actions={
            <SegmentedTabs
              tabs={[...MERCADO_CAMBIOS_RANGES]}
              value={flowRange}
              onChange={(id) => setFlowRange(id as MercadoCambiosRangeId)}
              aria-label="Rango de flujos"
            />
          }
        >
          <TimeSeriesChart
            series={flowSeries}
            height={360}
            formatValue={formatUsdMillions}
            yAxisFormatter={formatUsdMillionsAxis}
            xAxisYearLabels
            dateGranularity="month"
            unionDates
          />
          <MapLegendNote>
            Las barras positivas apilan los ingresos por grupo. Las barras
            negativas apilan los egresos. La línea es el neto del mes.
          </MapLegendNote>
        </DashboardPanel>
      </DashboardSection>

      <DashboardSection
        title="Sectores"
        description="Resultado neto del mercado de cambios por sector económico."
        icon={ArrowsLeftRight}
        tone="activity"
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] [&>*]:min-w-0">
          <DashboardPanel
            title={`Ranking por neto · ${formatMonthYear(selectedMes ?? '')}`}
            className="min-w-0"
            description="Excluye el total. Seleccione un sector para ver su serie."
            panelKey="mc-sectores-ranking"
            loading={sectoresLoading}
            error={
              sectoresError
                ? 'No se pudo cargar el mercado de cambios por sector'
                : null
            }
            empty={
              !sectoresLoading &&
              !sectoresError &&
              rankingItems.length === 0
            }
            sources={SOURCE_SECTORES}
            updatedAt={selectedMes ?? undefined}
            updatedAtDates={meses}
          >
            <HorizontalBarChart
              items={rankingItems}
              unit=""
              valueFormatter={formatUsdMillions}
              axisFormatter={formatUsdMillionsAxis}
              splitNumber={4}
              labelWidth={SECTOR_LABEL_WIDTH}
              diverging
              className="min-w-0"
            />
            <div className="mt-3 min-w-0 overflow-x-auto">
              <table className="w-full min-w-[22rem] border-collapse text-left">
                <thead>
                  <tr>
                    <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
                      Sector
                    </th>
                    <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                      Entraron
                    </th>
                    <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                      Salieron
                    </th>
                    <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                      Neto
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sectorMonthRows.map((row) => (
                    <tr
                      key={row.sector}
                      className={cn(
                        'border-border/60 cursor-pointer border-t',
                        activeSector === row.sector && 'bg-muted/50',
                      )}
                      onClick={() => setSelectedSector(row.sector)}
                    >
                      <th className="max-w-[14rem] truncate px-1.5 py-1 text-left text-[11px] font-normal">
                        {row.sectorNombre}
                      </th>
                      <td className="text-positive px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatUsdMillions(row.ingresos)}
                      </td>
                      <td className="text-negative px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatUsdMillions(row.egresos)}
                      </td>
                      <td
                        className={cn(
                          'px-1.5 py-1 text-right font-mono text-[11px] tabular-nums',
                          signedClass(row.neto),
                        )}
                      >
                        {formatUsdMillions(row.neto)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DashboardPanel>

          <DashboardPanel
            title={`Neto · ${activeSectorName}`}
            className="min-w-0"
            description="Serie mensual del sector seleccionado"
            panelKey="mc-sector-serie"
            loading={sectoresLoading}
            error={
              sectoresError
                ? 'No se pudo cargar la serie del sector'
                : null
            }
            empty={!sectoresLoading && !sectoresError && sectorChartRows.length === 0}
            sources={SOURCE_SECTORES}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <MapSelect
                  value={activeSector != null ? String(activeSector) : ''}
                  onChange={(event) =>
                    setSelectedSector(Number(event.target.value))
                  }
                  aria-label="Sector"
                  className="max-w-[12rem]"
                  disabled={sectorMonthRows.length === 0}
                >
                  {sectorMonthRows.map((row) => (
                    <option key={row.sector} value={row.sector}>
                      {row.sectorNombre}
                    </option>
                  ))}
                </MapSelect>
                <SegmentedTabs
                  tabs={[...MERCADO_CAMBIOS_RANGES]}
                  value={sectorRange}
                  onChange={(id) => setSectorRange(id as MercadoCambiosRangeId)}
                  aria-label="Rango del sector"
                />
              </div>
            }
          >
            <TimeSeriesChart
              series={[
                {
                  id: 'sector-neto',
                  name: activeSectorName,
                  type: 'bar',
                  diverging: true,
                  data: sectorChartRows,
                },
              ]}
              height={300}
              formatValue={formatUsdMillions}
              yAxisFormatter={formatUsdMillionsAxis}
              xAxisYearLabels
              dateGranularity="month"
              showLegend={false}
            />
            <MapLegendNote>
              Verde: el sector aportó dólares netos. Rojo: demandó dólares
              netos en el mercado de cambios.
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: MERCADO_CAMBIOS_SOURCE_LABEL,
          url: MERCADO_CAMBIOS_SOURCES.serie.url,
          frequency: meta?.frecuencia ?? 'Mensual',
          unit: meta?.unidad ?? 'millones de dólares',
          lastDataDate: latestFecha,
        }}
        dates={meses}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {MERCADO_CAMBIOS_FOOTNOTE} Cobertura{' '}
        {formatMonthYear(meta?.desde ?? '')}–
        {formatMonthYear(meta?.hasta ?? latestFecha ?? '')}.
      </p>
    </div>
  )
}
