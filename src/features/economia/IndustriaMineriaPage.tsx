import { useMemo, useState } from 'react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { MapKpi } from '@/components/map-explorer/MapKpi'
import { MapSelect } from '@/components/map-explorer/MapControls'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EconomiaSubNav } from '@/features/economia/components/EconomiaSubNav'
import { EmaeSectorHeatmap } from '@/features/economia/components/EmaeSectorHeatmap'
import { IsacSection } from '@/features/economia/components/IsacSection'
import { MineriaDesgloseTable } from '@/features/economia/components/MineriaDesgloseTable'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  IPI_DIVISION_DEFAULT_IDS,
  IPI_DIVISION_MAX_SELECTED,
  IPI_FOOTNOTE,
  IPI_HEATMAP_MONTHS,
  IPI_MINING_CHART_IDS,
  IPI_RANGES,
  IPI_SOURCE_LABEL,
  defaultMiningExpandedIds,
  divisionKpis,
  fechaToChartDate,
  filterByEmaeRange,
  formatEmaeMes,
  formatIndex,
  formatSignedPct,
  heatmapAperturaYoy,
  lastNMeses,
  latestSeriePoint,
  manufactureroDivisiones,
  miningTreeRows,
  monthAperturaRows,
  rankingByYoy,
  rebaseDesestacionalizada,
  rebaseIndexSeries,
  resolveMes,
  toggleSectorSelection,
  uniqueMeses,
  yoyOriginalSeries,
  type IpiRange,
} from '@/features/economia/lib/actividad-ipi'
import { ISAC_FOOTNOTE } from '@/features/economia/lib/actividad-isac'
import {
  useActividadIpiManufacturero,
  useActividadIpiManufactureroDivisiones,
  useActividadIpiMeta,
  useActividadIpiMinero,
  useActividadIpiMineroDesglose,
} from '@/hooks/economia/use-actividad-ipi'
import { ACTIVIDAD_IPI_SOURCES } from '@/services/actividad-ipi'
import { cn } from '@/lib/utils'

const SOURCE_MANUFACTURERO = [ACTIVIDAD_IPI_SOURCES.manufacturero]
const SOURCE_DIVISIONES = [ACTIVIDAD_IPI_SOURCES.manufactureroDivisiones]
const SOURCE_MINERO = [ACTIVIDAD_IPI_SOURCES.minero]
const SOURCE_DESGLOSE = [ACTIVIDAD_IPI_SOURCES.mineroDesglose]

export function IndustriaMineriaPage() {
  const metaQuery = useActividadIpiMeta()
  const manufactureroQuery = useActividadIpiManufacturero()
  const divisionesQuery = useActividadIpiManufactureroDivisiones()
  const mineroQuery = useActividadIpiMinero()
  const desgloseQuery = useActividadIpiMineroDesglose()

  const [mes, setMes] = useState<string | null>(null)
  const [prodRange, setProdRange] = useState<IpiRange>('5A')
  const [prodMetric, setProdMetric] = useState<'indice' | 'yoy'>('indice')
  const [evoRange, setEvoRange] = useState<IpiRange>('5A')
  const [selectedIds, setSelectedIds] = useState<string[]>([...IPI_DIVISION_DEFAULT_IDS])
  const [expandedIds, setExpandedIds] = useState<Set<string> | null>(null)

  const meta = metaQuery.data
  const manufacturero = useMemo(
    () => manufactureroQuery.data ?? [],
    [manufactureroQuery.data],
  )
  const minero = useMemo(() => mineroQuery.data ?? [], [mineroQuery.data])
  const divisiones = useMemo(() => divisionesQuery.data ?? [], [divisionesQuery.data])
  const desglose = useMemo(() => desgloseQuery.data ?? [], [desgloseQuery.data])
  const catalogoMan = useMemo(
    () => manufactureroDivisiones(meta?.manufacturero),
    [meta],
  )
  const catalogoMin = useMemo(() => meta?.minero ?? [], [meta])

  const lastMan = latestSeriePoint(manufacturero)
  const lastMin = latestSeriePoint(minero)
  const latestMes = useMemo(
    () => manufacturero.at(-1)?.fecha ?? meta?.ultimoMes.manufacturero ?? null,
    [manufacturero, meta],
  )
  const mesLabel = formatEmaeMes(latestMes)

  const divisionRows = useMemo(
    () => divisiones.filter((row) => row.nivel === 'division'),
    [divisiones],
  )
  const yoyMeses = useMemo(
    () => uniqueMeses(divisionRows.filter((row) => row.variacionInteranual != null)),
    [divisionRows],
  )
  const selectedMes = useMemo(
    () => resolveMes(mes, yoyMeses, latestMes),
    [latestMes, mes, yoyMeses],
  )
  const selectedMesLabel = formatEmaeMes(selectedMes)
  const latestDivisionRows = useMemo(
    () =>
      monthAperturaRows({
        rows: divisionRows,
        catalogo: catalogoMan,
        fecha: latestMes,
        nivel: 'division',
      }),
    [catalogoMan, divisionRows, latestMes],
  )
  const latestKpis = useMemo(() => divisionKpis(latestDivisionRows), [latestDivisionRows])
  const monthRows = useMemo(
    () =>
      monthAperturaRows({
        rows: divisionRows,
        catalogo: catalogoMan,
        fecha: selectedMes,
        nivel: 'division',
      }),
    [catalogoMan, divisionRows, selectedMes],
  )
  const ranking = useMemo(() => rankingByYoy(monthRows), [monthRows])
  const heatMeses = useMemo(
    () => lastNMeses(yoyMeses, IPI_HEATMAP_MONTHS, selectedMes),
    [selectedMes, yoyMeses],
  )
  const heatSectores = useMemo(
    () =>
      catalogoMan.map((item) => ({
        id: item.id,
        label: item.nombreCorto,
        nombre: item.nombre,
      })),
    [catalogoMan],
  )
  const heatCells = useMemo(
    () =>
      heatmapAperturaYoy({
        rows: divisionRows,
        ids: heatSectores.map((item) => item.id),
        meses: heatMeses,
      }),
    [divisionRows, heatMeses, heatSectores],
  )

  const miningChartRows = useMemo(
    () =>
      monthAperturaRows({
        rows: desglose,
        catalogo: catalogoMin,
        fecha: selectedMes,
        ids: IPI_MINING_CHART_IDS,
      }),
    [catalogoMin, desglose, selectedMes],
  )
  const miningRanking = useMemo(() => rankingByYoy(miningChartRows), [miningChartRows])
  const miningTree = useMemo(
    () =>
      miningTreeRows({
        rows: desglose,
        catalogo: catalogoMin,
        fecha: selectedMes,
      }),
    [catalogoMin, desglose, selectedMes],
  )
  const defaultExpanded = useMemo(
    () => new Set(defaultMiningExpandedIds(catalogoMin)),
    [catalogoMin],
  )
  const openIds = expandedIds ?? defaultExpanded

  const prodSeries = useMemo(() => {
    if (prodMetric === 'yoy') {
      return [
        {
          id: 'ipi-man-yoy',
          name: 'IPI manufacturero',
          type: 'line' as const,
          data: yoyOriginalSeries(manufacturero, prodRange),
        },
        {
          id: 'ipi-min-yoy',
          name: 'IPI minero',
          type: 'line' as const,
          data: yoyOriginalSeries(minero, prodRange),
        },
      ]
    }
    return [
      {
        id: 'ipi-man',
        name: 'IPI manufacturero',
        type: 'line' as const,
        data: rebaseDesestacionalizada(manufacturero, prodRange),
      },
      {
        id: 'ipi-min',
        name: 'IPI minero',
        type: 'line' as const,
        data: rebaseDesestacionalizada(minero, prodRange),
      },
    ]
  }, [manufacturero, minero, prodMetric, prodRange])

  const evolutionSeries = useMemo(() => {
    return selectedIds.flatMap((divisionId) => {
      const labels = catalogoMan.find((item) => item.id === divisionId)
      const points = divisionRows
        .filter((row) => row.divisionId === divisionId && row.indice != null)
        .map((row) => ({ fecha: row.fecha, value: row.indice as number }))
      const filtered = filterByEmaeRange(points, evoRange)
      return [
        {
          id: divisionId,
          name: labels?.nombreCorto ?? divisionId,
          type: 'line' as const,
          data: rebaseIndexSeries(filtered),
        },
      ]
    })
  }, [catalogoMan, divisionRows, evoRange, selectedIds])

  const loadingHead =
    metaQuery.isLoading || manufactureroQuery.isLoading || mineroQuery.isLoading
  const errorHead =
    metaQuery.isError || manufactureroQuery.isError || mineroQuery.isError
  const loadingDiv = metaQuery.isLoading || divisionesQuery.isLoading
  const errorDiv = metaQuery.isError || divisionesQuery.isError
  const loadingMin = metaQuery.isLoading || desgloseQuery.isLoading
  const errorMin = metaQuery.isError || desgloseQuery.isError
  const lastFecha = latestMes ? fechaToChartDate(latestMes) : null
  const fechaDates = yoyMeses.map((mes) => fechaToChartDate(mes))
  const selectedFecha = selectedMes ? fechaToChartDate(selectedMes) : lastFecha

  const mesSelector = (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      Mes
      <MapSelect
        value={selectedMes ?? ''}
        onChange={(event) => setMes(event.target.value)}
        aria-label="Mes"
        className="w-28"
        disabled={yoyMeses.length === 0}
      >
        {[...yoyMeses].reverse().map((fecha) => (
          <option key={fecha} value={fecha}>
            {formatEmaeMes(fecha)}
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
            Industria, construcción y minería
          </h1>
          <p className="text-muted-foreground text-xs">
            Índices de producción industrial manufacturera y minera, e indicador
            de la construcción. El manufacturero usa base{' '}
            {meta?.anioBase.manufacturero ?? 2004}=100 desde 2016; el minero usa
            base {meta?.anioBase.minero ?? 2016}=100 desde 2017.
          </p>
        </div>
        <EconomiaSubNav />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        <MapKpi
          label={`IPI manufacturero interanual · ${mesLabel}`}
          loading={loadingHead}
          displayValue={
            errorHead ? 'Error al cargar' : formatSignedPct(lastMan?.variacionInteranual)
          }
          footer="Serie original"
          sources={SOURCE_MANUFACTURERO}
          panelKey="ipi-kpi-man-yoy"
        />
        <MapKpi
          label={`IPI manufacturero mensual · ${mesLabel}`}
          loading={loadingHead}
          displayValue={
            errorHead ? 'Error al cargar' : formatSignedPct(lastMan?.variacionMensual)
          }
          footer="Serie desestacionalizada"
          sources={SOURCE_MANUFACTURERO}
          panelKey="ipi-kpi-man-mm"
        />
        <MapKpi
          label={`IPI minero interanual · ${mesLabel}`}
          loading={loadingHead}
          displayValue={
            errorHead ? 'Error al cargar' : formatSignedPct(lastMin?.variacionInteranual)
          }
          footer="Serie original"
          sources={SOURCE_MINERO}
          panelKey="ipi-kpi-min-yoy"
        />
        <MapKpi
          label={`IPI minero mensual · ${mesLabel}`}
          loading={loadingHead}
          displayValue={
            errorHead ? 'Error al cargar' : formatSignedPct(lastMin?.variacionMensual)
          }
          footer="Serie desestacionalizada"
          sources={SOURCE_MINERO}
          panelKey="ipi-kpi-min-mm"
        />
        <MapKpi
          label={`Mayor suba industrial · ${mesLabel}`}
          loading={loadingDiv}
          displayValue={
            errorDiv ? 'Error al cargar' : (latestKpis.mayorSuba?.nombreCorto ?? '—')
          }
          footer={
            latestKpis.mayorSuba
              ? formatSignedPct(latestKpis.mayorSuba.variacionInteranual)
              : undefined
          }
          sources={SOURCE_DIVISIONES}
          panelKey="ipi-kpi-mayor-suba"
        />
        <MapKpi
          label={`Mayor caída industrial · ${mesLabel}`}
          loading={loadingDiv}
          displayValue={
            errorDiv ? 'Error al cargar' : (latestKpis.mayorCaida?.nombreCorto ?? '—')
          }
          footer={
            latestKpis.mayorCaida
              ? formatSignedPct(latestKpis.mayorCaida.variacionInteranual)
              : undefined
          }
          sources={SOURCE_DIVISIONES}
          panelKey="ipi-kpi-mayor-caida"
        />
      </div>

      <DashboardPanel
        title="Producción industrial y minera"
        description={
          prodMetric === 'indice'
            ? 'Nivel desestacionalizado rebasado a 100 al inicio del rango'
            : 'Variación interanual de la serie original'
        }
        panelKey="ipi-produccion"
        loading={loadingHead}
        error={errorHead ? 'No se pudo cargar la producción industrial y minera' : null}
        empty={
          !loadingHead &&
          !errorHead &&
          prodSeries.every((series) => series.data.length === 0)
        }
        sources={SOURCE_MANUFACTURERO}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              tabs={[
                { id: 'indice', label: 'Índice' },
                { id: 'yoy', label: 'Interanual' },
              ]}
              value={prodMetric}
              onChange={(id) => setProdMetric(id as 'indice' | 'yoy')}
              aria-label="Métrica de producción"
            />
            <SegmentedTabs
              tabs={[...IPI_RANGES]}
              value={prodRange}
              onChange={(id) => setProdRange(id as IpiRange)}
              aria-label="Rango de producción"
            />
          </div>
        }
      >
        <TimeSeriesChart
          series={prodSeries}
          height={280}
          formatValue={prodMetric === 'indice' ? formatIndex : formatSignedPct}
        />
      </DashboardPanel>

      <DashboardPanel
        title="Industria por división"
        description={`${selectedMesLabel} · variación interanual`}
        panelKey="ipi-industria-division"
        loading={loadingDiv}
        error={errorDiv ? 'No se pudo cargar la industria por división' : null}
        empty={!loadingDiv && !errorDiv && ranking.length === 0}
        sources={SOURCE_DIVISIONES}
        updatedAt={selectedFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={mesSelector}
      >
        <HorizontalBarChart
          items={ranking.map((row) => ({
            label: row.nombreCorto,
            fullLabel: row.nombre,
            value: row.variacionInteranual ?? 0,
          }))}
          unit=""
          diverging
          valueFormatter={formatSignedPct}
          splitNumber={4}
          labelWidth={148}
          className="min-w-0"
        />
      </DashboardPanel>

      <DashboardPanel
        title="Mapa de calor industrial"
        description="Variación interanual de cada división en los últimos 24 meses"
        panelKey="ipi-heatmap-industrial"
        loading={loadingDiv}
        error={errorDiv ? 'No se pudo cargar el mapa de calor' : null}
        empty={!loadingDiv && !errorDiv && heatCells.every((cell) => cell.value == null)}
        sources={SOURCE_DIVISIONES}
        updatedAt={selectedFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <EmaeSectorHeatmap
          cells={heatCells}
          meses={heatMeses}
          sectores={heatSectores}
          rowHeader="División"
        />
      </DashboardPanel>

      <DashboardPanel
        title="Minería por producto"
        description={`${selectedMesLabel} · variación interanual y desglose`}
        panelKey="ipi-mineria-producto"
        loading={loadingMin}
        error={errorMin ? 'No se pudo cargar la minería por producto' : null}
        empty={!loadingMin && !errorMin && miningTree.length === 0}
        sources={SOURCE_DESGLOSE}
        updatedAt={selectedFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <div className="space-y-3">
          <HorizontalBarChart
            items={miningRanking.map((row) => ({
              label: row.nombreCorto,
              fullLabel: row.nombre,
              value: row.variacionInteranual ?? 0,
            }))}
            unit=""
            diverging
            valueFormatter={formatSignedPct}
            splitNumber={4}
            labelWidth={148}
            className="min-w-0"
          />
          <MineriaDesgloseTable
            rows={miningTree}
            expandedIds={openIds}
            onToggle={(id) =>
              setExpandedIds((current) => {
                const next = new Set(current ?? defaultExpanded)
                if (next.has(id)) next.delete(id)
                else next.add(id)
                return next
              })
            }
          />
        </div>
      </DashboardPanel>

      <DashboardPanel
        title="Evolución por división"
        description="Índice rebasado a 100 al inicio del rango · hasta 4 divisiones"
        panelKey="ipi-evolucion-division"
        loading={loadingDiv}
        error={errorDiv ? 'No se pudo cargar la evolución por división' : null}
        empty={
          !loadingDiv &&
          !errorDiv &&
          evolutionSeries.every((series) => series.data.length === 0)
        }
        sources={SOURCE_DIVISIONES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <SegmentedTabs
            tabs={[...IPI_RANGES]}
            value={evoRange}
            onChange={(id) => setEvoRange(id as IpiRange)}
            aria-label="Rango de evolución"
          />
        }
      >
        <div className="mb-2 flex flex-wrap gap-1">
          {catalogoMan.map((item) => {
            const active = selectedIds.includes(item.id)
            const locked = !active && selectedIds.length >= IPI_DIVISION_MAX_SELECTED
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                aria-pressed={active}
                onClick={() =>
                  setSelectedIds((current) =>
                    toggleSectorSelection(current, item.id, IPI_DIVISION_MAX_SELECTED),
                  )
                }
                className={cn(
                  'rounded-sm border px-1.5 py-0.5 font-mono text-[10px]',
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border text-muted-foreground hover:text-foreground',
                  locked && 'cursor-not-allowed opacity-40',
                )}
                title={item.nombre}
              >
                {item.nombreCorto}
              </button>
            )
          })}
        </div>
        <TimeSeriesChart series={evolutionSeries} height={280} formatValue={formatIndex} />
      </DashboardPanel>

      <IsacSection />

      <SourceMetaBlock
        meta={{
          agency: IPI_SOURCE_LABEL,
          url: ACTIVIDAD_IPI_SOURCES.meta.url,
          frequency: 'Mensual',
          unit: 'índice',
          lastDataDate: lastFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {IPI_FOOTNOTE} {ISAC_FOOTNOTE}
      </p>
    </div>
  )
}
