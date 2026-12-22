import { useMemo, useState } from 'react'
import { HardHat } from '@phosphor-icons/react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote, MapSelect } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EmaeSectorHeatmap } from '@/features/economia/components/EmaeSectorHeatmap'
import {
  ISAC_HEATMAP_MONTHS,
  fechaToChartDate,
  formatEmaeMes,
  formatIndex,
  formatSignedPct,
  heatmapInsumoYoy,
  isacCatalogo,
  isacIndexSeries,
  lastNMeses,
  latestIsacPoint,
  monthInsumoRows,
  rankingByYoy,
  resolveMes,
  yoyMeses,
} from '@/features/economia/lib/actividad-isac'
import {
  useActividadIsac,
  useActividadIsacInsumos,
  useActividadIsacMeta,
} from '@/hooks/economia/use-actividad-isac'
import { ACTIVIDAD_ISAC_SOURCES } from '@/services/actividad-isac'

const SOURCE_SERIE = [ACTIVIDAD_ISAC_SOURCES.serie]
const SOURCE_INSUMOS = [ACTIVIDAD_ISAC_SOURCES.insumos]
const INSUMO_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 168 : 120

export function IsacSection() {
  const metaQuery = useActividadIsacMeta()
  const serieQuery = useActividadIsac()
  const insumosQuery = useActividadIsacInsumos()
  const [mes, setMes] = useState<string | null>(null)

  const meta = metaQuery.data
  const serie = useMemo(() => serieQuery.data ?? [], [serieQuery.data])
  const insumos = useMemo(() => insumosQuery.data ?? [], [insumosQuery.data])
  const catalogo = useMemo(() => isacCatalogo(meta, insumos), [insumos, meta])
  const lastPoint = latestIsacPoint(serie)
  const latestMes = serie.at(-1)?.fecha ?? meta?.ultimoMes ?? null
  const mesLabel = formatEmaeMes(latestMes)
  const mesesYoy = useMemo(() => yoyMeses(insumos), [insumos])
  const selectedMes = useMemo(
    () => resolveMes(mes, mesesYoy, latestMes),
    [latestMes, mes, mesesYoy],
  )
  const selectedMesLabel = formatEmaeMes(selectedMes)
  const monthRows = useMemo(
    () => monthInsumoRows({ rows: insumos, catalogo, fecha: selectedMes }),
    [catalogo, insumos, selectedMes],
  )
  const ranking = useMemo(() => rankingByYoy(monthRows), [monthRows])
  const heatMeses = useMemo(
    () => lastNMeses(mesesYoy, ISAC_HEATMAP_MONTHS, selectedMes),
    [mesesYoy, selectedMes],
  )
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
      heatmapInsumoYoy({
        rows: insumos,
        ids: heatSectores.map((item) => item.id),
        meses: heatMeses,
      }),
    [heatMeses, heatSectores, insumos],
  )
  const indexSeries = useMemo(
    () => [
      {
        id: 'isac-original',
        name: 'Original',
        type: 'line' as const,
        data: isacIndexSeries(serie, 'original'),
      },
      {
        id: 'isac-desest',
        name: 'Desestacionalizado',
        type: 'line' as const,
        data: isacIndexSeries(serie, 'desestacionalizado'),
      },
      {
        id: 'isac-tendencia',
        name: 'Tendencia-ciclo',
        type: 'line' as const,
        data: isacIndexSeries(serie, 'tendenciaCiclo'),
      },
    ],
    [serie],
  )

  const loadingSerie = metaQuery.isLoading || serieQuery.isLoading
  const errorSerie = metaQuery.isError || serieQuery.isError
  const loadingInsumos = metaQuery.isLoading || insumosQuery.isLoading
  const errorInsumos = metaQuery.isError || insumosQuery.isError
  const lastFecha = latestMes ? fechaToChartDate(latestMes) : null
  const fechaDates = serie.map((row) => fechaToChartDate(row.fecha))
  const selectedFecha = selectedMes ? fechaToChartDate(selectedMes) : lastFecha

  const mesSelector = (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      Mes
      <MapSelect
        value={selectedMes ?? ''}
        onChange={(event) => setMes(event.target.value)}
        aria-label="Mes de insumos"
        className="w-28"
        disabled={mesesYoy.length === 0}
      >
        {[...mesesYoy].reverse().map((fecha) => (
          <option key={fecha} value={fecha}>
            {formatEmaeMes(fecha)}
          </option>
        ))}
      </MapSelect>
    </label>
  )

  return (
    <DashboardSection
      title="Construcción"
      description="Indicador sintético de la actividad de la construcción e insumos representativos."
      icon={HardHat}
      tone="activity"
    >
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <MapKpi
            label={`ISAC interanual, ${mesLabel}`}
            loading={loadingSerie}
            displayValue={
              errorSerie
                ? 'Error al cargar'
                : formatSignedPct(lastPoint?.variacionInteranual)
            }
            footer="Serie original"
            sources={SOURCE_SERIE}
            panelKey="isac-kpi-yoy"
          />
          <MapKpi
            label={`ISAC mensual, ${mesLabel}`}
            loading={loadingSerie}
            displayValue={
              errorSerie
                ? 'Error al cargar'
                : formatSignedPct(lastPoint?.variacionMensual)
            }
            footer="Serie desestacionalizada"
            sources={SOURCE_SERIE}
            panelKey="isac-kpi-mm"
          />
        </div>

        <DashboardPanel
          title="Nivel del ISAC"
          description={`Índice base ${meta?.anioBase ?? 2004}=100`}
          panelKey="isac-nivel"
          loading={loadingSerie}
          error={errorSerie ? 'No se pudo cargar el ISAC' : null}
          empty={
            !loadingSerie &&
            !errorSerie &&
            indexSeries.every((series) => series.data.length === 0)
          }
          sources={SOURCE_SERIE}
          updatedAt={lastFecha ?? undefined}
          updatedAtDates={fechaDates}
        >
          <TimeSeriesChart
            series={indexSeries}
            height={280}
            formatValue={formatIndex}
            xAxisYearLabels
            unionDates
          />
          <MapLegendNote>
            El original es el índice publicado. El desestacionalizado quita el
            patrón mensual. La tendencia-ciclo suaviza el desestacionalizado.
          </MapLegendNote>
        </DashboardPanel>

        <DashboardPanel
          title="Insumos de la construcción"
          description={`Variación interanual, ${selectedMesLabel}`}
          panelKey="isac-insumos-yoy"
          loading={loadingInsumos}
          error={errorInsumos ? 'No se pudieron cargar los insumos' : null}
          empty={!loadingInsumos && !errorInsumos && ranking.length === 0}
          sources={SOURCE_INSUMOS}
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
            labelWidth={INSUMO_LABEL_WIDTH}
            className="min-w-0"
          />
        </DashboardPanel>

        <DashboardPanel
          title="Mapa de calor de insumos"
          description="Variación interanual de cada insumo en los últimos 24 meses"
          panelKey="isac-heatmap-insumos"
          loading={loadingInsumos}
          error={errorInsumos ? 'No se pudo cargar el mapa de calor' : null}
          empty={
            !loadingInsumos &&
            !errorInsumos &&
            heatCells.every((cell) => cell.value == null)
          }
          sources={SOURCE_INSUMOS}
          updatedAt={selectedFecha ?? undefined}
          updatedAtDates={fechaDates}
        >
          <EmaeSectorHeatmap
            cells={heatCells}
            meses={heatMeses}
            sectores={heatSectores}
            rowHeader="Insumo"
          />
        </DashboardPanel>
      </div>
    </DashboardSection>
  )
}
