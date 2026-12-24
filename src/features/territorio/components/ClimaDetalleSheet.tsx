import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import { ClimaPronosticoChart } from '@/features/territorio/components/ClimaPronosticoChart'
import {
  CLIMA_FOOTNOTE,
  CLIMA_MAP_METRIC_LABEL,
  displayOrDash,
  finiteNumber,
  formatHumidity,
  formatMapMetric,
  formatObservationStamp,
  formatPressure,
  formatTemp,
  formatWind,
  mapMetricValue,
  type ClimaMapMetric,
} from '@/features/territorio/lib/clima'
import type {
  ClimaEstadoRow,
  ClimaPronosticoPunto,
  ClimaTemperaturaDia,
} from '@/types/clima'

interface ClimaDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  row: ClimaEstadoRow | null
  metric: ClimaMapMetric
  rank: { rank: number; total: number } | null
  forecast: readonly ClimaPronosticoPunto[]
  yearSerie: readonly ClimaTemperaturaDia[]
}

export function ClimaDetalleSheet({
  open,
  onOpenChange,
  row,
  metric,
  rank,
  forecast,
  yearSerie,
}: ClimaDetalleSheetProps) {
  const title = row?.estacion || 'Estación'
  const metricRaw = row ? mapMetricValue(row, metric) : null
  const yearSeries = [
    {
      id: 'maxima',
      name: 'Máxima',
      type: 'line' as const,
      data: yearSerie.flatMap((day) => {
        const value = finiteNumber(day.temperaturaMaxima)
        return value == null ? [] : [{ date: day.fecha, value }]
      }),
    },
    {
      id: 'minima',
      name: 'Mínima',
      type: 'line' as const,
      data: yearSerie.flatMap((day) => {
        const value = finiteNumber(day.temperaturaMinima)
        return value == null ? [] : [{ date: day.fecha, value }]
      }),
    },
  ]

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      dataSlot="clima-detalle-sheet"
      description={
        row
          ? `${row.provincia ?? 'Sin provincia'} · ${formatObservationStamp(row.fecha, row.hora)}`
          : undefined
      }
    >
      {row == null ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay observación para esta estación.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label={CLIMA_MAP_METRIC_LABEL[metric]}
              value={metricRaw == null ? '—' : formatMapMetric(metric, metricRaw)}
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi label="Cielo" value={displayOrDash(row.estadoCielo)} />
          </MapDetailKpiGrid>
          <MapDetailKpiGrid>
            <MapDetailKpi label="Temperatura" value={formatTemp(row.temperatura)} />
            <MapDetailKpi label="Sensación" value={formatTemp(row.sensacionTermica)} />
            <MapDetailKpi label="Humedad" value={formatHumidity(row.humedad)} />
            <MapDetailKpi
              label="Viento"
              value={formatWind(row.vientoDireccion, row.vientoVelocidad)}
            />
            <MapDetailKpi label="Presión" value={formatPressure(row.presion)} />
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Pronóstico a 5 días</h3>
            {forecast.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay pronóstico para esta estación.
              </p>
            ) : (
              <ClimaPronosticoChart points={forecast} height={200} />
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">
              Temperaturas del último año
            </h3>
            {yearSeries.every((series) => series.data.length === 0) ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie diaria para esta estación.
              </p>
            ) : (
              <TimeSeriesChart
                series={yearSeries}
                height={200}
                showLegend
                formatValue={(value) => formatTemp(value)}
                xAxisMonthLabels
                unionDates
              />
            )}
          </section>
        </>
      )}
      <MapLegendNote>{CLIMA_FOOTNOTE}</MapLegendNote>
    </MapUnitDetailSheet>
  )
}
