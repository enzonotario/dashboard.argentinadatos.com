import { useCallback, useMemo, useState } from 'react'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapControlField,
  MapControls,
  MapCopyLinkButton,
  MapKpi,
  MapLegendNote,
  MapRangeInput,
  MapSegmentedToggle,
  consumoSearchDefaults,
  consumoSearchSchema,
  rankAmong,
  useMapSearchState,
  useMapSelection,
} from '@/components/map-explorer'
import { ConsumoDetalleSheet } from '@/features/economia/components/ConsumoDetalleSheet'
import { DataSourceBadge } from '@/components/metadata/DataSourceBadge'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  CONSUMO_CHART_METRICS,
  CONSUMO_CONSTANTES_NOTE,
  CONSUMO_FOOTNOTE,
  CONSUMO_MAP_METRIC_LABEL,
  CONSUMO_MAP_METRICS,
  CONSUMO_MEDIO_COLOR,
  CONSUMO_MEDIO_LABEL,
  CONSUMO_METODOLOGIA_URL,
  CONSUMO_SOURCE_LABEL,
  aggregateProvincias,
  constantIndexSeries,
  fechaToPeriodo,
  formatConsumoPeriodo,
  formatConsumoPesos,
  formatSharePct,
  formatSignedPct,
  ipcNacionalVia,
  lastVentas,
  mapValuesByProvincia,
  medioShare,
  medioShareSeries,
  movingAverage,
  onlineShare,
  onlineShareSeries,
  periodoToFecha,
  provinciaDisplayName,
  provinciaMetricValue,
  resolvePeriodo,
  rubroShares12m,
  rubroYoyNominal,
  uniquePeriodos,
  ventasYoY,
  yoyConstantSeries,
  type ConsumoChartMetric,
  type ConsumoMapMetric,
} from '@/features/economia/lib/consumo'
import { filterByRange } from '@/features/economia/lib/range'
import {
  useConsumoMayoristas,
  useConsumoMeta,
  useConsumoProvincias,
  useConsumoVentas,
} from '@/hooks/economia/use-consumo'
import { useIpcSeries } from '@/hooks/economia/use-ipc'
import { formatNumber } from '@/lib/format'
import { CONSUMO_SOURCES } from '@/services/consumo'
import { INFLATION_RANGES, type ChartRange } from '@/types/economia'
import { CONSUMO_MEDIO_IDS as MEDIO_IDS } from '@/types/consumo'

const SOURCE_VENTAS = [CONSUMO_SOURCES.ventas]
const SOURCE_MAYORISTAS = [CONSUMO_SOURCES.mayoristas]
const SOURCE_PROVINCIAS = [CONSUMO_SOURCES.provincias]
const SOURCE_INDEX = [CONSUMO_SOURCES.ventas]
const RUBRO_YOY_COLORS_NOTE =
  'La variación nominal se compara con el IPC nacional del mismo mes.'

function asMapMetric(value: string | undefined): ConsumoMapMetric {
  return CONSUMO_MAP_METRICS.includes(value as ConsumoMapMetric)
    ? (value as ConsumoMapMetric)
    : 'porBoca'
}

export function ConsumoPage() {
  const { search, setSearch } = useMapSearchState(
    consumoSearchSchema,
    consumoSearchDefaults,
  )
  const metaQuery = useConsumoMeta()
  const ventasQuery = useConsumoVentas()
  const mayoristasQuery = useConsumoMayoristas()
  const provinciasQuery = useConsumoProvincias()
  const ipcQuery = useIpcSeries()
  const [range, setRange] = useState<ChartRange>('5A')
  const [chartMetric, setChartMetric] = useState<ConsumoChartMetric>('serie')
  const [showMa, setShowMa] = useState(true)

  const meta = metaQuery.data
  const ventas = useMemo(() => ventasQuery.data ?? [], [ventasQuery.data])
  const mayoristas = useMemo(() => mayoristasQuery.data ?? [], [mayoristasQuery.data])
  const provincias = useMemo(
    () => provinciasQuery.data ?? [],
    [provinciasQuery.data],
  )
  const lastSuper = lastVentas(ventas)
  const lastFecha = lastSuper?.fecha ?? meta?.ultimo.fecha ?? null
  const fechaDates = ventas.map((row) => row.fecha)
  const lastPeriodo = lastFecha ? fechaToPeriodo(lastFecha) : null
  const periodLabel = formatConsumoPeriodo(lastFecha)
  const jurisdicciones = useMemo(
    () => meta?.jurisdicciones ?? [],
    [meta?.jurisdicciones],
  )

  const mapMetric = asMapMetric(search.ind)
  const mapPeriodos = useMemo(() => uniquePeriodos(provincias), [provincias])
  const mapPeriodo = resolvePeriodo(search.periodo, provincias)
  const mapFecha = mapPeriodo ? periodoToFecha(mapPeriodo) : null
  const mapIndex = mapPeriodo ? mapPeriodos.indexOf(mapPeriodo) : -1

  const onSelectedIdChange = useCallback(
    (id: string | null) => setSearch({ sel: id ?? undefined }),
    [setSearch],
  )
  const { selectedId, detailOpen, select, onOpenChange } = useMapSelection({
    selectedId: search.sel ?? null,
    onSelectedIdChange,
  })

  const loadingKpi = ventasQuery.isLoading || mayoristasQuery.isLoading
  const errorKpi = ventasQuery.isError || mayoristasQuery.isError
  const superYoy = ventasYoY(ventas, 'ventasConstantes')
  const mayorYoy = ventasYoY(mayoristas, 'ventasConstantes')
  const onlinePct = onlineShare(lastSuper)
  const creditoPct = medioShare(lastSuper, 'credito')

  const indexChart = useMemo(() => {
    const superPoints =
      chartMetric === 'serie'
        ? constantIndexSeries(ventas)
        : yoyConstantSeries(ventas)
    const mayorPoints =
      chartMetric === 'serie'
        ? constantIndexSeries(mayoristas)
        : yoyConstantSeries(mayoristas)
    const series = [
      {
        id: 'super-reales',
        name: 'Supermercados',
        type: 'line' as const,
        color: '#2563eb',
        data: filterByRange(superPoints, range).map((point) => ({
          date: point.fecha,
          value: point.value,
        })),
      },
      {
        id: 'mayor-reales',
        name: 'Mayoristas',
        type: 'line' as const,
        color: '#0f766e',
        data: filterByRange(mayorPoints, range).map((point) => ({
          date: point.fecha,
          value: point.value,
        })),
      },
    ]
    if (showMa) {
      series.push(
        {
          id: 'super-ma',
          name: 'Supermercados · MM12',
          type: 'line' as const,
          color: '#93c5fd',
          data: filterByRange(movingAverage(superPoints), range).map((point) => ({
            date: point.fecha,
            value: point.value,
          })),
        },
        {
          id: 'mayor-ma',
          name: 'Mayoristas · MM12',
          type: 'line' as const,
          color: '#5eead4',
          data: filterByRange(movingAverage(mayorPoints), range).map((point) => ({
            date: point.fecha,
            value: point.value,
          })),
        },
      )
    }
    return series
  }, [chartMetric, mayoristas, range, showMa, ventas])

  const rubroShares = useMemo(() => rubroShares12m(ventas), [ventas])
  const rubroYoy = useMemo(() => rubroYoyNominal(ventas), [ventas])
  const ipcVia = ipcNacionalVia(ipcQuery.data ?? [], lastPeriodo)

  const medioSeries = useMemo(() => {
    const shares = medioShareSeries(ventas)
    return MEDIO_IDS.map((id) => ({
      id: `medio-${id}`,
      name: CONSUMO_MEDIO_LABEL[id],
      type: 'area' as const,
      stack: 'medios',
      color: CONSUMO_MEDIO_COLOR[id],
      data: filterByRange(shares[id], range).map((point) => ({
        date: point.fecha,
        value: point.value,
      })),
    }))
  }, [range, ventas])

  const onlineChart = useMemo(
    () => [
      {
        id: 'online-share',
        name: 'Participación online',
        type: 'line' as const,
        color: '#7c3aed',
        data: filterByRange(onlineShareSeries(ventas), range).map((point) => ({
          date: point.fecha,
          value: point.value,
        })),
      },
    ],
    [range, ventas],
  )

  const mapValues = mapFecha
    ? mapValuesByProvincia({
        rows: provincias,
        jurisdicciones,
        fecha: mapFecha,
        metric: mapMetric,
      })
    : {}

  const selectedAgg = (() => {
    if (!selectedId || !mapFecha) return null
    const current = aggregateProvincias(provincias, jurisdicciones, mapFecha).find(
      (row) => row.id === selectedId,
    )
    if (!current) return null
    const previousFecha = `${Number(mapFecha.slice(0, 4)) - 1}${mapFecha.slice(4)}`
    const previous = aggregateProvincias(provincias, jurisdicciones, previousFecha).find(
      (row) => row.id === selectedId,
    )
    return {
      current,
      previous,
      value: provinciaMetricValue(current, previous, mapMetric),
    }
  })()

  const mapFormat =
    mapMetric === 'yoy'
      ? (value: number) => formatSignedPct(value)
      : (value: number) => formatConsumoPesos(value)

  const onMapPeriodoChange = useCallback(
    (index: number) => {
      const next = mapPeriodos[index]
      if (!next) return
      setSearch({
        periodo: next === mapPeriodos.at(-1) ? undefined : next,
      })
    },
    [mapPeriodos, setSearch],
  )

  const indexFormat =
    chartMetric === 'serie'
      ? (value: number) => formatNumber(value)
      : (value: number) => `${formatNumber(value)} %`

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Consumo masivo</h1>
          <p className="text-muted-foreground text-xs">
            Ventas de supermercados y autoservicios mayoristas. El índice real
            descuenta la inflación; el mapa usa ventas corrientes por jurisdicción.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <MapKpi
          label={`Supermercados reales · ${periodLabel}`}
          loading={loadingKpi}
          displayValue={
            errorKpi ? 'Error al cargar' : formatSignedPct(superYoy)
          }
          footer="Variación interanual a precios constantes"
          sources={SOURCE_VENTAS}
          panelKey="consumo-kpi-super-reales"
        />
        <MapKpi
          label={`Mayoristas reales · ${periodLabel}`}
          loading={loadingKpi}
          displayValue={
            errorKpi ? 'Error al cargar' : formatSignedPct(mayorYoy)
          }
          footer="Variación interanual a precios constantes"
          sources={SOURCE_MAYORISTAS}
          panelKey="consumo-kpi-mayor-reales"
        />
        <MapKpi
          label={`Online · ${periodLabel}`}
          loading={ventasQuery.isLoading}
          displayValue={
            ventasQuery.isError ? 'Error al cargar' : formatSharePct(onlinePct)
          }
          footer="Participación en ventas corrientes de supermercados"
          sources={SOURCE_VENTAS}
          panelKey="consumo-kpi-online"
        />
        <MapKpi
          label={`Tarjeta de crédito · ${periodLabel}`}
          loading={ventasQuery.isLoading}
          displayValue={
            ventasQuery.isError ? 'Error al cargar' : formatSharePct(creditoPct)
          }
          footer="Participación en ventas corrientes de supermercados"
          sources={SOURCE_VENTAS}
          panelKey="consumo-kpi-credito"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          tabs={INFLATION_RANGES}
          value={range}
          onChange={(id) => setRange(id as ChartRange)}
          aria-label="Rango"
        />
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedTabs
            tabs={[
              { id: 'serie', label: 'Serie' },
              { id: 'interanual', label: 'Variación interanual %' },
            ]}
            value={chartMetric}
            onChange={(id) =>
              setChartMetric(
                CONSUMO_CHART_METRICS.includes(id as ConsumoChartMetric)
                  ? (id as ConsumoChartMetric)
                  : 'serie',
              )
            }
            aria-label="Métrica"
          />
          <SegmentedTabs
            tabs={[
              { id: 'ma-on', label: 'MM12' },
              { id: 'ma-off', label: 'Sin MM12' },
            ]}
            value={showMa ? 'ma-on' : 'ma-off'}
            onChange={(id) => setShowMa(id === 'ma-on')}
            aria-label="Media móvil"
          />
        </div>
      </div>

      <DashboardPanel
        title="Índice de ventas reales"
        description={
          chartMetric === 'serie'
            ? 'Índice a precios constantes, promedio 2017 = 100. Mide si el consumo crece o cae después de la inflación.'
            : 'Variación interanual de las ventas a precios constantes'
        }
        panelKey="consumo-indice-reales"
        loading={ventasQuery.isLoading || mayoristasQuery.isLoading}
        error={
          ventasQuery.isError || mayoristasQuery.isError
            ? 'No se pudo cargar el índice de ventas reales'
            : null
        }
        empty={
          !ventasQuery.isLoading &&
          !mayoristasQuery.isLoading &&
          indexChart.every((series) => series.data.length === 0)
        }
        sources={SOURCE_INDEX}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <TimeSeriesChart
          series={indexChart}
          height={320}
          formatValue={indexFormat}
        />
        <MapLegendNote>{CONSUMO_CONSTANTES_NOTE}</MapLegendNote>
      </DashboardPanel>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        <DashboardPanel
          title="Participación por rubro"
          description={`Ventas corrientes de supermercados · últimos 12 meses hasta ${periodLabel}`}
          panelKey="consumo-rubros-share"
          loading={ventasQuery.isLoading}
          error={ventasQuery.isError ? 'No se pudieron cargar los rubros' : null}
          empty={!ventasQuery.isLoading && !ventasQuery.isError && rubroShares.length === 0}
          sources={SOURCE_VENTAS}
          updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        >
          <HorizontalBarChart
            items={rubroShares.map((row) => ({
              label: row.label,
              value: row.share,
            }))}
            unit=""
            valueFormatter={formatSharePct}
            splitNumber={4}
            labelWidth={108}
          />
        </DashboardPanel>
        <DashboardPanel
          title="Variación nominal por rubro"
          description={`Interanual de supermercados · ${periodLabel}`}
          panelKey="consumo-rubros-yoy"
          loading={ventasQuery.isLoading || ipcQuery.isLoading}
          error={
            ventasQuery.isError ? 'No se pudo calcular la variación por rubro' : null
          }
          empty={!ventasQuery.isLoading && rubroYoy.length === 0}
          sources={SOURCE_VENTAS}
          updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        >
          <HorizontalBarChart
            items={rubroYoy.map((row) => ({
              label: row.label,
              value: row.yoy,
            }))}
            unit=""
            valueFormatter={formatSignedPct}
            splitNumber={4}
            labelWidth={108}
          />
          <MapLegendNote>
            {RUBRO_YOY_COLORS_NOTE}
            {ipcVia == null
              ? ''
              : ` IPC nacional: ${formatSignedPct(ipcVia)}.`}
          </MapLegendNote>
        </DashboardPanel>
      </div>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2">
        <DashboardPanel
          title="Medios de pago"
          description="Participación en ventas corrientes de supermercados"
          panelKey="consumo-medios-pago"
          loading={ventasQuery.isLoading}
          error={ventasQuery.isError ? 'No se pudieron cargar los medios de pago' : null}
          empty={
            !ventasQuery.isLoading &&
            !ventasQuery.isError &&
            medioSeries.every((series) => series.data.length === 0)
          }
          sources={SOURCE_VENTAS}
          updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        >
          <TimeSeriesChart
            series={medioSeries}
            height={280}
            yMin={0}
            yMax={100}
            formatValue={formatSharePct}
          />
        </DashboardPanel>
        <DashboardPanel
          title="Canal online"
          description="Participación de canales online en ventas corrientes de supermercados"
          panelKey="consumo-canal-online"
          loading={ventasQuery.isLoading}
          error={ventasQuery.isError ? 'No se pudo cargar el canal online' : null}
          empty={
            !ventasQuery.isLoading &&
            !ventasQuery.isError &&
            onlineChart[0]!.data.length === 0
          }
          sources={SOURCE_VENTAS}
          updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        >
          <TimeSeriesChart
            series={onlineChart}
            height={280}
            formatValue={formatSharePct}
          />
        </DashboardPanel>
      </div>

      <DashboardPanel
        title="Mapa por jurisdicción"
        description={`${CONSUMO_MAP_METRIC_LABEL[mapMetric]} · ${formatConsumoPeriodo(mapPeriodo)}`}
        panelKey="consumo-mapa-provincias"
        loading={provinciasQuery.isLoading || metaQuery.isLoading}
        error={
          provinciasQuery.isError ? 'No se pudo cargar el mapa de consumo' : null
        }
        sources={SOURCE_PROVINCIAS}
        updatedAt={mapFecha ?? lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        contentClassName="min-w-0"
        actions={<MapCopyLinkButton />}
      >
        <div className="grid min-w-0 gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <MapControls className="min-w-0 max-w-full">
            <MapSegmentedToggle
              label="Indicador"
              value={mapMetric}
              options={CONSUMO_MAP_METRICS.map((id) => ({
                id,
                label: CONSUMO_MAP_METRIC_LABEL[id],
              }))}
              onChange={(id) =>
                setSearch({ ind: id === 'porBoca' ? undefined : id })
              }
            />
            <MapControlField
              label={`Mes ${formatConsumoPeriodo(mapPeriodo)}`}
              hint="Ventas corrientes de supermercados"
            >
              <MapRangeInput
                min={0}
                max={Math.max(0, mapPeriodos.length - 1)}
                value={mapIndex < 0 ? Math.max(0, mapPeriodos.length - 1) : mapIndex}
                disabled={mapPeriodos.length === 0}
                onValueChange={onMapPeriodoChange}
                className="w-full min-w-0 max-w-full"
              />
            </MapControlField>
          </MapControls>
          <div className="min-w-0 w-full max-w-full overflow-hidden lg:h-[min(62svh,560px)] lg:min-h-[360px]">
            <ChoroplethMap
              level="provincias"
              values={mapValues}
              valueFormatter={mapFormat}
              selectedId={selectedId}
              onSelect={select}
              palette={mapMetric === 'yoy' ? 'deficitSurplus' : 'blues'}
              height="fill"
            />
          </div>
        </div>
        {selectedId ? (
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <MapKpi
              label="Jurisdicción"
              displayValue={provinciaDisplayName(selectedId, jurisdicciones)}
              footer={formatConsumoPeriodo(mapPeriodo)}
              sources={SOURCE_PROVINCIAS}
              panelKey="consumo-mapa-seleccion"
            />
            <MapKpi
              label={CONSUMO_MAP_METRIC_LABEL[mapMetric]}
              displayValue={
                selectedAgg?.value == null ? '—' : mapFormat(selectedAgg.value)
              }
              footer={formatConsumoPeriodo(mapPeriodo)}
              sources={SOURCE_PROVINCIAS}
              panelKey="consumo-mapa-valor"
            />
            <MapKpi
              label="Ventas corrientes"
              displayValue={
                selectedAgg?.current.ventasCorrientes == null
                  ? '—'
                  : formatConsumoPesos(selectedAgg.current.ventasCorrientes)
              }
              footer={
                selectedAgg?.current.bocas == null
                  ? formatConsumoPeriodo(mapPeriodo)
                  : `${formatNumber(selectedAgg.current.bocas, { maximumFractionDigits: 0 })} bocas`
              }
              sources={SOURCE_PROVINCIAS}
              panelKey="consumo-mapa-ventas"
            />
          </div>
        ) : null}
        <MapLegendNote>
          {CONSUMO_CONSTANTES_NOTE} Buenos Aires suma los 24 partidos del Gran
          Buenos Aires y el resto de la provincia. El clic abre el detalle.
        </MapLegendNote>
      </DashboardPanel>

      <div className="flex flex-wrap items-center gap-2">
        <DataSourceBadge
          name={CONSUMO_SOURCES.meta.name}
          url={CONSUMO_SOURCES.meta.url}
          size="sm"
        />
      </div>
      <SourceMetaBlock
        meta={{
          agency: CONSUMO_SOURCE_LABEL,
          url: CONSUMO_SOURCES.meta.url,
          frequency: 'Mensual',
          unit: meta?.unidad ?? 'miles de pesos',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px] leading-relaxed">
        {CONSUMO_CONSTANTES_NOTE} Los rubros, medios de pago y canales se publican
        a precios corrientes. Un valor faltante indica secreto estadístico.{' '}
        <a
          href={CONSUMO_METODOLOGIA_URL}
          target="_blank"
          rel="noreferrer"
          className="underline-offset-2 hover:underline"
        >
          Metodología INDEC n.º 30
        </a>
        .
      </p>
      <p className="text-muted-foreground font-mono text-[10px] break-words">
        {CONSUMO_FOOTNOTE}
      </p>
      <ConsumoDetalleSheet
        open={detailOpen}
        onOpenChange={onOpenChange}
        provinciaId={selectedId}
        jurisdicciones={jurisdicciones}
        rows={provincias}
        fecha={mapFecha}
        metric={mapMetric}
        rank={rankAmong(
          Object.entries(mapValues)
            .flatMap(([id, value]) =>
              value == null ? [] : [{ id, value }],
            )
            .sort((a, b) => b.value - a.value),
          selectedId,
        )}
      />
    </div>
  )
}
