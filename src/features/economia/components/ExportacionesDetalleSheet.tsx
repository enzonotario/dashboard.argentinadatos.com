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
  EXPORTACIONES_PROVINCIAS_FOOTNOTE,
  EXPORTACIONES_PROVINCIAS_METRIC_LABEL,
  EXPORTACIONES_PROVINCIAS_RUBRO_LABEL,
  EXPORTACIONES_PROVINCIAS_RUBROS,
  anioFecha,
  finiteUsd,
  formatSharePct,
  formatSignedPct,
  metricValue,
  type ExportacionesProvinciasMetric,
} from '@/features/economia/lib/exportaciones-provincias'
import { formatUsdTrade, formatUsdTradeAxis } from '@/lib/format'
import type { ComercioExteriorProvinciaAnual } from '@/types/comercio-exterior-provincias'

interface ExportacionesDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  provinciaId: string | null
  provinciaName: string
  yearLabel: string
  metric: ExportacionesProvinciasMetric
  rank: { rank: number; total: number } | null
  current: ComercioExteriorProvinciaAnual | undefined
  previous: ComercioExteriorProvinciaAnual | undefined
  previousYearLabel: string
  nationalValue: number | null
  series: readonly ComercioExteriorProvinciaAnual[]
  productos: readonly { id: string; nombre: string; value: number }[]
  productosLoading: boolean
  destinos: readonly { id: string; nombre: string; value: number }[]
}

export function ExportacionesDetalleSheet({
  open,
  onOpenChange,
  provinciaId,
  provinciaName,
  yearLabel,
  metric,
  rank,
  current,
  previous,
  previousYearLabel,
  nationalValue,
  series,
  productos,
  productosLoading,
  destinos,
}: ExportacionesDetalleSheetProps) {
  const value = current ? metricValue(current, metric) : null
  const previousValue = previous ? metricValue(previous, metric) : null
  const yoy =
    value != null && previousValue != null && previousValue !== 0
      ? (value - previousValue) / Math.abs(previousValue)
      : null
  const share =
    value != null && nationalValue != null && nationalValue !== 0
      ? value / nationalValue
      : null
  const chart = EXPORTACIONES_PROVINCIAS_RUBROS.map((rubro) => ({
    id: `detalle-${rubro}`,
    name: EXPORTACIONES_PROVINCIAS_RUBRO_LABEL[rubro],
    type: 'bar' as const,
    stack: 'rubros',
    data: series.flatMap((row) => {
      const amount = finiteUsd(row[rubro])
      if (amount == null) return []
      return [{ date: anioFecha(row.anio), value: amount }]
    }),
  }))
  const empty = provinciaId != null && current == null

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={provinciaName || 'Provincia'}
      dataSlot="exportaciones-detalle-sheet"
      description={yearLabel}
    >
      {empty ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay exportaciones para esta provincia en el año seleccionado.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label={EXPORTACIONES_PROVINCIAS_METRIC_LABEL[metric]}
              value={value == null ? '—' : formatUsdTrade(value)}
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi label="Participación" value={formatSharePct(share)} />
          </MapDetailKpiGrid>
          {yoy != null ? (
            <p className="text-muted-foreground font-mono text-[11px]">
              {formatSignedPct(yoy)} vs {previousYearLabel}
            </p>
          ) : null}
          <MapDetailKpiGrid>
            {EXPORTACIONES_PROVINCIAS_RUBROS.map((rubro) => (
              <MapDetailKpi
                key={rubro}
                label={EXPORTACIONES_PROVINCIAS_RUBRO_LABEL[rubro]}
                value={current ? formatUsdTrade(finiteUsd(current[rubro]) ?? 0) : '—'}
              />
            ))}
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Serie anual</h3>
            {chart.every((item) => item.data.length === 0) ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie para esta provincia.
              </p>
            ) : (
              <TimeSeriesChart
                series={chart}
                height={200}
                xAxisYearLabels
                formatValue={formatUsdTrade}
              />
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">
              Principales productos
            </h3>
            {productosLoading ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                Cargando productos…
              </p>
            ) : productos.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay productos para esta provincia.
              </p>
            ) : (
              <HorizontalBarChart
                items={productos.map((row) => ({
                  label: row.nombre,
                  fullLabel: row.nombre,
                  value: row.value,
                }))}
                unit=""
                valueFormatter={formatUsdTrade}
                axisFormatter={formatUsdTradeAxis}
                splitNumber={4}
                labelWidth={120}
              />
            )}
          </section>
          {destinos.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold tracking-tight">
                Principales destinos
              </h3>
              <ul className="space-y-0.5">
                {destinos.map((row) => (
                  <li
                    key={row.id}
                    className="flex min-w-0 items-baseline justify-between gap-2 font-mono text-[10px]"
                  >
                    <span className="text-muted-foreground min-w-0 truncate">
                      {row.nombre}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatUsdTrade(row.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
      <MapLegendNote>{EXPORTACIONES_PROVINCIAS_FOOTNOTE}</MapLegendNote>
    </MapUnitDetailSheet>
  )
}
