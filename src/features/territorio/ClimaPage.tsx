import { useEffect, useMemo, useRef, useState } from 'react'
import type { ColumnDef, SortingState } from '@tanstack/react-table'
import { CloudSun, Thermometer } from '@phosphor-icons/react'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import {
  MapKpi,
  MapLegendNote,
  MapSegmentedToggle,
  rankAmong,
} from '@/components/map-explorer'
import { ClimaDetalleSheet } from '@/features/territorio/components/ClimaDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { DashboardTable } from '@/components/tables/DashboardTable'
import { Input } from '@/components/ui/input'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import { ClimaMapa } from '@/features/territorio/components/ClimaMapa'
import {
  ClimaObservacionesMobileList,
  ClimaObservacionesSortControls,
} from '@/features/territorio/components/ClimaObservacionesMobile'
import { ClimaPronosticoChart } from '@/features/territorio/components/ClimaPronosticoChart'
import { ClimaStationSelect } from '@/features/territorio/components/ClimaStationSelect'
import {
  CLIMA_FOOTNOTE,
  CLIMA_MAP_METRIC_LABEL,
  CLIMA_MAP_METRICS,
  coldestStation,
  defaultForecastSlug,
  displayOrDash,
  filterObservations,
  finiteNumber,
  forecastDailySummaries,
  forecastStationOptions,
  formatDayLabel,
  formatHumidity,
  formatObservationStamp,
  formatPrecip,
  formatPressure,
  formatTemp,
  formatTempShort,
  formatWind,
  formatWindSpeed,
  hottestStation,
  isAntarcticStation,
  mapMetricValue,
  nationalMedianTemp,
  sortObservations,
  stationDisplayName,
  weekMaxRanking,
  weekMinRanking,
  windiestStation,
  yearRecords,
  type ClimaMapMetric,
  type ClimaWeekRankRow,
} from '@/features/territorio/lib/clima'
import {
  useClimaEstadoTiempo,
  useClimaEstaciones,
  useClimaMeta,
  useClimaPronostico,
  useClimaTemperaturas,
} from '@/hooks/territorio/use-clima'
import { formatDate } from '@/lib/format'
import { CLIMA_SOURCES } from '@/services/clima'
import type { ClimaEstadoRow } from '@/types/clima'

const SOURCE_ESTADO = [CLIMA_SOURCES.estadoTiempo]
const SOURCE_PRONOSTICO = [CLIMA_SOURCES.pronostico]
const SOURCE_TEMPS = [CLIMA_SOURCES.temperaturas]

export function ClimaPage() {
  const metaQuery = useClimaMeta()
  const estadoQuery = useClimaEstadoTiempo()
  const pronosticoQuery = useClimaPronostico()
  const estacionesQuery = useClimaEstaciones()

  const tempsAnchorRef = useRef<HTMLDivElement>(null)
  const [tempsEnabled, setTempsEnabled] = useState(true)
  const temperaturasQuery = useClimaTemperaturas(tempsEnabled)

  const [metric, setMetric] = useState<ClimaMapMetric>('temperatura')
  const [tableQuery, setTableQuery] = useState('')
  const [observationSorting, setObservationSorting] = useState<SortingState>([
    { id: 'estacion', desc: false },
  ])
  const [stationOverride, setStationOverride] = useState<string | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  useEffect(() => {
    const node = tempsAnchorRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setTempsEnabled(true)
        }
      },
      { rootMargin: '240px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const meta = metaQuery.data
  const estado = useMemo(() => estadoQuery.data ?? [], [estadoQuery.data])
  const pronostico = useMemo(() => pronosticoQuery.data ?? [], [pronosticoQuery.data])
  const estaciones = useMemo(() => estacionesQuery.data ?? [], [estacionesQuery.data])
  const temperaturas = useMemo(
    () => temperaturasQuery.data ?? [],
    [temperaturasQuery.data],
  )

  const observationFecha = meta?.observacionFecha ?? estado[0]?.fecha ?? null
  const observationHora = meta?.observacionHora ?? estado[0]?.hora ?? null
  const observationLabel = formatObservationStamp(observationFecha, observationHora)

  const hottest = useMemo(() => hottestStation(estado), [estado])
  const coldest = useMemo(() => coldestStation(estado), [estado])
  const medianTemp = useMemo(() => nationalMedianTemp(estado), [estado])
  const windiest = useMemo(() => windiestStation(estado), [estado])

  const antarcticRows = useMemo(
    () => estado.filter((row) => isAntarcticStation(row)),
    [estado],
  )
  const missingCoords = useMemo(
    () =>
      estado.filter(
        (row) => finiteNumber(row.lat) == null || finiteNumber(row.lon) == null,
      ),
    [estado],
  )

  const tableRows = useMemo(
    () => filterObservations(estado, tableQuery),
    [estado, tableQuery],
  )

  const stationOptions = useMemo(
    () => forecastStationOptions(pronostico, estado, estaciones),
    [estaciones, estado, pronostico],
  )
  const selectedSlug =
    stationOverride && stationOptions.some((option) => option.slug === stationOverride)
      ? stationOverride
      : defaultForecastSlug(stationOptions)
  const selectedForecast = pronostico.find((row) => row.slug === selectedSlug)
  const forecastPoints = useMemo(
    () => selectedForecast?.pronostico ?? [],
    [selectedForecast],
  )
  const dailyForecast = useMemo(
    () => forecastDailySummaries(forecastPoints),
    [forecastPoints],
  )
  const selectedName = stationDisplayName(selectedSlug, {
    estado,
    estaciones,
    pronostico,
    temperaturas,
  })

  const selectedYear = temperaturas.find((row) => row.slug === selectedSlug)
  const yearSerie = useMemo(() => selectedYear?.serie ?? [], [selectedYear])
  const records = useMemo(() => yearRecords(yearSerie), [yearSerie])
  const maxRank = useMemo(() => weekMaxRanking(temperaturas), [temperaturas])
  const minRank = useMemo(() => weekMinRanking(temperaturas), [temperaturas])

  const yearSeries = useMemo(() => {
    const maxima = yearSerie.flatMap((day) => {
      const value = finiteNumber(day.temperaturaMaxima)
      return value == null ? [] : [{ date: day.fecha, value }]
    })
    const minima = yearSerie.flatMap((day) => {
      const value = finiteNumber(day.temperaturaMinima)
      return value == null ? [] : [{ date: day.fecha, value }]
    })
    const bandBase = yearSerie.flatMap((day) => {
      const min = finiteNumber(day.temperaturaMinima)
      const max = finiteNumber(day.temperaturaMaxima)
      if (min == null || max == null) return []
      return [{ date: day.fecha, value: min }]
    })
    const bandSpan = yearSerie.flatMap((day) => {
      const min = finiteNumber(day.temperaturaMinima)
      const max = finiteNumber(day.temperaturaMaxima)
      if (min == null || max == null) return []
      return [{ date: day.fecha, value: max - min }]
    })
    return [
      {
        id: 'banda-base',
        name: 'Mínima (base)',
        type: 'area' as const,
        data: bandBase,
        stack: 'rango',
        areaOpacity: 0,
        hideInLegend: true,
        lineOpacity: 0,
      },
      {
        id: 'banda',
        name: 'Rango diario',
        type: 'area' as const,
        data: bandSpan,
        stack: 'rango',
        areaOpacity: 0.22,
        lineOpacity: 0,
        color: undefined,
      },
      {
        id: 'maxima',
        name: 'Máxima',
        type: 'line' as const,
        data: maxima,
        lineWidth: 1.4,
      },
      {
        id: 'minima',
        name: 'Mínima',
        type: 'line' as const,
        data: minima,
        lineWidth: 1.4,
      },
    ]
  }, [yearSerie])

  const observationColumns = useMemo<ColumnDef<ClimaEstadoRow>[]>(
    () => [
      {
        accessorKey: 'estacion',
        header: 'Estación',
        cell: ({ row }) => (
          <button
            type="button"
            className="hover:text-foreground text-left underline-offset-2 hover:underline"
            onClick={() => {
              setStationOverride(row.original.slug)
              setDetailOpen(true)
            }}
          >
            {row.original.estacion}
          </button>
        ),
      },
      {
        accessorKey: 'provincia',
        header: 'Provincia',
        cell: ({ getValue }) => displayOrDash(getValue<string | null>()),
      },
      {
        accessorKey: 'estadoCielo',
        header: 'Cielo',
        cell: ({ getValue }) => displayOrDash(getValue<string | null>()),
      },
      {
        accessorKey: 'temperatura',
        header: 'Temp.',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatTempShort(getValue<number | null>()),
      },
      {
        accessorKey: 'sensacionTermica',
        header: 'ST',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatTempShort(getValue<number | null>()),
      },
      {
        accessorKey: 'humedad',
        header: 'Humedad',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatHumidity(getValue<number | null>()),
      },
      {
        id: 'viento',
        accessorFn: (row) => finiteNumber(row.vientoVelocidad) ?? -1,
        header: 'Viento',
        cell: ({ row }) =>
          formatWind(row.original.vientoDireccion, row.original.vientoVelocidad),
      },
      {
        accessorKey: 'presion',
        header: 'Presión',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatPressure(getValue<number | null>()),
      },
    ],
    [],
  )

  const sortedObservationRows = useMemo(
    () => sortObservations(tableRows, observationSorting[0]),
    [observationSorting, tableRows],
  )

  const rankColumns = useMemo<ColumnDef<ClimaWeekRankRow>[]>(
    () => [
      {
        accessorKey: 'estacion',
        header: 'Estación',
        cell: ({ row }) =>
          stationDisplayName(row.original.slug, {
            estado,
            estaciones,
            pronostico,
            temperaturas,
          }),
      },
      {
        accessorKey: 'provincia',
        header: 'Provincia',
        cell: ({ getValue }) => displayOrDash(getValue<string | null>()),
      },
      {
        accessorKey: 'value',
        header: '°C',
        meta: { align: 'right', numeric: true },
        cell: ({ getValue }) => formatTempShort(getValue<number>()),
      },
      {
        accessorKey: 'fecha',
        header: 'Día',
        cell: ({ getValue }) => formatDate(getValue<string>()),
      },
    ],
    [estaciones, estado, pronostico, temperaturas],
  )

  const estadoLoading = estadoQuery.isLoading
  const estadoError = estadoQuery.isError
  const forecastLoading = pronosticoQuery.isLoading
  const forecastError = pronosticoQuery.isError
  const tempsLoading = !tempsEnabled || temperaturasQuery.isLoading
  const tempsError = temperaturasQuery.isError

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Clima</h1>
          <p className="text-muted-foreground text-xs">
            Estado del tiempo, pronóstico a 5 días y temperaturas diarias de las
            estaciones del Servicio Meteorológico Nacional. Observación {observationLabel}
            .
          </p>
        </div>
      </div>

      <DashboardSection
        title="Ahora"
        description="Última observación publicada. El mapa deja fuera las bases antárticas y las estaciones sin coordenadas."
        icon={CloudSun}
        tone="territory"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            <MapKpi
              label="Observación"
              loading={metaQuery.isLoading && estadoLoading}
              displayValue={observationLabel}
              footer={meta?.frecuencia ?? 'Cada 3 horas'}
              sources={SOURCE_ESTADO}
              panelKey="clima-kpi-observacion"
            />
            <MapKpi
              label="Más cálida"
              loading={estadoLoading}
              displayValue={estadoError ? 'Error al cargar' : formatTemp(hottest?.value)}
              footer={hottest ? hottest.estacion : 'Sin dato'}
              sources={SOURCE_ESTADO}
              panelKey="clima-kpi-max"
            />
            <MapKpi
              label="Más fría"
              loading={estadoLoading}
              displayValue={estadoError ? 'Error al cargar' : formatTemp(coldest?.value)}
              footer={coldest ? coldest.estacion : 'Sin dato'}
              sources={SOURCE_ESTADO}
              panelKey="clima-kpi-min"
            />
            <MapKpi
              label="Mediana nacional"
              loading={estadoLoading}
              displayValue={estadoError ? 'Error al cargar' : formatTemp(medianTemp)}
              footer={`${estado.filter((row) => !isAntarcticStation(row)).length || '—'} estaciones`}
              sources={SOURCE_ESTADO}
              panelKey="clima-kpi-mediana"
            />
            <MapKpi
              label="Viento máximo"
              loading={estadoLoading}
              displayValue={
                estadoError ? 'Error al cargar' : formatWindSpeed(windiest?.value)
              }
              footer={windiest ? windiest.estacion : 'Sin dato'}
              sources={SOURCE_ESTADO}
              panelKey="clima-kpi-viento"
            />
          </div>

          <DashboardPanel
            title="Condiciones actuales"
            description={`${CLIMA_MAP_METRIC_LABEL[metric]} en cada estación · ${observationLabel}`}
            panelKey="clima-mapa"
            loading={estadoLoading}
            error={estadoError ? 'No se pudo cargar el estado del tiempo' : null}
            empty={!estadoLoading && !estadoError && estado.length === 0}
            sources={SOURCE_ESTADO}
            updatedAt={observationFecha ?? undefined}
          >
            <div className="mb-2">
              <MapSegmentedToggle
                label="Colorear por"
                value={metric}
                options={CLIMA_MAP_METRICS.map((id) => ({
                  id,
                  label: CLIMA_MAP_METRIC_LABEL[id],
                }))}
                onChange={setMetric}
              />
            </div>
            <ClimaMapa
              rows={estado}
              metric={metric}
              selectedSlug={selectedSlug}
              onSelect={(slug) => {
                setStationOverride(slug)
                setDetailOpen(true)
              }}
              height={520}
            />
            <MapLegendNote>
              {CLIMA_FOOTNOTE} Las bases de la Antártida no entran en el recorte del mapa.
              {antarcticRows.length > 0
                ? ` ${antarcticRows
                    .map((row) => `${row.estacion} ${formatTemp(row.temperatura)}`)
                    .join(' · ')}.`
                : ''}
              {missingCoords.length > 0
                ? ` Sin coordenadas: ${missingCoords.map((row) => row.estacion).join(', ')}.`
                : ''}
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Observaciones"
        description="Tabla de la última medición. Se puede buscar y ordenar."
        icon={CloudSun}
        tone="territory"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <DashboardPanel
            title="Estado del tiempo por estación"
            description="Cielo, temperatura, sensación térmica, humedad, viento y presión."
            panelKey="clima-tabla-observaciones"
            loading={estadoLoading}
            error={estadoError ? 'No se pudieron cargar las observaciones' : null}
            empty={!estadoLoading && !estadoError && estado.length === 0}
            sources={SOURCE_ESTADO}
            updatedAt={observationFecha ?? undefined}
          >
            <div className="mb-2">
              <Input
                value={tableQuery}
                onChange={(event) => setTableQuery(event.target.value)}
                placeholder="Buscar estación, provincia o cielo"
                aria-label="Buscar observaciones"
                className="h-7 max-w-sm rounded-sm font-mono text-[11px]"
              />
              <ClimaObservacionesSortControls
                sorting={observationSorting}
                onSortingChange={setObservationSorting}
              />
            </div>
            <div className="max-h-[28rem] overflow-auto">
              <ClimaObservacionesMobileList
                rows={sortedObservationRows}
                selectedSlug={selectedSlug}
                onSelect={(slug) => {
                  setStationOverride(slug)
                  setDetailOpen(true)
                }}
              />
              <div className="hidden sm:block">
                <DashboardTable
                  data={tableRows}
                  columns={observationColumns}
                  sorting={observationSorting}
                  onSortingChange={setObservationSorting}
                  onRowClick={(row) => {
                    setStationOverride(row.slug)
                    setDetailOpen(true)
                  }}
                  isRowSelected={(row) => row.slug === selectedSlug}
                  className="[&_table]:min-w-[46rem]"
                />
              </div>
            </div>
            <MapLegendNote>{CLIMA_FOOTNOTE}</MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Pronóstico"
        description="Cinco días en pasos de 3 horas para la estación elegida."
        icon={CloudSun}
        tone="territory"
      >
        <div className="flex min-w-0 flex-col gap-3">
          <ClimaStationSelect
            value={selectedSlug}
            options={stationOptions}
            onChange={setStationOverride}
            disabled={forecastLoading || stationOptions.length === 0}
          />
          <DashboardPanel
            title="Pronóstico a 5 días"
            description={`${selectedName}. Temperatura y precipitación cada 3 horas.`}
            panelKey="clima-pronostico"
            loading={forecastLoading}
            error={forecastError ? 'No se pudo cargar el pronóstico' : null}
            empty={!forecastLoading && !forecastError && forecastPoints.length === 0}
            sources={SOURCE_PRONOSTICO}
          >
            <ClimaPronosticoChart points={forecastPoints} height={280} />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {dailyForecast.map((day) => (
                <div
                  key={day.fecha}
                  className="border-border bg-panel flex flex-col gap-1 rounded-sm border p-2.5"
                >
                  <div className="text-muted-foreground font-mono text-[10px] tracking-wider uppercase">
                    {formatDayLabel(day.fecha)}
                  </div>
                  <div className="font-mono text-xs tabular-nums">
                    {formatTemp(day.minima)} / {formatTemp(day.maxima)}
                  </div>
                  <div className="text-muted-foreground font-mono text-[10px]">
                    Lluvia {formatPrecip(day.precipitacion)}
                  </div>
                </div>
              ))}
            </div>
            <MapLegendNote>{CLIMA_FOOTNOTE}</MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <div ref={tempsAnchorRef}>
        <DashboardSection
          title="Último año"
          description="Máximas y mínimas diarias de la misma estación, y ranking de los últimos 7 días."
          icon={Thermometer}
          tone="territory"
        >
          <div className="flex min-w-0 flex-col gap-3">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              <MapKpi
                label="Día más cálido"
                loading={tempsLoading}
                displayValue={
                  tempsError ? 'Error al cargar' : formatTemp(records.hottest?.value)
                }
                footer={
                  records.hottest ? formatDate(records.hottest.fecha) : selectedName
                }
                sources={SOURCE_TEMPS}
                panelKey="clima-kpi-record-max"
              />
              <MapKpi
                label="Día más frío"
                loading={tempsLoading}
                displayValue={
                  tempsError ? 'Error al cargar' : formatTemp(records.coldest?.value)
                }
                footer={
                  records.coldest ? formatDate(records.coldest.fecha) : selectedName
                }
                sources={SOURCE_TEMPS}
                panelKey="clima-kpi-record-min"
              />
              <MapKpi
                label="Promedio de máximas"
                loading={tempsLoading}
                displayValue={
                  tempsError ? 'Error al cargar' : formatTemp(records.promedioMaxima)
                }
                footer={`${records.dias || '—'} días`}
                sources={SOURCE_TEMPS}
                panelKey="clima-kpi-prom-max"
              />
              <MapKpi
                label="Promedio de mínimas"
                loading={tempsLoading}
                displayValue={
                  tempsError ? 'Error al cargar' : formatTemp(records.promedioMinima)
                }
                footer={selectedName}
                sources={SOURCE_TEMPS}
                panelKey="clima-kpi-prom-min"
              />
            </div>

            <DashboardPanel
              title="Temperaturas diarias"
              description={`${selectedName}. Banda entre la mínima y la máxima de cada día.`}
              panelKey="clima-serie-temperaturas"
              loading={tempsLoading}
              error={tempsError ? 'No se pudieron cargar las temperaturas' : null}
              empty={!tempsLoading && !tempsError && yearSerie.length === 0}
              sources={SOURCE_TEMPS}
              updatedAt={meta?.temperaturasHasta}
            >
              <TimeSeriesChart
                series={yearSeries}
                height={280}
                showLegend
                formatValue={(value) => formatTemp(value)}
                xAxisMonthLabels
                unionDates
              />
              <MapLegendNote>{CLIMA_FOOTNOTE}</MapLegendNote>
            </DashboardPanel>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <DashboardPanel
                title="Máximas de los últimos 7 días"
                description="Estaciones con la máxima más alta."
                panelKey="clima-ranking-max-7d"
                loading={tempsLoading}
                error={tempsError ? 'No se pudieron cargar las temperaturas' : null}
                empty={!tempsLoading && !tempsError && maxRank.length === 0}
                sources={SOURCE_TEMPS}
              >
                <DashboardTable data={maxRank} columns={rankColumns} />
                <MapLegendNote>{CLIMA_FOOTNOTE}</MapLegendNote>
              </DashboardPanel>
              <DashboardPanel
                title="Mínimas de los últimos 7 días"
                description="Estaciones con la mínima más baja."
                panelKey="clima-ranking-min-7d"
                loading={tempsLoading}
                error={tempsError ? 'No se pudieron cargar las temperaturas' : null}
                empty={!tempsLoading && !tempsError && minRank.length === 0}
                sources={SOURCE_TEMPS}
              >
                <DashboardTable data={minRank} columns={rankColumns} />
                <MapLegendNote>{CLIMA_FOOTNOTE}</MapLegendNote>
              </DashboardPanel>
            </div>
          </div>
        </DashboardSection>
      </div>

      <SourceMetaBlock
        meta={{
          agency: 'ArgentinaDatos',
          url: CLIMA_SOURCES.meta.url,
          frequency: meta?.frecuencia ?? 'Cada 3 horas',
          unit: '°C, %, hPa, km/h y mm',
          lastDataDate: observationFecha,
        }}
      />
      <ClimaDetalleSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        row={estado.find((item) => item.slug === selectedSlug) ?? null}
        metric={metric}
        rank={rankAmong(
          estado
            .flatMap((item) => {
              const value = mapMetricValue(item, metric)
              return value == null ? [] : [{ id: item.slug, value }]
            })
            .sort((a, b) => b.value - a.value),
          selectedSlug,
        )}
        forecast={selectedForecast?.pronostico ?? []}
        yearSerie={yearSerie}
      />
    </div>
  )
}
