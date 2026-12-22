import { useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapKpi,
  MapLegendNote,
  alimentosSearchDefaults,
  alimentosSearchSchema,
  useMapSearchState,
} from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { Toggle } from '@/components/ui/toggle'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { AlimentosHeatmap } from '@/features/economia/components/AlimentosHeatmap'
import { AlimentosPreciosPanels } from '@/features/economia/components/AlimentosPreciosPanels'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  ALIMENTOS_CLASES_NACIONAL_NOTE,
  ALIMENTOS_CLASS_IDS,
  ALIMENTOS_DEFAULT_SERIES_IDS,
  ALIMENTOS_DIVISION_ID,
  ALIMENTOS_FOOTNOTE,
  ALIMENTOS_HEAT_REGION_IDS,
  ALIMENTOS_INCIDENCIA_NOTE,
  ALIMENTOS_SERIES_COLORS,
  ALIMENTOS_SOURCE_LABEL,
  alimentosDescripcion,
  alimentosLabel,
  formatPp,
  formatSignedPct,
  heatmapRubroRegion,
  incidenciasPorRubro,
  periodoLabel,
  regionHasClases,
  rubroQueMasFreno,
  rubroQueMasSubio,
  rubrosDelPeriodo,
  serieAlimentos,
  type AlimentosIncidenciaRow,
  type AlimentosMetric,
  type AlimentosSerieMetric,
} from '@/features/economia/lib/alimentos'
import {
  IPC_REGION_LABEL,
  indexIpcSeries,
  lookupIpc,
  metricValue,
  periodoToFecha,
  resolvePeriodo,
} from '@/features/economia/lib/ipc'
import { PRECIOS_FOOTNOTE } from '@/features/economia/lib/precios-promedio'
import { filterByRange } from '@/features/economia/lib/range'
import { useIpcMeta, useIpcSeries } from '@/hooks/economia/use-ipc'
import { formatNumber } from '@/lib/format'
import { IPC_SOURCES } from '@/services/ipc'
import { INFLATION_RANGES, type ChartRange } from '@/types/economia'
import { IPC_APERTURA, IPC_REGION_IDS, type IpcRegionId } from '@/types/ipc'

const SOURCE_SERIES = [IPC_SOURCES.series]

const selectClassName =
  'border-border bg-background text-foreground h-7 min-w-0 max-w-full rounded-sm border px-1.5 font-mono text-[11px]'

function asRegionId(value: string | undefined): IpcRegionId {
  return IPC_REGION_IDS.includes(value as IpcRegionId)
    ? (value as IpcRegionId)
    : 'gba'
}

function asMetric(value: string | undefined): AlimentosMetric {
  return value === 'via' ? 'via' : 'vm'
}

function pct(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '—' : `${formatNumber(value)} %`
}

function pp(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '—' : formatNumber(value)
}

export function AlimentosPage() {
  const { search, setSearch } = useMapSearchState(
    alimentosSearchSchema,
    alimentosSearchDefaults,
  )
  const metaQuery = useIpcMeta()
  const seriesQuery = useIpcSeries()
  const [heatMetric, setHeatMetric] = useState<AlimentosMetric>('vm')
  const [serieMetric, setSerieMetric] = useState<AlimentosSerieMetric>('via')
  const [range, setRange] = useState<ChartRange>('5A')
  const [serieRegion, setSerieRegion] = useState<IpcRegionId>('gba')
  const [selectedSeries, setSelectedSeries] = useState<string[]>([
    ...ALIMENTOS_DEFAULT_SERIES_IDS,
  ])

  const index = useMemo(
    () => indexIpcSeries(seriesQuery.data ?? []),
    [seriesQuery.data],
  )
  const aperturas = useMemo(
    () => metaQuery.data?.aperturas ?? [],
    [metaQuery.data],
  )
  const lastPeriodo = metaQuery.data?.ultimo.periodo ?? index.periodos.at(-1) ?? null
  const periodo = resolvePeriodo(search.periodo, index.periodos)
  const regionId = asRegionId(search.reg)
  const barMetric = asMetric(search.met)
  const loading = metaQuery.isLoading || seriesQuery.isLoading
  const error = metaQuery.isError || seriesQuery.isError
  const lastFecha = periodo ? periodoToFecha(periodo) : null
  const fechaDates = index.periodos.map((p) => periodoToFecha(p))
  const clasesDisponibles = periodo
    ? regionHasClases(index, regionId, periodo)
    : false

  const alimentos = periodo
    ? lookupIpc(index, periodo, regionId, ALIMENTOS_DIVISION_ID)
    : undefined
  const general = periodo
    ? lookupIpc(index, periodo, regionId, IPC_APERTURA.nivelGeneral)
    : undefined
  const alimentosVm = metricValue(alimentos, 'vm')
  const alimentosVia = metricValue(alimentos, 'via')
  const generalVm = metricValue(general, 'vm')
  const spreadVm =
    alimentosVm != null && generalVm != null ? alimentosVm - generalVm : null

  const rubros = periodo
    ? rubrosDelPeriodo({ aperturas, index, periodo, regionId })
    : []

  const masSubio = rubroQueMasSubio(rubros)
  const masFreno = rubroQueMasFreno(rubros)

  const barItems = [...rubros]
    .map((row) => ({
      label: row.shortLabel,
      fullLabel: row.descripcion,
      value: barMetric === 'vm' ? row.vm : row.via,
    }))
    .filter((row): row is { label: string; fullLabel: string; value: number } =>
      row.value != null,
    )
    .sort((a, b) => b.value - a.value)

  const incidencias = periodo
    ? incidenciasPorRubro({ aperturas, index, periodo, regionId })
    : []

  const incidenciaBars = [...incidencias]
    .filter((row) => row.incidenciaGeneral != null)
    .sort((a, b) => (b.incidenciaGeneral ?? 0) - (a.incidenciaGeneral ?? 0))
    .map((row) => ({
      label: row.shortLabel,
      fullLabel: row.descripcion,
      value: row.incidenciaGeneral!,
    }))

  const incidenciaColumns = useMemo<ColumnDef<AlimentosIncidenciaRow>[]>(
    () => [
      {
        accessorKey: 'shortLabel',
        header: 'Rubro',
        cell: ({ row }) => (
          <span title={row.original.descripcion}>{row.original.shortLabel}</span>
        ),
      },
      {
        accessorKey: 'vm',
        header: 'Mensual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => pct(getValue<number | null>()),
      },
      {
        accessorKey: 'ponderacion',
        header: 'Pond. %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => pp(getValue<number | null>()),
      },
      {
        accessorKey: 'incidenciaDivision',
        header: 'División pp',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const value = getValue<number | null>()
          return value == null ? '—' : formatNumber(value)
        },
      },
      {
        accessorKey: 'incidenciaGeneral',
        header: 'Nivel general pp',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => {
          const value = getValue<number | null>()
          return value == null ? '—' : formatNumber(value)
        },
      },
    ],
    [],
  )

  const heatCells = periodo
    ? heatmapRubroRegion({
        index,
        periodo,
        metric: heatMetric,
        regionIds: ALIMENTOS_HEAT_REGION_IDS,
      })
    : []

  const heatRubros = ALIMENTOS_CLASS_IDS.map((id) => ({
    id,
    label: alimentosLabel(id, aperturas),
  }))

  const serieIds = [ALIMENTOS_DIVISION_ID, ...ALIMENTOS_CLASS_IDS]

  const serieChart = useMemo(() => {
    return selectedSeries.map((id) => ({
      id,
      name: alimentosLabel(id, aperturas),
      type: 'line' as const,
      color: ALIMENTOS_SERIES_COLORS[id],
      data: filterByRange(
        serieAlimentos({
          index,
          aperturaId: id,
          regionId: serieRegion,
          metric: serieMetric,
        }),
        range,
      ).map((point) => ({ date: point.fecha, value: point.value })),
    }))
  }, [aperturas, index, range, selectedSeries, serieMetric, serieRegion])

  const toggleSerie = (id: string) => {
    setSelectedSeries((current) => {
      if (current.includes(id)) {
        return current.length === 1 ? current : current.filter((item) => item !== id)
      }
      return [...current, id]
    })
  }

  const periodText = periodoLabel(periodo)
  const regionText = IPC_REGION_LABEL[regionId]
  const claseEmptyMessage = clasesDisponibles
    ? 'Sin datos'
    : regionId === 'nacional'
      ? ALIMENTOS_CLASES_NACIONAL_NOTE
      : 'Sin datos de rubros para esta región'

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">
            Inflación de alimentos
          </h1>
          <p className="text-muted-foreground text-xs">
            División Alimentos y bebidas no alcohólicas del IPC, con grupos y
            clases por región.
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            <Link to="/economia/ipc" className="underline-offset-2 hover:underline">
              Ver IPC detallado →
            </Link>
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
          Región
          <select
            value={regionId}
            onChange={(e) => {
              const next = asRegionId(e.target.value)
              setSearch({ reg: next === 'gba' ? undefined : next })
            }}
            className={selectClassName}
          >
            {IPC_REGION_IDS.map((id) => (
              <option key={id} value={id}>
                {IPC_REGION_LABEL[id]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
          Mes
          <select
            value={periodo ?? ''}
            onChange={(e) => {
              const value = e.target.value
              setSearch({
                periodo: !value || value === lastPeriodo ? undefined : value,
              })
            }}
            className={selectClassName}
          >
            {[...index.periodos].reverse().map((item) => (
              <option key={item} value={item}>
                {periodoLabel(item)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {regionId === 'nacional' ? (
        <MapLegendNote>{ALIMENTOS_CLASES_NACIONAL_NOTE}</MapLegendNote>
      ) : null}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
        <MapKpi
          label={`Alimentos y bebidas · ${periodText}`}
          loading={loading}
          displayValue={error ? 'Error al cargar' : formatSignedPct(alimentosVm)}
          footer={`${regionText} · interanual ${pct(alimentosVia)}`}
          sources={SOURCE_SERIES}
          panelKey="alimentos-kpi-division"
        />
        <MapKpi
          label={`Vs nivel general · ${periodText}`}
          loading={loading}
          displayValue={error ? 'Error al cargar' : formatPp(spreadVm)}
          footer={`Nivel general ${pct(generalVm)} mensual`}
          sources={SOURCE_SERIES}
          panelKey="alimentos-kpi-vs-general"
        />
        <MapKpi
          label={`Interanual · ${periodText}`}
          loading={loading}
          displayValue={error ? 'Error al cargar' : formatSignedPct(alimentosVia)}
          footer={`${regionText} · alimentos y bebidas`}
          sources={SOURCE_SERIES}
          panelKey="alimentos-kpi-via"
        />
        <MapKpi
          label="Rubro que más subió"
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : masSubio
                ? masSubio.shortLabel
                : '—'
          }
          footer={
            masSubio
              ? `${formatSignedPct(masSubio.vm)} mensual · ${periodText}`
              : claseEmptyMessage
          }
          footerTitle={masSubio?.descripcion}
          sources={SOURCE_SERIES}
          panelKey="alimentos-kpi-mas-subio"
        />
        <MapKpi
          label="Rubro que más frenó"
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : masFreno
                ? masFreno.shortLabel
                : '—'
          }
          footer={
            masFreno
              ? `${formatPp(masFreno.deltaVm)} vs mes previo · ${formatSignedPct(masFreno.vm)}`
              : claseEmptyMessage
          }
          footerTitle={masFreno?.descripcion}
          sources={SOURCE_SERIES}
          panelKey="alimentos-kpi-mas-freno"
        />
      </div>

      <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
        <DashboardPanel
          title="Variación por rubro"
          description={`${barMetric === 'vm' ? 'Mensual' : 'Interanual'} · ${regionText} · ${periodText}`}
          className="min-w-0"
          panelKey="alimentos-variacion-rubro"
          loading={loading}
          error={error ? 'No se pudo cargar la variación por rubro' : null}
          empty={!loading && !error && barItems.length === 0}
          emptyMessage={claseEmptyMessage}
          sources={SOURCE_SERIES}
          updatedAt={lastFecha ?? undefined}
          updatedAtDates={fechaDates}
          actions={
            <SegmentedTabs
              tabs={[
                { id: 'vm', label: 'Mensual' },
                { id: 'via', label: 'Interanual' },
              ]}
              value={barMetric}
              onChange={(id) =>
                setSearch({ met: id === 'vm' ? undefined : 'via' })
              }
              aria-label="Métrica de variación"
            />
          }
        >
          <HorizontalBarChart
            items={barItems}
            unit=""
            valueFormatter={formatSignedPct}
            splitNumber={4}
            labelWidth={108}
          />
        </DashboardPanel>

        <DashboardPanel
          title="Incidencia por rubro"
          description={`Puntos porcentuales · ${regionText} · ${periodText}`}
          className="min-w-0"
          panelKey="alimentos-incidencia-rubro"
          loading={loading}
          error={error ? 'No se pudo cargar la incidencia por rubro' : null}
          empty={!loading && !error && incidencias.every((row) => row.vm == null)}
          emptyMessage={claseEmptyMessage}
          sources={SOURCE_SERIES}
          updatedAt={lastFecha ?? undefined}
          updatedAtDates={fechaDates}
        >
          {incidenciaBars.length ? (
            <HorizontalBarChart
              items={incidenciaBars}
              unit=""
              valueFormatter={(n) => formatNumber(n)}
              splitNumber={4}
              labelWidth={108}
            />
          ) : null}
          <div className="min-w-0 overflow-x-auto">
            <HistorialTable
              data={incidencias}
              columns={incidenciaColumns}
              initialSorting={[{ id: 'incidenciaGeneral', desc: true }]}
              pageSize={12}
            />
          </div>
          <MapLegendNote>{ALIMENTOS_INCIDENCIA_NOTE}</MapLegendNote>
        </DashboardPanel>
      </div>

      <DashboardPanel
        title="Rubro × región"
        description={`${heatMetric === 'vm' ? 'Mensual' : 'Interanual'} · ${periodText} · color según distancia al nivel general de cada región`}
        className="min-w-0"
        panelKey="alimentos-heatmap-region"
        loading={loading}
        error={error ? 'No se pudo cargar el mapa de calor' : null}
        empty={!loading && !error && heatCells.every((cell) => cell.value == null)}
        sources={SOURCE_SERIES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        contentClassName="min-w-0"
        actions={
          <SegmentedTabs
            tabs={[
              { id: 'vm', label: 'Mensual' },
              { id: 'via', label: 'Interanual' },
            ]}
            value={heatMetric}
            onChange={(id) => setHeatMetric(id as AlimentosMetric)}
            aria-label="Métrica del mapa de calor"
          />
        }
      >
        <AlimentosHeatmap
          cells={heatCells}
          regiones={ALIMENTOS_HEAT_REGION_IDS}
          rubros={heatRubros}
          metricLabel={heatMetric === 'vm' ? 'mensual' : 'interanual'}
        />
      </DashboardPanel>

      <DashboardPanel
        title="Serie por rubro"
        description={
          serieMetric === 'via'
            ? 'Variación interanual de los rubros seleccionados'
            : 'Índice de precios de los rubros seleccionados'
        }
        className="min-w-0"
        panelKey="alimentos-serie-rubros"
        loading={loading}
        error={error ? 'No se pudo cargar la serie por rubro' : null}
        empty={!loading && !error && serieChart.every((series) => series.data.length === 0)}
        emptyMessage={
          serieRegion === 'nacional'
            ? 'En el total nacional solo está la división. Elegí una región para ver los rubros.'
            : 'Sin datos'
        }
        sources={SOURCE_SERIES}
        updatedAt={lastPeriodo ? periodoToFecha(lastPeriodo) : undefined}
        updatedAtDates={fechaDates}
        actions={
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <select
              value={serieRegion}
              onChange={(e) => setSerieRegion(asRegionId(e.target.value))}
              className={selectClassName}
            >
              {IPC_REGION_IDS.map((id) => (
                <option key={id} value={id}>
                  {IPC_REGION_LABEL[id]}
                </option>
              ))}
            </select>
            <SegmentedTabs
              tabs={[
                { id: 'via', label: 'Interanual' },
                { id: 'indice', label: 'Índice' },
              ]}
              value={serieMetric}
              onChange={(id) => setSerieMetric(id as AlimentosSerieMetric)}
              aria-label="Métrica de la serie"
            />
            <SegmentedTabs
              tabs={INFLATION_RANGES}
              value={range}
              onChange={(id) => setRange(id as ChartRange)}
              aria-label="Rango"
            />
          </div>
        }
      >
        <div className="mb-2 flex min-w-0 flex-wrap gap-1">
          {serieIds.map((id) => (
            <Toggle
              key={id}
              pressed={selectedSeries.includes(id)}
              onPressedChange={() => toggleSerie(id)}
              variant="outline"
              size="sm"
              className="h-6 rounded-sm px-1.5 font-mono text-[10px]"
              title={alimentosDescripcion(id, aperturas)}
            >
              {alimentosLabel(id, aperturas)}
            </Toggle>
          ))}
        </div>
        <TimeSeriesChart
          series={serieChart}
          height={300}
          formatValue={
            serieMetric === 'via'
              ? (value) => `${formatNumber(value)} %`
              : (value) => formatNumber(value)
          }
        />
      </DashboardPanel>

      <AlimentosPreciosPanels
        regionId={regionId}
        periodo={periodo}
        lastFecha={lastFecha}
        aperturas={aperturas}
        ipcIndex={index}
        selectedProducto={search.prod}
        onSelectProducto={(productoId) => setSearch({ prod: productoId })}
      />

      <SourceMetaBlock
        meta={{
          agency: ALIMENTOS_SOURCE_LABEL,
          url: IPC_SOURCES.series.url,
          frequency: 'Mensual',
          unit: '%',
          lastDataDate: lastPeriodo ? periodoToFecha(lastPeriodo) : null,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px] break-words">
        {ALIMENTOS_FOOTNOTE}
      </p>
      <p className="text-muted-foreground font-mono text-[10px] break-words">
        {PRECIOS_FOOTNOTE}
      </p>
    </div>
  )
}
