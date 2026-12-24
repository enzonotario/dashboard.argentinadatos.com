import { useMemo, useState } from 'react'
import { AirplaneTakeoff, Bed } from '@phosphor-icons/react'
import { ChoroplethMap } from '@/components/charts/ChoroplethMap'
import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import { DashboardSection } from '@/components/layout/DashboardSection'
import {
  MapControlField,
  MapControls,
  MapKpi,
  MapLegendNote,
  MapSegmentedToggle,
  MapSelect,
  rankAmong,
  useMapSelection,
} from '@/components/map-explorer'
import { TurismoDetalleSheet } from '@/features/economia/components/TurismoDetalleSheet'
import { DashboardPanel } from '@/components/panels/DashboardPanel'
import { SourceMetaBlock } from '@/features/economia/components/SourceMetaBlock'
import {
  TURISMO_FOOTNOTE,
  TURISMO_MAP_METRIC_LABEL,
  TURISMO_MAP_METRICS,
  TURISMO_SOURCE_LABEL,
  aggregateDestinosByProvincia,
  finiteNumber,
  formatCount,
  formatMes,
  formatMesLabel,
  formatOccupancy,
  formatYoyFooter,
  hotelSeries,
  intlLatestNational,
  intlPasoBreakdown,
  intlSaldoForMes,
  intlSaldoSeries,
  intlSeries,
  latestMes,
  mapValuesByProvincia,
  monthIsProvisional,
  pctChange,
  previousYearMes,
  provinciaDisplayName,
  rankingDestinos,
  regionOptions,
  regionRow,
  resolveMes,
  uniqueMeses,
  type TurismoMapMetric,
} from '@/features/economia/lib/turismo'
import {
  useTurismoHoteleriaDestinos,
  useTurismoHoteleriaRegiones,
  useTurismoInternacional,
  useTurismoMeta,
} from '@/hooks/economia/use-turismo'
import { TURISMO_SOURCES } from '@/services/turismo'

const SOURCE_HOTEL_REGIONES = [TURISMO_SOURCES.hoteleriaRegiones]
const SOURCE_HOTEL_DESTINOS = [TURISMO_SOURCES.hoteleriaDestinos]
const SOURCE_INTL = [TURISMO_SOURCES.internacional]
const DESTINO_LABEL_WIDTH =
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 168 : 128

export function TurismoPage() {
  const metaQuery = useTurismoMeta()
  const regionesQuery = useTurismoHoteleriaRegiones()
  const destinosQuery = useTurismoHoteleriaDestinos()
  const intlQuery = useTurismoInternacional()

  const [mes, setMes] = useState<string | null>(null)
  const [metric, setMetric] = useState<TurismoMapMetric>('viajeros')
  const [regionId, setRegionId] = useState('total')
  const { selectedId: selectedProvincia, detailOpen, select, onOpenChange, clear } =
    useMapSelection()

  const meta = metaQuery.data
  const regiones = useMemo(() => regionesQuery.data ?? [], [regionesQuery.data])
  const destinos = useMemo(() => destinosQuery.data ?? [], [destinosQuery.data])
  const internacional = useMemo(() => intlQuery.data ?? [], [intlQuery.data])

  const hotelMeses = useMemo(() => uniqueMeses(destinos), [destinos])
  const latestHotelMes = useMemo(
    () =>
      latestMes(regiones, meta?.ultimoMes.hoteleriaRegiones ?? null) ??
      latestMes(destinos, meta?.ultimoMes.hoteleriaDestinos ?? null),
    [destinos, meta, regiones],
  )
  const selectedMes = resolveMes(mes, hotelMeses, latestHotelMes)
  const selectedMesProvisional = monthIsProvisional(destinos, selectedMes)
  const selectedMesLabel = formatMesLabel(selectedMes, selectedMesProvisional)
  const latestHotelProvisional = monthIsProvisional(regiones, latestHotelMes)
  const latestHotelLabel = formatMesLabel(latestHotelMes, latestHotelProvisional)

  const latestNational = regionRow(regiones, latestHotelMes, 'total')
  const previousHotelMes = latestHotelMes ? previousYearMes(latestHotelMes) : null
  const previousNational = regionRow(regiones, previousHotelMes, 'total')
  const viajerosYoy =
    finiteNumber(latestNational?.viajeros) != null &&
    finiteNumber(previousNational?.viajeros) != null
      ? pctChange(latestNational!.viajeros!, previousNational!.viajeros!)
      : null

  const intlMeses = useMemo(
    () =>
      uniqueMeses(
        internacional.filter((row) => row.pasoId === 'total-vias' && !row.origenId),
      ),
    [internacional],
  )
  const latestIntlMes = useMemo(
    () =>
      latestMes(
        intlMeses.map((fecha) => ({ fecha })),
        meta?.ultimoMes.internacional ?? null,
      ),
    [intlMeses, meta],
  )
  const latestIntlLabel = formatMes(latestIntlMes)
  const latestReceptivo = intlLatestNational(internacional, latestIntlMes, 'receptivo')
  const latestEmisivo = intlLatestNational(internacional, latestIntlMes, 'emisivo')
  const latestSaldo = intlSaldoForMes(internacional, latestIntlMes)

  const aggregates = useMemo(
    () => aggregateDestinosByProvincia(destinos, selectedMes),
    [destinos, selectedMes],
  )
  const mapValues = useMemo(
    () => mapValuesByProvincia(aggregates, metric),
    [aggregates, metric],
  )
  const ranking = useMemo(
    () =>
      rankingDestinos({
        rows: destinos,
        fecha: selectedMes,
        metric,
        provinciaId: selectedProvincia,
        limit: selectedProvincia ? undefined : 12,
      }),
    [destinos, metric, selectedMes, selectedProvincia],
  )

  const hotelLoading = regionesQuery.isLoading
  const hotelError = regionesQuery.isError
  const destinosLoading = destinosQuery.isLoading
  const destinosError = destinosQuery.isError
  const intlLoading = intlQuery.isLoading
  const intlError = intlQuery.isError

  const regionesSelect = regionOptions(meta)
  const selectedRegionNombre =
    regionesSelect.find((item) => item.id === regionId)?.nombre ?? 'Total país'

  const residentesSeries = useMemo(
    () => [
      {
        id: 'residentes',
        name: 'Residentes',
        type: 'line' as const,
        data: hotelSeries({
          rows: regiones,
          regionId,
          field: 'viajerosResidentes',
        }),
      },
      {
        id: 'no-residentes',
        name: 'No residentes',
        type: 'line' as const,
        data: hotelSeries({
          rows: regiones,
          regionId,
          field: 'viajerosNoResidentes',
        }),
      },
    ],
    [regionId, regiones],
  )

  const intlSeriesChart = useMemo(
    () => [
      {
        id: 'receptivo',
        name: 'Receptivo',
        type: 'line' as const,
        data: intlSeries({ rows: internacional, tipo: 'receptivo' }),
      },
      {
        id: 'emisivo',
        name: 'Emisivo',
        type: 'line' as const,
        data: intlSeries({ rows: internacional, tipo: 'emisivo' }),
      },
      {
        id: 'saldo',
        name: 'Saldo',
        type: 'bar' as const,
        diverging: true,
        data: intlSaldoSeries(internacional),
      },
    ],
    [internacional],
  )

  const pasoRows = useMemo(
    () => intlPasoBreakdown(internacional, latestIntlMes, meta?.pasos),
    [internacional, latestIntlMes, meta],
  )

  const lastHotelFecha = latestHotelMes ? `${latestHotelMes}-01` : null
  const rankingTitle = selectedProvincia
    ? `Destinos de ${provinciaDisplayName(selectedProvincia)}`
    : 'Principales destinos'
  const metricFormatter =
    metric === 'ocupacion' ? formatOccupancy : formatCount

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-col-reverse gap-3">
        <div>
          <h1 className="text-sm font-semibold tracking-tight">Turismo</h1>
          <p className="text-muted-foreground text-xs">
            Ocupación hotelera y turismo internacional. La Encuesta de Ocupación
            Hotelera llega a {formatMes(latestHotelMes)}
            {latestHotelProvisional ? ', con dato provisorio' : ''}. Los destinos
            relevados no suman el total nacional. El turismo internacional cubre
            hasta {formatMes(latestIntlMes)}.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <MapKpi
          label={`Viajeros hoteleros, ${latestHotelLabel}`}
          loading={hotelLoading}
          displayValue={
            hotelError ? 'Error al cargar' : formatCount(latestNational?.viajeros)
          }
          footer={
            formatYoyFooter(viajerosYoy, formatMes(previousHotelMes)) ??
            'Total país'
          }
          sources={SOURCE_HOTEL_REGIONES}
          panelKey="turismo-kpi-viajeros"
        />
        <MapKpi
          label={`Ocupación de habitaciones, ${latestHotelLabel}`}
          loading={hotelLoading}
          displayValue={
            hotelError
              ? 'Error al cargar'
              : formatOccupancy(latestNational?.ocupacionHabitaciones)
          }
          footer="Total país"
          sources={SOURCE_HOTEL_REGIONES}
          panelKey="turismo-kpi-ocupacion"
        />
        <MapKpi
          label={`Turistas receptivos, ${latestIntlLabel}`}
          loading={intlLoading}
          displayValue={
            intlError
              ? 'Error al cargar'
              : formatCount(latestReceptivo?.turistas)
          }
          footer="Total de vías"
          sources={SOURCE_INTL}
          panelKey="turismo-kpi-receptivo"
        />
        <MapKpi
          label={`Turistas emisivos, ${latestIntlLabel}`}
          loading={intlLoading}
          displayValue={
            intlError ? 'Error al cargar' : formatCount(latestEmisivo?.turistas)
          }
          footer={
            latestSaldo != null
              ? `Saldo ${formatCount(latestSaldo)}`
              : 'Total de vías'
          }
          sources={SOURCE_INTL}
          panelKey="turismo-kpi-emisivo"
        />
      </div>

      <DashboardSection
        title="Hotelería"
        description="Viajeros, ocupación y destinos de la Encuesta de Ocupación Hotelera."
        icon={Bed}
        tone="activity"
      >
        <div className="space-y-3">
          <DashboardPanel
            title="Mapa por provincia"
            description={`${TURISMO_MAP_METRIC_LABEL[metric]} en destinos relevados, ${selectedMesLabel}`}
            panelKey="turismo-mapa-provincias"
            loading={destinosLoading}
            error={
              destinosError
                ? 'No se pudieron cargar los destinos hoteleros'
                : null
            }
            sources={SOURCE_HOTEL_DESTINOS}
            updatedAt={selectedMes ? `${selectedMes}-01` : undefined}
            updatedAtDates={hotelMeses.map((mes) => `${mes}-01`)}
            contentClassName="min-w-0"
          >
            <div className="grid min-w-0 gap-3 lg:grid-cols-[13rem_minmax(0,1fr)]">
              <MapControls className="min-w-0 max-w-full">
                <MapSegmentedToggle
                  label="Indicador"
                  value={metric}
                  options={TURISMO_MAP_METRICS.map((id) => ({
                    id,
                    label:
                      id === 'ocupacion' ? 'Ocupación' : TURISMO_MAP_METRIC_LABEL[id],
                  }))}
                  onChange={setMetric}
                />
                <MapControlField
                  label="Mes"
                  hint={selectedMesProvisional ? 'Dato provisorio' : undefined}
                >
                  <MapSelect
                    value={selectedMes ?? ''}
                    onChange={(event) => setMes(event.target.value)}
                    aria-label="Mes"
                    disabled={hotelMeses.length === 0}
                  >
                    {[...hotelMeses].reverse().map((fecha) => (
                      <option key={fecha} value={fecha}>
                        {formatMes(fecha)}
                      </option>
                    ))}
                  </MapSelect>
                </MapControlField>
              </MapControls>
              <div className="min-w-0 w-full max-w-full overflow-hidden lg:h-[min(62svh,560px)] lg:min-h-[360px]">
                <ChoroplethMap
                  level="provincias"
                  values={mapValues}
                  valueFormatter={metricFormatter}
                  selectedId={selectedProvincia}
                  onSelect={select}
                  palette="blues"
                  scale="quantile"
                  legend="piecewise"
                  height="fill"
                  tooltipExtra={({ id }) => {
                    const row = aggregates.find((item) => item.id === id)
                    if (!row) return ['Sin destinos relevados en la EOH']
                    return [
                      `Viajeros: ${formatCount(row.viajeros)}`,
                      `Ocupación ponderada: ${formatOccupancy(row.ocupacion)}`,
                      `Destinos: ${row.destinos}`,
                    ]
                  }}
                />
              </div>
            </div>
            <MapLegendNote>
              El color agrupa provincias por cuantiles. La ocupación provincial es
              el promedio de los destinos ponderado por viajeros. Varias
              jurisdicciones no tienen destino EOH. El clic abre el detalle.
            </MapLegendNote>
          </DashboardPanel>

          <div className="grid min-w-0 gap-3 lg:grid-cols-2 [&>*]:min-w-0">
            <DashboardPanel
              title={rankingTitle}
              className="min-w-0"
              description={`${TURISMO_MAP_METRIC_LABEL[metric]}, ${selectedMesLabel}`}
              panelKey="turismo-ranking-destinos"
              loading={destinosLoading}
              error={
                destinosError
                  ? 'No se pudo cargar el ranking de destinos'
                  : null
              }
              empty={!destinosLoading && !destinosError && ranking.length === 0}
              sources={SOURCE_HOTEL_DESTINOS}
              actions={
                selectedProvincia ? (
                  <button
                    type="button"
                    className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
                    onClick={() => clear()}
                  >
                    Ver todos
                  </button>
                ) : null
              }
            >
              <HorizontalBarChart
                items={ranking.map((row) => ({
                  label: row.nombre,
                  fullLabel: `${row.nombre}, ${provinciaDisplayName(row.provinciaId)}`,
                  value: row.value,
                  highlight: row.provinciaId === selectedProvincia,
                }))}
                unit=""
                valueFormatter={metricFormatter}
                splitNumber={4}
                labelWidth={DESTINO_LABEL_WIDTH}
                className="min-w-0"
              />
            </DashboardPanel>

            <DashboardPanel
              title="Viajeros residentes y no residentes"
              className="min-w-0"
              description={`${selectedRegionNombre}, serie mensual`}
              panelKey="turismo-serie-residentes"
              loading={hotelLoading}
              error={
                hotelError
                  ? 'No se pudo cargar la serie hotelera'
                  : null
              }
              empty={
                !hotelLoading &&
                !hotelError &&
                residentesSeries.every((series) => series.data.length === 0)
              }
              sources={SOURCE_HOTEL_REGIONES}
              actions={
                <label className="text-muted-foreground flex min-w-0 items-center gap-1.5 font-mono text-[10px] uppercase">
                  Región
                  <MapSelect
                    value={regionId}
                    onChange={(event) => setRegionId(event.target.value)}
                    aria-label="Región"
                    className="w-36"
                  >
                    {regionesSelect.map((region) => (
                      <option key={region.id} value={region.id}>
                        {region.nombre}
                      </option>
                    ))}
                  </MapSelect>
                </label>
              }
            >
              <TimeSeriesChart
                series={residentesSeries}
                height={280}
                formatValue={formatCount}
                xAxisYearLabels
              />
              <MapLegendNote>
                En 2020 algunas regiones no publicaron viajeros. Los meses sin
                dato quedan fuera de la serie.
              </MapLegendNote>
            </DashboardPanel>
          </div>
        </div>
      </DashboardSection>

      <DashboardSection
        title="Turismo internacional"
        description="Turistas receptivos y emisivos de la Encuesta de Turismo Internacional."
        icon={AirplaneTakeoff}
        tone="fx"
      >
        <div className="space-y-3">
          <DashboardPanel
            title="Receptivo, emisivo y saldo"
            description="Total de vías, serie mensual"
            panelKey="turismo-serie-internacional"
            loading={intlLoading}
            error={
              intlError
                ? 'No se pudo cargar el turismo internacional'
                : null
            }
            empty={
              !intlLoading &&
              !intlError &&
              intlSeriesChart.every((series) => series.data.length === 0)
            }
            sources={SOURCE_INTL}
            updatedAt={latestIntlMes ? `${latestIntlMes}-01` : undefined}
            updatedAtDates={intlMeses.map((mes) => `${mes}-01`)}
          >
            <TimeSeriesChart
              series={intlSeriesChart}
              height={300}
              formatValue={formatCount}
              xAxisYearLabels
            />
            <MapLegendNote>
              El saldo es receptivo menos emisivo. Un valor negativo indica más
              argentinos viajando al exterior que turistas ingresados.
            </MapLegendNote>
          </DashboardPanel>

          <DashboardPanel
            title="Turistas por vía de acceso"
            description={`Receptivos del último mes, ${latestIntlLabel}`}
            panelKey="turismo-pasos"
            loading={intlLoading}
            error={
              intlError ? 'No se pudo cargar el detalle por vía' : null
            }
            empty={!intlLoading && !intlError && pasoRows.length === 0}
            sources={SOURCE_INTL}
          >
            <HorizontalBarChart
              items={pasoRows.flatMap((row) =>
                row.receptivo == null
                  ? []
                  : [
                      {
                        label: row.nombre,
                        fullLabel: row.nombre,
                        value: row.receptivo,
                      },
                    ],
              )}
              unit=""
              valueFormatter={formatCount}
              splitNumber={4}
              labelWidth={140}
            />
            <MapLegendNote>
              {pasoRows
                .map((row) => {
                  const emisivo =
                    row.emisivo == null ? 'sin dato' : formatCount(row.emisivo)
                  return `${row.nombre}: emisivos ${emisivo}`
                })
                .join('. ')}
              {pasoRows.length ? '.' : ''} Las vías aérea, fluvial y terrestre
              cubren 2022 en adelante.
            </MapLegendNote>
          </DashboardPanel>
        </div>
      </DashboardSection>

      <SourceMetaBlock
        meta={{
          agency: TURISMO_SOURCE_LABEL,
          url: TURISMO_SOURCES.hoteleriaRegiones.url,
          frequency: 'Mensual',
          unit: 'viajeros y turistas',
          lastDataDate: lastHotelFecha,
        }}
      />
      <p className="text-muted-foreground font-mono text-[10px]">
        {TURISMO_FOOTNOTE} El último mes hotelero publicado es{' '}
        {formatMes(latestHotelMes)}
        {latestHotelProvisional ? ', provisorio' : ''}. Los destinos no suman el
        total nacional.
      </p>
      <TurismoDetalleSheet
        open={detailOpen}
        onOpenChange={onOpenChange}
        provinciaId={selectedProvincia}
        aggregate={
          selectedProvincia
            ? (aggregates.find((row) => row.id === selectedProvincia) ?? null)
            : null
        }
        mes={selectedMes}
        mesProvisional={selectedMesProvisional}
        metric={metric}
        rank={rankAmong(
          aggregates
            .flatMap((row) => {
              const value = metric === 'ocupacion' ? row.ocupacion : row.viajeros
              return value == null ? [] : [{ id: row.id, value }]
            })
            .sort((a, b) => b.value - a.value),
          selectedProvincia,
        )}
        destinos={destinos}
      />
    </div>
  )
}
