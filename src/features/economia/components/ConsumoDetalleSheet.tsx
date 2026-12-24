import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  CONSUMO_MAP_METRIC_LABEL,
  aggregateProvincias,
  formatConsumoPeriodo,
  formatConsumoPesos,
  formatSignedPct,
  periodoToFecha,
  provinciaDisplayName,
  provinciaMetricValue,
  uniquePeriodos,
  type ConsumoMapMetric,
} from '@/features/economia/lib/consumo'
import { formatNumber } from '@/lib/format'
import type { ConsumoJurisdiccionMeta, ConsumoProvinciaPunto } from '@/types/consumo'

interface ConsumoDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provinciaId: string | null
  jurisdicciones: readonly ConsumoJurisdiccionMeta[]
  rows: readonly ConsumoProvinciaPunto[]
  fecha: string | null
  metric: ConsumoMapMetric
  rank: { rank: number; total: number } | null
}

export function ConsumoDetalleSheet({
  open,
  onOpenChange,
  provinciaId,
  jurisdicciones,
  rows,
  fecha,
  metric,
  rank,
}: ConsumoDetalleSheetProps) {
  const title = provinciaId
    ? provinciaDisplayName(provinciaId, jurisdicciones)
    : 'Jurisdicción'
  const current =
    provinciaId && fecha
      ? aggregateProvincias(rows, jurisdicciones, fecha).find(
          (row) => row.id === provinciaId,
        )
      : undefined
  const previousFecha = fecha ? `${Number(fecha.slice(0, 4)) - 1}${fecha.slice(4)}` : null
  const previous =
    provinciaId && previousFecha
      ? aggregateProvincias(rows, jurisdicciones, previousFecha).find(
          (row) => row.id === provinciaId,
        )
      : undefined
  const value = current ? provinciaMetricValue(current, previous, metric) : null
  const series =
    provinciaId == null
      ? []
      : uniquePeriodos(rows).flatMap((periodo) => {
          const day = periodoToFecha(periodo)
          const agg = aggregateProvincias(rows, jurisdicciones, day).find(
            (row) => row.id === provinciaId,
          )
          if (agg?.ventasCorrientes == null) return []
          return [{ date: day, value: agg.ventasCorrientes }]
        })

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      dataSlot="consumo-detalle-sheet"
      description={formatConsumoPeriodo(fecha)}
    >
      {current == null ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay ventas de supermercados para esta jurisdicción en el mes seleccionado.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label={CONSUMO_MAP_METRIC_LABEL[metric]}
              value={
                value == null
                  ? '—'
                  : metric === 'yoy'
                    ? formatSignedPct(value)
                    : formatConsumoPesos(value)
              }
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi
              label="Ventas corrientes"
              value={
                current.ventasCorrientes == null
                  ? '—'
                  : formatConsumoPesos(current.ventasCorrientes)
              }
            />
          </MapDetailKpiGrid>
          <MapDetailKpiGrid>
            <MapDetailKpi
              label="Bocas"
              value={
                current.bocas == null
                  ? '—'
                  : formatNumber(current.bocas, { maximumFractionDigits: 0 })
              }
            />
            <MapDetailKpi
              label="Superficie"
              value={
                current.superficie == null
                  ? '—'
                  : `${formatNumber(current.superficie, { maximumFractionDigits: 0 })} m²`
              }
            />
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Ventas corrientes</h3>
            {series.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie para esta jurisdicción.
              </p>
            ) : (
              <TimeSeriesChart
                series={[
                  {
                    id: 'consumo-provincia',
                    name: title,
                    type: 'line',
                    data: series,
                  },
                ]}
                height={220}
                xAxisMonthLabels
                formatValue={formatConsumoPesos}
              />
            )}
          </section>
        </>
      )}
      <MapLegendNote>
        Fuente: ArgentinaDatos, con datos de INDEC. Buenos Aires suma GBA-24 y el resto de
        la provincia.
      </MapLegendNote>
    </MapUnitDetailSheet>
  )
}
