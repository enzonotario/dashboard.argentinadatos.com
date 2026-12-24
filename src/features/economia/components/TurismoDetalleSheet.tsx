import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  TURISMO_MAP_METRIC_LABEL,
  fechaToChartDate,
  finiteNumber,
  formatCount,
  formatMesLabel,
  formatOccupancy,
  provinciaDisplayName,
  rankingDestinos,
  uniqueMeses,
  type TurismoMapMetric,
  type TurismoProvinciaAgg,
} from '@/features/economia/lib/turismo'
import type { TurismoHoteleriaDestino } from '@/types/turismo'

interface TurismoDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provinciaId: string | null
  aggregate: TurismoProvinciaAgg | null
  mes: string | null
  mesProvisional: boolean
  metric: TurismoMapMetric
  rank: { rank: number; total: number } | null
  destinos: readonly TurismoHoteleriaDestino[]
}

export function TurismoDetalleSheet({
  open,
  onOpenChange,
  provinciaId,
  aggregate,
  mes,
  mesProvisional,
  metric,
  rank,
  destinos,
}: TurismoDetalleSheetProps) {
  const title = provinciaId ? provinciaDisplayName(provinciaId) : 'Provincia'
  const ranking = rankingDestinos({
    rows: destinos,
    fecha: mes,
    metric,
    provinciaId,
  })
  const series =
    provinciaId == null
      ? []
      : uniqueMeses(destinos).flatMap((fecha) => {
          let viajeros = 0
          let found = false
          for (const row of destinos) {
            if (row.fecha !== fecha || row.provinciaId !== provinciaId) continue
            const value = finiteNumber(row.viajeros)
            if (value == null) continue
            viajeros += value
            found = true
          }
          if (!found) return []
          return [{ date: fechaToChartDate(fecha), value: viajeros }]
        })

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      dataSlot="turismo-detalle-sheet"
      description={formatMesLabel(mes, mesProvisional)}
    >
      {aggregate == null ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay destinos EOH relevados en esta provincia para el mes seleccionado.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label={TURISMO_MAP_METRIC_LABEL[metric]}
              value={
                metric === 'ocupacion'
                  ? formatOccupancy(aggregate.ocupacion)
                  : formatCount(aggregate.viajeros)
              }
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi label="Destinos" value={formatCount(aggregate.destinos)} />
          </MapDetailKpiGrid>
          <MapDetailKpiGrid>
            <MapDetailKpi label="Viajeros" value={formatCount(aggregate.viajeros)} />
            <MapDetailKpi
              label="Ocupación"
              value={formatOccupancy(aggregate.ocupacion)}
            />
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Destinos</h3>
            {ranking.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay destinos con dato para este mes.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {ranking.map((row) => (
                  <li
                    key={row.id}
                    className="flex min-w-0 items-baseline justify-between gap-2 font-mono text-[10px]"
                  >
                    <span className="text-muted-foreground min-w-0 truncate">
                      {row.nombre}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {metric === 'ocupacion'
                        ? formatOccupancy(row.value)
                        : formatCount(row.value)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Viajeros</h3>
            {series.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie de viajeros para esta provincia.
              </p>
            ) : (
              <TimeSeriesChart
                series={[
                  {
                    id: 'turismo-provincia',
                    name: title,
                    type: 'line',
                    data: series,
                  },
                ]}
                height={220}
                xAxisMonthLabels
                formatValue={formatCount}
              />
            )}
          </section>
        </>
      )}
      <MapLegendNote>
        Fuente: ArgentinaDatos, con datos de INDEC (EOH). Los destinos relevados no suman
        el total nacional.
      </MapLegendNote>
    </MapUnitDetailSheet>
  )
}
