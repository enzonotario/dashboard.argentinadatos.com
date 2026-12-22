import { useMemo, useState } from 'react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { SegmentedTabs } from '@/components/dashboard/SegmentedTabs'
import { MapKpi } from '@/components/map-explorer/MapKpi'
import { MapSelect } from '@/components/map-explorer/MapControls'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EmaeSectorHeatmap } from '@/features/economia/components/EmaeSectorHeatmap'
import {
  EMAE_SECTOR_DEFAULT_IDS,
  EMAE_SECTOR_FOOTNOTE,
  EMAE_SECTOR_MAX_SELECTED,
  EMAE_SECTOR_RANGES,
  fechaToChartDate,
  filterByEmaeRange,
  formatEmaeMes,
  formatIndex,
  formatSignedPct,
  heatmapSectorYoy,
  lastNMeses,
  monthSectorRows,
  rankingByYoy,
  rebaseIndexSeries,
  resolveMes,
  sectorKpis,
  toggleSectorSelection,
  uniqueMeses,
  type EmaeSectorRange,
} from '@/features/economia/lib/actividad-emae'
import {
  useActividadEmaeMeta,
  useActividadEmaeSectores,
} from '@/hooks/economia/use-actividad-emae'
import { ACTIVIDAD_EMAE_SOURCES } from '@/services/actividad-emae'
import { cn } from '@/lib/utils'

const SOURCE_SECTORES = [ACTIVIDAD_EMAE_SOURCES.sectores]

export function EmaeSectorSection() {
  const metaQuery = useActividadEmaeMeta()
  const sectoresQuery = useActividadEmaeSectores()
  const [mes, setMes] = useState<string | null>(null)
  const [range, setRange] = useState<EmaeSectorRange>('5A')
  const [metric, setMetric] = useState<'indice' | 'yoy'>('indice')
  const [selectedIds, setSelectedIds] = useState<string[]>([...EMAE_SECTOR_DEFAULT_IDS])

  const meta = metaQuery.data
  const rows = useMemo(() => sectoresQuery.data ?? [], [sectoresQuery.data])
  const yoyMeses = useMemo(
    () =>
      uniqueMeses(rows.filter((row) => row.variacionInteranual != null)),
    [rows],
  )
  const selectedMes = resolveMes(mes, yoyMeses, meta?.ultimoMes ?? null)
  const monthRows = useMemo(
    () => monthSectorRows({ rows, meta, fecha: selectedMes }),
    [meta, rows, selectedMes],
  )
  const ranking = useMemo(() => rankingByYoy(monthRows), [monthRows])
  const kpis = useMemo(() => sectorKpis(monthRows), [monthRows])
  const heatMeses = useMemo(
    () => lastNMeses(yoyMeses, 24, selectedMes),
    [selectedMes, yoyMeses],
  )
  const catalogo = useMemo(() => meta?.sectores ?? [], [meta])
  const heatSectores = useMemo(
    () =>
      catalogo.map((item) => ({
        id: item.id,
        label: item.nombreCorto,
        nombre: item.nombre,
      })),
    [catalogo],
  )
  const heatCells = useMemo(
    () =>
      heatmapSectorYoy({
        rows,
        sectorIds: heatSectores.map((item) => item.id),
        meses: heatMeses,
      }),
    [heatMeses, heatSectores, rows],
  )

  const evolutionSeries = useMemo(() => {
    return selectedIds.flatMap((sectorId) => {
      const labels = catalogo.find((item) => item.id === sectorId)
      const points = rows
        .filter((row) => row.sectorId === sectorId)
        .map((row) => ({
          fecha: row.fecha,
          indice: row.indice,
          yoy: row.variacionInteranual ?? null,
        }))
      const filtered = filterByEmaeRange(points, range)
      if (metric === 'yoy') {
        return [
          {
            id: sectorId,
            name: labels?.nombreCorto ?? sectorId,
            type: 'line' as const,
            data: filtered
              .filter((point) => point.yoy != null)
              .map((point) => ({
                date: fechaToChartDate(point.fecha),
                value: point.yoy as number,
              })),
          },
        ]
      }
      return [
        {
          id: sectorId,
          name: labels?.nombreCorto ?? sectorId,
          type: 'line' as const,
          data: rebaseIndexSeries(
            filtered.map((point) => ({ fecha: point.fecha, value: point.indice })),
          ),
        },
      ]
    })
  }, [catalogo, metric, range, rows, selectedIds])

  const loading = metaQuery.isLoading || sectoresQuery.isLoading
  const error = metaQuery.isError || sectoresQuery.isError
  const mesLabel = formatEmaeMes(selectedMes)
  const lastFecha = selectedMes ? fechaToChartDate(selectedMes) : null
  const fechaDates = uniqueMeses(rows).map((mes) => fechaToChartDate(mes))

  return (
    <section className="min-w-0 space-y-3" aria-labelledby="actividad-por-sector">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2
            id="actividad-por-sector"
            className="text-sm font-semibold tracking-tight"
          >
            Actividad por sector
          </h2>
          <p className="text-muted-foreground text-xs">
            Variación interanual del EMAE por sector de actividad, base {meta?.anioBase ?? 2004}.
          </p>
        </div>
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
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MapKpi
          label={`Mayor suba · ${mesLabel}`}
          loading={loading}
          displayValue={
            error ? 'Error al cargar' : (kpis.mayorSuba?.nombreCorto ?? '—')
          }
          footer={
            kpis.mayorSuba
              ? formatSignedPct(kpis.mayorSuba.variacionInteranual)
              : undefined
          }
          sources={SOURCE_SECTORES}
          panelKey="emae-kpi-mayor-suba"
        />
        <MapKpi
          label={`Mayor caída · ${mesLabel}`}
          loading={loading}
          displayValue={
            error ? 'Error al cargar' : (kpis.mayorCaida?.nombreCorto ?? '—')
          }
          footer={
            kpis.mayorCaida
              ? formatSignedPct(kpis.mayorCaida.variacionInteranual)
              : undefined
          }
          sources={SOURCE_SECTORES}
          panelKey="emae-kpi-mayor-caida"
        />
        <MapKpi
          label={`Sectores en alza y en baja · ${mesLabel}`}
          loading={loading}
          displayValue={
            error
              ? 'Error al cargar'
              : kpis.conDato === 0
                ? '—'
                : `${kpis.enAlza} en alza · ${kpis.enBaja} en baja`
          }
          footer={
            kpis.conDato > 0 ? `${kpis.conDato} sectores con dato` : undefined
          }
          sources={SOURCE_SECTORES}
          panelKey="emae-kpi-alza-baja"
        />
      </div>

      <DashboardPanel
        title="Variación interanual por sector"
        description={`${mesLabel} · serie original`}
        panelKey="emae-variacion-sector"
        loading={loading}
        error={error ? 'No se pudo cargar la variación sectorial' : null}
        empty={!loading && !error && ranking.length === 0}
        sources={SOURCE_SECTORES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <HorizontalBarChart
          items={ranking.map((row) => ({
            label: row.nombreCorto,
            fullLabel: row.sector,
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
        title="Mapa de calor sectorial"
        description="Variación interanual de cada sector en los últimos 24 meses"
        panelKey="emae-heatmap-sectorial"
        loading={loading}
        error={error ? 'No se pudo cargar el mapa de calor' : null}
        empty={!loading && !error && heatCells.every((cell) => cell.value == null)}
        sources={SOURCE_SECTORES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
      >
        <EmaeSectorHeatmap
          cells={heatCells}
          meses={heatMeses}
          sectores={heatSectores}
        />
      </DashboardPanel>

      <DashboardPanel
        title="Evolución por sector"
        description={
          metric === 'indice'
            ? 'Índice rebasado a 100 al inicio del rango · hasta 4 sectores'
            : 'Variación interanual · hasta 4 sectores'
        }
        panelKey="emae-evolucion-sector"
        loading={loading}
        error={error ? 'No se pudo cargar la evolución sectorial' : null}
        empty={
          !loading &&
          !error &&
          evolutionSeries.every((series) => series.data.length === 0)
        }
        sources={SOURCE_SECTORES}
        updatedAt={lastFecha ?? undefined}
        updatedAtDates={fechaDates}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedTabs
              tabs={[
                { id: 'indice', label: 'Índice' },
                { id: 'yoy', label: 'Interanual' },
              ]}
              value={metric}
              onChange={(id) => setMetric(id as 'indice' | 'yoy')}
              aria-label="Métrica de evolución"
            />
            <SegmentedTabs
              tabs={[...EMAE_SECTOR_RANGES]}
              value={range}
              onChange={(id) => setRange(id as EmaeSectorRange)}
              aria-label="Rango de evolución"
            />
          </div>
        }
      >
        <div className="mb-2 flex flex-wrap gap-1">
          {catalogo.map((item) => {
            const active = selectedIds.includes(item.id)
            const locked = !active && selectedIds.length >= EMAE_SECTOR_MAX_SELECTED
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                aria-pressed={active}
                onClick={() =>
                  setSelectedIds((current) => toggleSectorSelection(current, item.id))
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
        <TimeSeriesChart
          series={evolutionSeries}
          height={280}
          formatValue={metric === 'indice' ? formatIndex : formatSignedPct}
        />
      </DashboardPanel>

      <p className="text-muted-foreground font-mono text-[10px]">{EMAE_SECTOR_FOOTNOTE}</p>
    </section>
  )
}
