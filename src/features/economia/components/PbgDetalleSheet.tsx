import { HorizontalBarChart } from '@/components/charts/HorizontalBarChart'
import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  PBG_PROVINCIAS_FOOTNOTE,
  PBG_PROVINCIAS_METRIC_LABEL,
  anioFecha,
  formatIndex,
  formatMetricValue,
  formatSharePct,
  formatSignedPctPoints,
  type PbgProvinciasMetric,
} from '@/features/economia/lib/pbg-provincias'
import type { ActividadProvinciaVab } from '@/types/actividad-provincias'

interface PbgDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provinciaId: string | null
  provinciaName: string
  yearLabel: string
  metric: PbgProvinciasMetric
  metricValue: number | null
  rank: { rank: number; total: number } | null
  row: ActividadProvinciaVab | undefined
  acumulado: number | null
  indexSeries: readonly { anio: number; value: number }[]
  ramas: readonly { id: string; nombre: string; value: number }[]
  ramasLoading: boolean
  growth: readonly { id: string; nombre: string; value: number }[]
}

export function PbgDetalleSheet({
  open,
  onOpenChange,
  provinciaId,
  provinciaName,
  yearLabel,
  metric,
  metricValue,
  rank,
  row,
  acumulado,
  indexSeries,
  ramas,
  ramasLoading,
  growth,
}: PbgDetalleSheetProps) {
  const empty = provinciaId != null && row == null && metricValue == null

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={provinciaName || 'Provincia'}
      dataSlot="pbg-detalle-sheet"
      description={yearLabel}
    >
      {empty ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay valor agregado para esta provincia en el año seleccionado.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label={PBG_PROVINCIAS_METRIC_LABEL[metric]}
              value={formatMetricValue(metric, metricValue)}
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi
              label="Participación"
              value={formatSharePct(row?.participacion)}
            />
          </MapDetailKpiGrid>
          <MapDetailKpiGrid>
            <MapDetailKpi
              label="Crecimiento real"
              value={formatSignedPctPoints(row?.variacion)}
            />
            <MapDetailKpi
              label="Acumulado 2004"
              value={formatSignedPctPoints(acumulado)}
            />
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Índice 2004 = 100</h3>
            {indexSeries.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie de índice para esta provincia.
              </p>
            ) : (
              <TimeSeriesChart
                series={[
                  {
                    id: 'pbg-provincia',
                    name: provinciaName,
                    type: 'line',
                    data: indexSeries.map((point) => ({
                      date: anioFecha(point.anio),
                      value: point.value,
                    })),
                  },
                ]}
                height={200}
                xAxisYearLabels
                formatValue={formatIndex}
              />
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Principales ramas</h3>
            {ramasLoading ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                Cargando ramas…
              </p>
            ) : ramas.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay ramas para esta provincia.
              </p>
            ) : (
              <HorizontalBarChart
                items={ramas.map((item) => ({
                  label: item.nombre,
                  fullLabel: item.nombre,
                  value: item.value,
                }))}
                unit=""
                valueFormatter={formatSharePct}
                splitNumber={4}
                labelWidth={120}
              />
            )}
          </section>
          {growth.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold tracking-tight">
                Crecimiento por sector
              </h3>
              <ul className="space-y-0.5">
                {growth.slice(0, 8).map((item) => (
                  <li
                    key={item.id}
                    className="flex min-w-0 items-baseline justify-between gap-2 font-mono text-[10px]"
                  >
                    <span className="text-muted-foreground min-w-0 truncate">
                      {item.nombre}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatSignedPctPoints(item.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
      <MapLegendNote>{PBG_PROVINCIAS_FOOTNOTE}</MapLegendNote>
    </MapUnitDetailSheet>
  )
}
