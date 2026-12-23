import { useMemo, useState } from 'react'
import { Lightning, ChartLine, Factory, MapTrifold } from '@phosphor-icons/react'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import { MapKpi, MapLegendNote, MapSelect } from '@/components/map-explorer'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { EnergiaDemandaMapa } from '@/features/economia/components/EnergiaDemandaMapa'
import { EnergiaEmbalsesSection } from '@/features/economia/components/EnergiaEmbalsesSection'
import { EnergiaParticipacionChart } from '@/features/economia/components/EnergiaParticipacionChart'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  ENERGIA_EMBALSES_FOOTNOTE,
  ENERGIA_FOOTNOTE,
  ENERGIA_GENERACION_NOTE,
  ENERGIA_SOURCE_LABEL,
  completeDemandaRows,
  bigRegionLatest,
  dailyGenerationSeries,
  dailyRegionOptions,
  demandaForRegion,
  demandLiveSeries,
  formatGwh,
  formatGwhAxis,
  formatMw,
  formatMwAxis,
  formatShare,
  formatSignedPct,
  formatTemp,
  generacionForRegion,
  generationLiveSeries,
  latestFecha,
  latestGenerationRow,
  latestObservedDemand,
  latestTemperature,
  liveRegionOptions,
  liveStamp,
  participationSlices,
  pctDiff,
  peakDemand,
  regionLabel,
  seriesPoints,
  tableRegionRows,
  uniqueFechas,
} from '@/features/economia/lib/energia'
import {
  useCammesaDemanda,
  useCammesaGeneracion,
  useCammesaParticipacion,
  useEnergiaDemanda,
  useEnergiaGeneracion,
  useEnergiaMeta,
  useEnergiaRegiones,
} from '@/hooks/economia/use-energia'
import { formatDate } from '@/lib/format'
import { CAMMESA_LIVE_SOURCE, ENERGIA_SOURCES } from '@/services/energia'
import { ENERGIA_SADI_ID } from '@/types/energia'
import { cn } from '@/lib/utils'

const SOURCE_DEMANDA = [ENERGIA_SOURCES.demanda]
const SOURCE_GENERACION = [ENERGIA_SOURCES.generacion]
const SOURCE_LIVE = [CAMMESA_LIVE_SOURCE]
const LIVE_EMPTY = 'sin datos en vivo'
const REGION_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 168 : 120

function signedClass(value: number | null | undefined): string | undefined {
  if (value == null || !Number.isFinite(value) || value === 0) return undefined
  return value > 0 ? 'text-positive' : 'text-negative'
}

function RegionSelect({
  value,
  options,
  onChange,
  disabled,
  label = 'Región',
}: {
  value: number
  options: Array<{ id: number; nombre: string }>
  onChange: (id: number) => void
  disabled?: boolean
  label?: string
}) {
  return (
    <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
      {label}
      <MapSelect
        value={String(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        aria-label={label}
        className="max-w-[14rem]"
        disabled={disabled || options.length === 0}
      >
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.nombre}
          </option>
        ))}
      </MapSelect>
    </label>
  )
}

export function EnergiaPage() {
  const metaQuery = useEnergiaMeta()
  const demandaQuery = useEnergiaDemanda()
  const generacionQuery = useEnergiaGeneracion()
  const regionesQuery = useEnergiaRegiones()

  const [liveRegion, setLiveRegion] = useState(ENERGIA_SADI_ID)
  const [dailyRegion, setDailyRegion] = useState(ENERGIA_SADI_ID)
  const [genRegion, setGenRegion] = useState(ENERGIA_SADI_ID)

  const liveDemandaQuery = useCammesaDemanda(liveRegion)
  const liveGeneracionQuery = useCammesaGeneracion(liveRegion)
  const liveParticipacionQuery = useCammesaParticipacion(liveRegion)

  const meta = metaQuery.data
  // Skip partial days (the current day is captured intraday) so KPIs and rankings use full days.
  const demandaRows = useMemo(
    () => completeDemandaRows(demandaQuery.data ?? []),
    [demandaQuery.data],
  )
  const generacionRows = useMemo(() => generacionQuery.data ?? [], [generacionQuery.data])
  const regiones = useMemo(() => regionesQuery.data ?? [], [regionesQuery.data])

  const liveOptions = useMemo(() => liveRegionOptions(regiones), [regiones])
  const dailyOptions = useMemo(
    () => dailyRegionOptions(demandaRows, regiones),
    [demandaRows, regiones],
  )
  const genOptions = useMemo(() => {
    const ids = new Set(generacionRows.map((row) => row.region))
    return liveOptions.filter((option) => ids.has(option.id) || ids.size === 0)
  }, [generacionRows, liveOptions])

  const liveDemanda = useMemo(() => liveDemandaQuery.data ?? [], [liveDemandaQuery.data])
  const liveGeneracion = useMemo(
    () => liveGeneracionQuery.data ?? [],
    [liveGeneracionQuery.data],
  )
  const liveParticipacion = liveParticipacionQuery.data ?? null
  const liveLoading =
    liveDemandaQuery.isLoading ||
    liveGeneracionQuery.isLoading ||
    liveParticipacionQuery.isLoading
  const liveDemandFailed =
    liveDemandaQuery.isError || (!liveLoading && liveDemanda.length === 0)
  const liveGenFailed =
    liveGeneracionQuery.isError ||
    (!liveGeneracionQuery.isLoading && liveGeneracion.length === 0)
  const livePartFailed =
    liveParticipacionQuery.isError ||
    (!liveParticipacionQuery.isLoading && liveParticipacion == null)

  const currentDemand = useMemo(() => latestObservedDemand(liveDemanda), [liveDemanda])
  const vsAyer = pctDiff(currentDemand?.demHoy, currentDemand?.demAyer)
  const vsSemana = pctDiff(currentDemand?.demHoy, currentDemand?.demSemanaAnt)
  const temperatura = latestTemperature(liveDemanda, currentDemand)
  const liveDemandCharts = useMemo(() => demandLiveSeries(liveDemanda), [liveDemanda])
  const liveGenSeries = useMemo(
    () => generationLiveSeries(liveGeneracion),
    [liveGeneracion],
  )
  const mixSlices = useMemo(
    () => participationSlices(liveParticipacion),
    [liveParticipacion],
  )
  const liveUpdatedAt = liveStamp(
    currentDemand?.fecha ?? liveParticipacion?.fecha ?? liveGeneracion.at(-1)?.fecha,
  )

  const demandaFechas = useMemo(() => uniqueFechas(demandaRows), [demandaRows])
  const latestDemandaFecha = useMemo(
    () => latestFecha(demandaRows) ?? meta?.demandaHasta ?? null,
    [demandaRows, meta?.demandaHasta],
  )
  const dailySeries = useMemo(
    () => demandaForRegion(demandaRows, dailyRegion),
    [dailyRegion, demandaRows],
  )
  const dailyPeak = useMemo(() => peakDemand(dailySeries), [dailySeries])
  const dailyName = regionLabel(dailyRegion, regiones, dailySeries[0]?.regionNombre)

  const comparisonRows = useMemo(
    () => bigRegionLatest(demandaRows, latestDemandaFecha),
    [demandaRows, latestDemandaFecha],
  )
  const comparisonItems = useMemo(
    () =>
      comparisonRows
        .slice()
        .sort((a, b) => (b.demandaMaxima ?? 0) - (a.demandaMaxima ?? 0))
        .map((row) => ({
          label: row.regionNombre,
          fullLabel: `${row.regionNombre}: pico ${formatMw(row.demandaMaxima)}, energía ${formatGwh(row.energia)}`,
          value: row.demandaMaxima ?? 0,
        })),
    [comparisonRows],
  )
  const provinceRows = useMemo(
    () => tableRegionRows(demandaRows, latestDemandaFecha, regiones),
    [demandaRows, latestDemandaFecha, regiones],
  )

  const genSeriesRows = useMemo(
    () => generacionForRegion(generacionRows, genRegion),
    [genRegion, generacionRows],
  )
  const genFechas = useMemo(() => uniqueFechas(genSeriesRows), [genSeriesRows])
  const genLatest = useMemo(() => latestGenerationRow(genSeriesRows), [genSeriesRows])
  const genStacked = useMemo(() => dailyGenerationSeries(genSeriesRows), [genSeriesRows])
  const genShort = genFechas.length > 0 && genFechas.length < 14
  const genName = regionLabel(genRegion, regiones, genLatest?.regionNombre)

  const dailyLoading = demandaQuery.isLoading
  const dailyError = demandaQuery.isError
  const genLoading = generacionQuery.isLoading
  const genError = generacionQuery.isError

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Energía</h1>
          <p className="text-muted-foreground text-xs">
            Demanda y generación eléctrica del SADI. El panel en vivo lee CAMMESA cada
            cinco minutos. Las series diarias las publica ArgentinaDatos a partir de esos
            datos, con demanda desde{' '}
            {formatDate(meta?.demandaDesde ?? demandaFechas[0] ?? '')}.
          </p>
        </div>
      </div>

      <DashboardSection
        title="Ahora"
        description="Demanda y generación del día en intervalos de cinco minutos."
        icon={Lightning}
        tone="activity"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <RegionSelect
              value={liveRegion}
              options={liveOptions}
              onChange={setLiveRegion}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            <MapKpi
              label="Demanda ahora"
              loading={liveDemandaQuery.isLoading}
              displayValue={
                liveDemandFailed ? LIVE_EMPTY : formatMw(currentDemand?.demHoy)
              }
              footer={
                currentDemand
                  ? `Misma hora: ayer ${formatMw(currentDemand.demAyer)}`
                  : 'Último punto observado'
              }
              sources={SOURCE_LIVE}
              panelKey="energia-kpi-demanda"
            />
            <MapKpi
              label="Vs ayer"
              loading={liveDemandaQuery.isLoading}
              displayValue={
                liveDemandFailed ? (
                  LIVE_EMPTY
                ) : (
                  <span className={signedClass(vsAyer)}>{formatSignedPct(vsAyer)}</span>
                )
              }
              footer="Diferencia porcentual a la misma hora"
              sources={SOURCE_LIVE}
              panelKey="energia-kpi-vs-ayer"
            />
            <MapKpi
              label="Vs semana anterior"
              loading={liveDemandaQuery.isLoading}
              displayValue={
                liveDemandFailed ? (
                  LIVE_EMPTY
                ) : (
                  <span className={signedClass(vsSemana)}>
                    {formatSignedPct(vsSemana)}
                  </span>
                )
              }
              footer="Diferencia porcentual a la misma hora"
              sources={SOURCE_LIVE}
              panelKey="energia-kpi-vs-semana"
            />
            <MapKpi
              label="Demanda prevista"
              loading={liveDemandaQuery.isLoading}
              displayValue={
                liveDemandFailed ? LIVE_EMPTY : formatMw(currentDemand?.demPrevista)
              }
              footer="Pronóstico CAMMESA para esta hora"
              sources={SOURCE_LIVE}
              panelKey="energia-kpi-prevista"
            />
            <MapKpi
              label="Temperatura"
              loading={liveDemandaQuery.isLoading}
              displayValue={liveDemandFailed ? LIVE_EMPTY : formatTemp(temperatura)}
              footer="Última temperatura informada"
              sources={SOURCE_LIVE}
              panelKey="energia-kpi-temp"
            />
          </div>

          <DashboardPanel
            title="Demanda del día"
            description="Hoy, ayer, misma hora de la semana anterior y prevista"
            panelKey="energia-live-demanda"
            loading={liveDemandaQuery.isLoading}
            error={liveDemandFailed ? LIVE_EMPTY : null}
            empty={
              !liveDemandaQuery.isLoading &&
              !liveDemandFailed &&
              liveDemandCharts.hoy.length === 0
            }
            emptyMessage={LIVE_EMPTY}
            sources={SOURCE_LIVE}
            updatedAt={liveUpdatedAt}
            updatedAtLabel="act."
            updatedAtPattern="HH:mm"
          >
            <TimeSeriesChart
              series={[
                {
                  id: 'hoy',
                  name: 'Hoy',
                  data: liveDemandCharts.hoy,
                  lineWidth: 2,
                  z: 4,
                },
                {
                  id: 'ayer',
                  name: 'Ayer',
                  data: liveDemandCharts.ayer,
                  lineOpacity: 0.85,
                },
                {
                  id: 'semana',
                  name: 'Semana anterior',
                  data: liveDemandCharts.semana,
                  lineOpacity: 0.75,
                },
                {
                  id: 'prevista',
                  name: 'Prevista',
                  data: liveDemandCharts.prevista,
                  lineOpacity: 0.7,
                },
              ]}
              height={300}
              formatValue={formatMw}
              yAxisFormatter={formatMwAxis}
              yAxisName="MW"
              unionDates
            />
            <MapLegendNote>
              El eje horizontal muestra la hora local (HH:mm). Los puntos futuros pueden
              no tener demanda observada todavía.
            </MapLegendNote>
          </DashboardPanel>

          <div className="grid min-w-0 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] [&>*]:min-w-0">
            <DashboardPanel
              title="Generación del día"
              description="Potencia por fuente, en MW"
              panelKey="energia-live-generacion"
              loading={liveGeneracionQuery.isLoading}
              error={liveGenFailed ? LIVE_EMPTY : null}
              empty={
                !liveGeneracionQuery.isLoading &&
                !liveGenFailed &&
                liveGenSeries.every((series) => series.data.length === 0)
              }
              emptyMessage={LIVE_EMPTY}
              sources={SOURCE_LIVE}
              updatedAt={liveStamp(liveGeneracion.at(-1)?.fecha)}
              updatedAtLabel="act."
              updatedAtPattern="HH:mm"
            >
              <TimeSeriesChart
                series={liveGenSeries.map((series) => ({
                  id: series.id,
                  name: series.name,
                  type: 'area' as const,
                  stack: 'gen',
                  color: series.color,
                  data: series.data,
                }))}
                height={280}
                formatValue={formatMw}
                yAxisFormatter={formatMwAxis}
                yAxisName="MW"
                unionDates
              />
            </DashboardPanel>

            <DashboardPanel
              title="Participación actual"
              description="Último corte de generación por fuente"
              panelKey="energia-live-participacion"
              loading={liveParticipacionQuery.isLoading}
              error={livePartFailed ? LIVE_EMPTY : null}
              empty={
                !liveParticipacionQuery.isLoading &&
                !livePartFailed &&
                mixSlices.length === 0
              }
              emptyMessage={LIVE_EMPTY}
              sources={SOURCE_LIVE}
              updatedAt={liveStamp(liveParticipacion?.fecha)}
              updatedAtLabel="act."
              updatedAtPattern="HH:mm"
            >
              <EnergiaParticipacionChart slices={mixSlices} />
              <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2">
                {mixSlices.map((slice) => (
                  <li
                    key={slice.key}
                    className="flex items-center justify-between gap-2 font-mono text-[11px]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="size-2 shrink-0 rounded-sm"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="truncate">{slice.name}</span>
                    </span>
                    <span className="tabular-nums">
                      {formatMw(slice.mw)} · {formatShare(slice.pct)}
                    </span>
                  </li>
                ))}
              </ul>
            </DashboardPanel>
          </div>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Series diarias"
        description="Pico de demanda, energía y temperatura máxima de la región seleccionada."
        icon={ChartLine}
        tone="markets"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <RegionSelect
              value={dailyRegion}
              options={dailyOptions}
              onChange={setDailyRegion}
              disabled={dailyOptions.length === 0}
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <MapKpi
              label={`Pico de la serie · ${dailyName}`}
              loading={dailyLoading}
              displayValue={
                dailyError ? 'Error al cargar' : formatMw(dailyPeak?.demandaMaxima)
              }
              footer={
                dailyPeak
                  ? `${formatDate(dailyPeak.fecha)} · ${dailyPeak.horaDemandaMaxima ?? '—'}`
                  : 'Máximo de demanda máxima diaria'
              }
              sources={SOURCE_DEMANDA}
              panelKey="energia-kpi-pico"
            />
            <MapKpi
              label={`Demanda máxima · ${formatDate(latestDemandaFecha ?? '')}`}
              loading={dailyLoading}
              displayValue={
                dailyError
                  ? 'Error al cargar'
                  : formatMw(dailySeries.at(-1)?.demandaMaxima)
              }
              footer={
                dailySeries.at(-1)?.horaDemandaMaxima
                  ? `Hora del pico ${dailySeries.at(-1)?.horaDemandaMaxima}`
                  : 'Último día de la serie'
              }
              sources={SOURCE_DEMANDA}
              panelKey="energia-kpi-pico-hoy"
            />
            <MapKpi
              label={`Energía · ${formatDate(latestDemandaFecha ?? '')}`}
              loading={dailyLoading}
              displayValue={
                dailyError ? 'Error al cargar' : formatGwh(dailySeries.at(-1)?.energia)
              }
              footer="Energía demandada en el último día"
              sources={SOURCE_DEMANDA}
              panelKey="energia-kpi-energia"
            />
          </div>

          <DashboardPanel
            title={`Demanda máxima · ${dailyName}`}
            description="MW del pico diario"
            panelKey="energia-serie-demanda"
            loading={dailyLoading}
            error={dailyError ? 'No se pudo cargar la demanda diaria' : null}
            empty={!dailyLoading && !dailyError && dailySeries.length === 0}
            sources={SOURCE_DEMANDA}
            updatedAt={latestDemandaFecha ?? undefined}
            updatedAtDates={demandaFechas}
          >
            <TimeSeriesChart
              series={[
                {
                  id: 'pico',
                  name: 'Demanda máxima',
                  data: seriesPoints(dailySeries, 'demandaMaxima'),
                },
              ]}
              height={260}
              formatValue={formatMw}
              yAxisFormatter={formatMwAxis}
              yAxisName="MW"
              xAxisMonthLabels
              dateGranularity="day"
              showLegend={false}
            />
          </DashboardPanel>

          <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
            <DashboardPanel
              title={`Energía diaria · ${dailyName}`}
              description="GWh demandados por día"
              panelKey="energia-serie-energia"
              loading={dailyLoading}
              error={dailyError ? 'No se pudo cargar la energía diaria' : null}
              empty={!dailyLoading && !dailyError && dailySeries.length === 0}
              sources={SOURCE_DEMANDA}
              updatedAt={latestDemandaFecha ?? undefined}
              updatedAtDates={demandaFechas}
            >
              <TimeSeriesChart
                series={[
                  {
                    id: 'energia',
                    name: 'Energía',
                    type: 'bar',
                    data: seriesPoints(dailySeries, 'energia'),
                  },
                ]}
                height={240}
                formatValue={formatGwh}
                yAxisFormatter={formatGwhAxis}
                yAxisName="GWh"
                yMin={0}
                xAxisMonthLabels
                dateGranularity="day"
                showLegend={false}
              />
            </DashboardPanel>

            <DashboardPanel
              title={`Temperatura máxima · ${dailyName}`}
              description="°C del día, cuando CAMMESA informó temperatura"
              panelKey="energia-serie-temp"
              loading={dailyLoading}
              error={dailyError ? 'No se pudo cargar la temperatura diaria' : null}
              empty={
                !dailyLoading &&
                !dailyError &&
                seriesPoints(dailySeries, 'temperaturaMaxima').length === 0
              }
              sources={SOURCE_DEMANDA}
              updatedAt={latestDemandaFecha ?? undefined}
              updatedAtDates={demandaFechas}
            >
              <TimeSeriesChart
                series={[
                  {
                    id: 'tmax',
                    name: 'Temperatura máxima',
                    data: seriesPoints(dailySeries, 'temperaturaMaxima'),
                  },
                ]}
                height={240}
                formatValue={formatTemp}
                yAxisName="°C"
                xAxisMonthLabels
                dateGranularity="day"
                showLegend={false}
              />
            </DashboardPanel>
          </div>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Comparación regional"
        description="Mapa provincial de demanda, pico de demanda del último día en las regiones grandes, y detalle de provincias y distribuidoras."
        icon={MapTrifold}
        tone="territory"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <EnergiaDemandaMapa
            rows={demandaRows}
            loading={dailyLoading}
            error={dailyError}
          />
          <DashboardPanel
            title={`Demanda máxima por región · ${formatDate(latestDemandaFecha ?? '')}`}
            description="MW del pico diario en las nueve regiones"
            panelKey="energia-regiones-barras"
            loading={dailyLoading}
            error={dailyError ? 'No se pudo cargar la comparación regional' : null}
            empty={!dailyLoading && !dailyError && comparisonItems.length === 0}
            sources={SOURCE_DEMANDA}
            updatedAt={latestDemandaFecha ?? undefined}
            updatedAtDates={demandaFechas}
          >
            <HorizontalBarChart
              items={comparisonItems}
              unit=""
              valueFormatter={formatMw}
              axisFormatter={formatMwAxis}
              splitNumber={4}
              labelWidth={REGION_LABEL_WIDTH}
            />
          </DashboardPanel>

          <DashboardPanel
            title={`Provincias y distribuidoras · ${formatDate(latestDemandaFecha ?? '')}`}
            description="Energía, pico de demanda y temperatura media"
            panelKey="energia-regiones-tabla"
            loading={dailyLoading || regionesQuery.isLoading}
            error={dailyError ? 'No se pudo cargar el detalle provincial' : null}
            empty={
              !dailyLoading &&
              !regionesQuery.isLoading &&
              !dailyError &&
              provinceRows.length === 0
            }
            sources={SOURCE_DEMANDA}
            updatedAt={latestDemandaFecha ?? undefined}
            updatedAtDates={demandaFechas}
          >
            <div className="min-w-0 overflow-x-auto">
              <table className="w-full min-w-[28rem] border-collapse text-left">
                <thead>
                  <tr>
                    <th className="text-muted-foreground px-1.5 py-1 font-mono text-[10px] font-normal uppercase">
                      Región
                    </th>
                    <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                      Energía
                    </th>
                    <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                      Pico
                    </th>
                    <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                      Hora
                    </th>
                    <th className="text-muted-foreground px-1.5 py-1 text-right font-mono text-[10px] font-normal uppercase">
                      Temp. media
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {provinceRows.map((row) => (
                    <tr key={row.region} className="border-border/60 border-t">
                      <th className="max-w-[14rem] truncate px-1.5 py-1 text-left text-[11px] font-normal">
                        {row.regionNombre}
                      </th>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatGwh(row.energia)}
                      </td>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatMw(row.demandaMaxima)}
                      </td>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {row.horaDemandaMaxima ?? '—'}
                      </td>
                      <td className="px-1.5 py-1 text-right font-mono text-[11px] tabular-nums">
                        {formatTemp(row.temperaturaMedia)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <MapLegendNote>
              El total del SADI y las nueve regiones grandes no entran en esta tabla.
              Tierra del Fuego puede figurar sin serie de demanda.
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Generación diaria"
        description="Energía generada por fuente. ArgentinaDatos captura esta serie desde diciembre de 2026."
        icon={Factory}
        tone="savings"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-end gap-2">
            <RegionSelect
              value={genRegion}
              options={genOptions.length > 0 ? genOptions : liveOptions}
              onChange={setGenRegion}
            />
          </div>

          <DashboardPanel
            title={`Generación por fuente · ${genName}`}
            description="GWh diarios apilados por fuente"
            panelKey="energia-serie-generacion"
            loading={genLoading}
            error={genError ? 'No se pudo cargar la generación diaria' : null}
            empty={!genLoading && !genError && genSeriesRows.length === 0}
            sources={SOURCE_GENERACION}
            updatedAt={genLatest?.fecha}
            updatedAtDates={genFechas}
          >
            <TimeSeriesChart
              series={genStacked.map((series) => ({
                id: series.id,
                name: series.name,
                type: 'bar' as const,
                stack: 'gen-diaria',
                color: series.color,
                data: series.data,
              }))}
              height={300}
              formatValue={formatGwh}
              yAxisFormatter={formatGwhAxis}
              yAxisName="GWh"
              yMin={0}
              dateGranularity="day"
              unionDates
            />
            {genLatest?.participacion ? (
              <ul className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-5">
                {(
                  [
                    ['hidraulica', genLatest.participacion.hidraulica],
                    ['termica', genLatest.participacion.termica],
                    ['nuclear', genLatest.participacion.nuclear],
                    ['renovable', genLatest.participacion.renovable],
                    ['importacion', genLatest.participacion.importacion],
                  ] as const
                ).map(([key, value]) => (
                  <li key={key} className="text-muted-foreground font-mono text-[10px]">
                    {key === 'hidraulica'
                      ? 'Hidráulica'
                      : key === 'termica'
                        ? 'Térmica'
                        : key === 'nuclear'
                          ? 'Nuclear'
                          : key === 'renovable'
                            ? 'Renovable'
                            : 'Importación'}{' '}
                    <span className="text-foreground">{formatShare(value)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <MapLegendNote>
              {genShort
                ? `La historia todavía es corta (${genFechas.length} ${
                    genFechas.length === 1 ? 'día' : 'días'
                  }). ${ENERGIA_GENERACION_NOTE}.`
                : `${ENERGIA_GENERACION_NOTE}.`}
              {genLatest && genLatest.completo === false
                ? ' El último día aún no está completo.'
                : ''}
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <EnergiaEmbalsesSection />

      <SourceMetaBlock
        meta={{
          agency: ENERGIA_SOURCE_LABEL,
          url: ENERGIA_SOURCES.demanda.url,
          frequency: meta?.frecuencia ?? 'Diaria',
          unit: 'MW, GWh y °C',
          lastDataDate: latestDemandaFecha,
        }}
        dates={demandaFechas}
      />
      <p className={cn('text-muted-foreground font-mono text-[10px]')}>
        {ENERGIA_FOOTNOTE} Demanda{' '}
        {formatDate(meta?.demandaDesde ?? demandaFechas[0] ?? '')}–
        {formatDate(meta?.demandaHasta ?? latestDemandaFecha ?? '')}. Generación:{' '}
        {ENERGIA_GENERACION_NOTE}. {ENERGIA_EMBALSES_FOOTNOTE}
      </p>
    </div>
  )
}
