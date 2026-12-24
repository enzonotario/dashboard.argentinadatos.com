import { useCallback, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  MapControlField,
  MapControls,
  MapCopyLinkButton,
  MapKpi,
  MapLegendNote,
  MapSelect,
  ipcSearchDefaults,
  ipcSearchSchema,
  useMapSearchState,
  useMapSelection,
} from '@/components/map-explorer'
import { IpcDetalleSheet } from '@/features/economia/components/IpcDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { HistorialTable } from '@/components/tables/HistorialTable'
import { Input } from '@/components/ui/input'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { DownloadCsvButton } from '@/features/economia/components/DownloadCsvButton'
import { IpcHeatmap } from '@/features/economia/components/IpcHeatmap'
import { KpiSlot } from '@/features/economia/components/KpiSlot'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  CONTRIBUTION_METHOD_APROX,
  IPC_MAPA_APROXIMACION,
  IPC_REGION_LABEL,
  IPC_SOURCE_LABEL,
  divisionOptions,
  formatPeriodoMes,
  heatmapDivisiones,
  incidenciasPorDivision,
  indexIpcSeries,
  lastNPeriodos,
  lookupIpc,
  matchesQuery,
  metricValue,
  periodoToFecha,
  rankingAperturas,
  regionForDepartamento,
  resolvePeriodo,
  serieAperturaRegion,
  valuesByDepartamento,
} from '@/features/economia/lib/ipc'
import { filterByRange } from '@/features/economia/lib/range'
import { useIpcMeta, useIpcSeries } from '@/hooks/economia/use-ipc'
import { useDepartamentosIndice } from '@/hooks/territorio/useGeo'
import { formatNumber } from '@/lib/format'
import { IPC_ENDPOINTS, IPC_SOURCES } from '@/services/ipc'
import { INFLATION_RANGES, type ChartRange } from '@/types/economia'
import {
  IPC_APERTURA,
  IPC_DIVISION_IDS,
  IPC_REGION_IDS,
  type IpcRegionId,
} from '@/types/ipc'

const SOURCE_BADGES = [{ name: IPC_SOURCE_LABEL, url: IPC_ENDPOINTS.meta }]
const KPI_ITEMS = [
  { id: IPC_APERTURA.nivelGeneral, label: 'Nivel general' },
  { id: IPC_APERTURA.nucleo, label: 'Núcleo' },
  { id: IPC_APERTURA.regulados, label: 'Regulados' },
  { id: IPC_APERTURA.estacionales, label: 'Estacionales' },
  { id: IPC_APERTURA.bienes, label: 'Bienes' },
  { id: IPC_APERTURA.servicios, label: 'Servicios' },
] as const

const CORE_SERIES = [
  { id: IPC_APERTURA.nivelGeneral, name: 'Nivel general' },
  { id: IPC_APERTURA.nucleo, name: 'Núcleo' },
  { id: IPC_APERTURA.regulados, name: 'Regulados' },
  { id: IPC_APERTURA.estacionales, name: 'Estacionales' },
] as const

function asRegionId(value: string | undefined): IpcRegionId {
  return IPC_REGION_IDS.includes(value as IpcRegionId)
    ? (value as IpcRegionId)
    : 'nacional'
}

function pct(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '—' : `${formatNumber(value)} %`
}

export function IpcPage() {
  const { search, setSearch } = useMapSearchState(ipcSearchSchema, ipcSearchDefaults)
  const metaQuery = useIpcMeta()
  const seriesQuery = useIpcSeries()
  const deptosQuery = useDepartamentosIndice()
  const [range, setRange] = useState<ChartRange>('5A')
  const [metric, setMetric] = useState<'vm' | 'via'>('vm')
  const [heatRegion, setHeatRegion] = useState<IpcRegionId>('nacional')
  const [rankRegion, setRankRegion] = useState<IpcRegionId>('nacional')
  const [rankQuery, setRankQuery] = useState('')
  const [contribRegion, setContribRegion] = useState<IpcRegionId>('nacional')

  const onSelectedIdChange = useCallback(
    (id: string | null) => setSearch({ sel: id ?? undefined }),
    [setSearch],
  )
  const { selectedId, detailOpen, select, onOpenChange } = useMapSelection({
    selectedId: search.sel ?? null,
    onSelectedIdChange,
  })

  const index = useMemo(
    () => indexIpcSeries(seriesQuery.data ?? []),
    [seriesQuery.data],
  )
  const aperturas = useMemo(
    () => metaQuery.data?.aperturas ?? [],
    [metaQuery.data],
  )
  const lastPeriodo = metaQuery.data?.ultimo.periodo ?? index.periodos.at(-1) ?? null
  const mapPeriodo = resolvePeriodo(search.periodo, index.periodos)
  const mapApertura = search.ind ?? IPC_APERTURA.nivelGeneral
  const mapMetric = search.met === 'via' ? 'via' : 'vm'
  const loading = metaQuery.isLoading || seriesQuery.isLoading
  const error = metaQuery.isError || seriesQuery.isError

  const kpi = (aperturaId: string) => {
    if (!lastPeriodo) return null
    return lookupIpc(index, lastPeriodo, 'nacional', aperturaId)
  }

  const coreSeries = useMemo(() => {
    return CORE_SERIES.map((item) => {
      const points = serieAperturaRegion(index, item.id, 'nacional')
        .map((row) => ({
          fecha: periodoToFecha(row.periodo),
          value: metric === 'vm' ? row.vm : row.via,
        }))
        .filter((p): p is { fecha: string; value: number } => p.value != null)
      return {
        id: item.id,
        name: item.name,
        type: 'line' as const,
        data: filterByRange(points, range).map((p) => ({
          date: p.fecha,
          value: p.value,
        })),
      }
    })
  }, [index, metric, range])

  const bienesServicios = useMemo(() => {
    return [
      { id: IPC_APERTURA.bienes, name: 'Bienes' },
      { id: IPC_APERTURA.servicios, name: 'Servicios' },
    ].map((item) => {
      const points = serieAperturaRegion(index, item.id, 'nacional')
        .map((row) => ({ fecha: periodoToFecha(row.periodo), value: row.via }))
        .filter((p): p is { fecha: string; value: number } => p.value != null)
      return {
        id: item.id,
        name: item.name,
        type: 'line' as const,
        data: filterByRange(points, range).map((p) => ({
          date: p.fecha,
          value: p.value,
        })),
      }
    })
  }, [index, range])

  const heatPeriodos = useMemo(() => lastNPeriodos(index.periodos, 24), [index.periodos])
  const heatCells = useMemo(
    () =>
      heatmapDivisiones({
        aperturas,
        index,
        regionId: heatRegion,
        periodos: heatPeriodos,
      }),
    [aperturas, index, heatRegion, heatPeriodos],
  )
  const heatDivisiones = useMemo(() => {
    const byId = new Map(aperturas.map((a) => [a.id, a.descripcion]))
    return IPC_DIVISION_IDS.map((id) => ({
      id,
      label: byId.get(id) ?? id,
    }))
  }, [aperturas])

  const contrib = useMemo(() => {
    if (!lastPeriodo) return { rows: [], metodo: CONTRIBUTION_METHOD_APROX }
    return incidenciasPorDivision({
      aperturas,
      index,
      periodo: lastPeriodo,
      regionId: contribRegion,
    })
  }, [aperturas, index, lastPeriodo, contribRegion])

  const ranking = useMemo(() => {
    if (!lastPeriodo) return []
    return rankingAperturas({
      aperturas,
      index,
      periodo: lastPeriodo,
      regionId: rankRegion,
    }).filter((row) => matchesQuery(`${row.descripcion} ${row.codigo} ${row.nivel}`, rankQuery))
  }, [aperturas, index, lastPeriodo, rankRegion, rankQuery])

  const rankingColumns = useMemo<ColumnDef<(typeof ranking)[number]>[]>(
    () => [
      { accessorKey: 'codigo', header: 'Código' },
      { accessorKey: 'descripcion', header: 'Apertura' },
      { accessorKey: 'nivel', header: 'Nivel' },
      {
        accessorKey: 'vm',
        header: 'Mensual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => pct(getValue<number | null>()),
      },
      {
        accessorKey: 'via',
        header: 'Interanual %',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => pct(getValue<number | null>()),
      },
    ],
    [],
  )

  const rankingCsv = ranking.map((row) => ({
    codigo: row.codigo,
    apertura: row.descripcion,
    nivel: row.nivel,
    vm: row.vm,
    via: row.via,
    region: rankRegion,
    periodo: lastPeriodo,
  }))

  const mapValues = useMemo(() => {
    if (!mapPeriodo) return {}
    return valuesByDepartamento({
      departamentos: deptosQuery.data?.departamentos ?? [],
      index,
      periodo: mapPeriodo,
      aperturaId: mapApertura,
      metric: mapMetric,
    })
  }, [deptosQuery.data, index, mapPeriodo, mapApertura, mapMetric])

  const selectedDepto = (deptosQuery.data?.departamentos ?? []).find(
    (d) => d.id === selectedId,
  )
  const selectedRegion = selectedDepto ? regionForDepartamento(selectedDepto) : null
  const selectedValue =
    selectedRegion && mapPeriodo
      ? metricValue(
          lookupIpc(index, mapPeriodo, selectedRegion, mapApertura),
          mapMetric,
        )
      : null

  const mapIndicadores = divisionOptions(aperturas)
  const lastFecha = lastPeriodo ? periodoToFecha(lastPeriodo) : null
  const fechaDates = index.periodos.map((periodo) => periodoToFecha(periodo))

  return (
    <div className="space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">IPC detallado</h1>
          <p className="text-muted-foreground text-xs">
            Índice de precios al consumidor por apertura, categoría y región.{' '}
            <Link
              to="/economia/inflacion"
              className="underline-offset-2 hover:underline"
            >
              Ver inflación nacional
            </Link>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {KPI_ITEMS.map((item) => {
          const row = kpi(item.id)
          return (
            <KpiSlot
              key={item.id}
              label={item.label}
              loading={loading}
              error={error}
              empty={!loading && !error && row?.vm == null}
              value={row?.vm ?? undefined}
              format="number"
              unit="%"
              footer={
                row?.via != null ? `Interanual ${formatNumber(row.via)} %` : undefined
              }
              sources={SOURCE_BADGES}
              asOf={lastFecha}
              panelKey={`ipc-kpi-${item.id}`}
            />
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedTabs
          tabs={INFLATION_RANGES}
          value={range}
          onChange={(id) => setRange(id as ChartRange)}
          aria-label="Rango"
        />
        <SegmentedTabs
          tabs={[
            { id: 'vm', label: 'Mensual' },
            { id: 'via', label: 'Interanual' },
          ]}
          value={metric}
          onChange={(id) => setMetric(id as 'vm' | 'via')}
          aria-label="Métrica"
        />
      </div>

      <DashboardPanel
        title="Núcleo, regulados y estacionales"
        description={`Variación ${metric === 'vm' ? 'mensual' : 'interanual'} del IPC nacional`}
        panelKey="ipc-nucleo-regulados"
        loading={loading}
        error={error ? 'No se pudo cargar el IPC' : null}
        empty={!loading && !error && coreSeries.every((s) => s.data.length === 0)}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <TimeSeriesChart series={coreSeries} height={300} />
      </DashboardPanel>

      <DashboardPanel
        title="Bienes y servicios"
        description="Variación interanual del IPC nacional"
        panelKey="ipc-bienes-servicios"
        loading={loading}
        error={error ? 'No se pudo cargar el IPC' : null}
        empty={!loading && !error && bienesServicios.every((s) => s.data.length === 0)}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <TimeSeriesChart series={bienesServicios} height={260} />
      </DashboardPanel>

      <DashboardPanel
        title="Variación mensual por división"
        description="Doce divisiones COICOP en los últimos 24 meses"
        panelKey="ipc-heatmap-divisiones"
        loading={loading}
        error={error ? 'No se pudo cargar el IPC' : null}
        empty={!loading && !error && heatCells.every((c) => c.vm == null)}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <label className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px] uppercase">
            Región
            <select
              value={heatRegion}
              onChange={(e) => setHeatRegion(asRegionId(e.target.value))}
              className="border-border bg-background text-foreground h-6 rounded-sm border px-1.5 font-mono text-[11px]"
            >
              {IPC_REGION_IDS.map((id) => (
                <option key={id} value={id}>
                  {IPC_REGION_LABEL[id]}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <IpcHeatmap cells={heatCells} periodos={heatPeriodos} divisiones={heatDivisiones} />
      </DashboardPanel>

      <DashboardPanel
        title="Contribución por división"
        description={`${formatPeriodoMes(lastPeriodo)} · ${contrib.metodo}`}
        panelKey="ipc-contribucion"
        loading={loading}
        error={error ? 'No se pudo cargar el IPC' : null}
        empty={!loading && !error && contrib.rows.length === 0}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <label className="text-muted-foreground flex items-center gap-1.5 font-mono text-[10px] uppercase">
            Región
            <select
              value={contribRegion}
              onChange={(e) => setContribRegion(asRegionId(e.target.value))}
              className="border-border bg-background text-foreground h-6 rounded-sm border px-1.5 font-mono text-[11px]"
            >
              {IPC_REGION_IDS.map((id) => (
                <option key={id} value={id}>
                  {IPC_REGION_LABEL[id]}
                </option>
              ))}
            </select>
          </label>
        }
      >
        <HorizontalBarChart
          items={[...contrib.rows]
            .sort((a, b) => b.contribucion - a.contribucion)
            .map((row) => ({
              label: row.descripcion,
              value: row.contribucion,
            }))}
          unit=" pp"
          labelWidth={168}
          valueFormatter={(n) => formatNumber(n)}
        />
      </DashboardPanel>

      <DashboardPanel
        title="Ranking de aperturas"
        description={`Nivel más fino disponible · ${formatPeriodoMes(lastPeriodo)}`}
        panelKey="ipc-ranking-aperturas"
        loading={loading}
        error={error ? 'No se pudo cargar el IPC' : null}
        empty={!loading && !error && ranking.length === 0}
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={rankRegion}
              onChange={(e) => setRankRegion(asRegionId(e.target.value))}
              className="border-border bg-background text-foreground h-6 rounded-sm border px-1.5 font-mono text-[11px]"
            >
              {IPC_REGION_IDS.map((id) => (
                <option key={id} value={id}>
                  {IPC_REGION_LABEL[id]}
                </option>
              ))}
            </select>
            <Input
              value={rankQuery}
              onChange={(e) => setRankQuery(e.target.value)}
              placeholder="Buscar apertura"
              className="h-6 w-40 rounded-sm font-mono text-[11px]"
            />
            <DownloadCsvButton filename="ipc-ranking.csv" rows={rankingCsv} />
          </div>
        }
      >
        <HistorialTable
          data={ranking}
          columns={rankingColumns}
          initialSorting={[{ id: 'vm', desc: true }]}
          pageSize={20}
        />
      </DashboardPanel>

      <DashboardPanel
        title="Comparación regional"
        description="Departamentos coloreados según la región IPC de INDEC"
        panelKey="ipc-mapa-regional"
        loading={loading || deptosQuery.isLoading}
        error={
          error || deptosQuery.isError ? 'No se pudo cargar el mapa regional' : null
        }
        sources={SOURCE_BADGES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={<MapCopyLinkButton />}
      >
        <div className="grid gap-3 lg:grid-cols-[13rem_minmax(0,1fr)_12rem]">
          <MapControls>
            <MapControlField label="Indicador">
              <MapSelect
                value={mapApertura}
                onChange={(e) =>
                  setSearch({
                    ind:
                      e.target.value === IPC_APERTURA.nivelGeneral
                        ? undefined
                        : e.target.value,
                  })
                }
              >
                {mapIndicadores.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </MapSelect>
            </MapControlField>
            <MapControlField label="Métrica">
              <MapSelect
                value={mapMetric}
                onChange={(e) =>
                  setSearch({
                    met: e.target.value === 'vm' ? undefined : 'via',
                  })
                }
              >
                <option value="vm">Mensual</option>
                <option value="via">Interanual</option>
              </MapSelect>
            </MapControlField>
            <MapControlField label="Período">
              <MapSelect
                value={mapPeriodo ?? ''}
                onChange={(e) => {
                  const value = e.target.value
                  setSearch({
                    periodo:
                      !value || value === index.periodos.at(-1) ? undefined : value,
                  })
                }}
              >
                {[...index.periodos].reverse().map((periodo) => (
                  <option key={periodo} value={periodo}>
                    {formatPeriodoMes(periodo)}
                  </option>
                ))}
              </MapSelect>
            </MapControlField>
          </MapControls>
          <div className="h-[420px] min-h-[320px]">
            <ChoroplethMap
              level="departamentos"
              values={mapValues}
              valueFormatter={(value) => `${formatNumber(value)} %`}
              palette="greenToRed"
              selectedId={selectedId}
              onSelect={select}
              height="fill"
              tooltipExtra={(ctx) => {
                const depto = (deptosQuery.data?.departamentos ?? []).find(
                  (d) => d.id === ctx.id,
                )
                const region = depto ? regionForDepartamento(depto) : null
                return region ? [`Región IPC: ${IPC_REGION_LABEL[region]}`] : []
              }}
            />
          </div>
          <div className="space-y-2">
            <MapKpi
              label={selectedDepto ? selectedDepto.nombre : 'Selección'}
              displayValue={
                selectedValue == null ? 'Elegí un departamento' : pct(selectedValue)
              }
              footer={
                selectedRegion
                  ? `${IPC_REGION_LABEL[selectedRegion]} · ${formatPeriodoMes(mapPeriodo)}`
                  : 'Clic en el mapa'
              }
              sources={SOURCE_BADGES}
              panelKey="ipc-mapa-seleccion"
            />
            <MapLegendNote>
              Fuente: ArgentinaDatos, con datos del IPC (INDEC). {IPC_MAPA_APROXIMACION}
            </MapLegendNote>
          </div>
        </div>
      </DashboardPanel>

      <SourceMetaBlock
        dates={fechaDates}
        meta={{
          agency: IPC_SOURCE_LABEL,
          url: IPC_SOURCES.series.url,
          frequency: 'Mensual',
          unit: '%',
          lastDataDate: lastFecha,
        }}
      />
      <IpcDetalleSheet
        open={detailOpen}
        onOpenChange={onOpenChange}
        deptoName={selectedDepto?.nombre ?? null}
        provinciaName={selectedDepto?.provinciaNombre ?? null}
        regionId={selectedRegion}
        periodo={mapPeriodo}
        aperturaId={mapApertura}
        aperturaLabel={
          mapIndicadores.find((item) => item.id === mapApertura)?.label ?? mapApertura
        }
        metric={mapMetric}
        index={index}
      />
    </div>
  )
}
