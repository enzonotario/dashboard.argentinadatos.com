import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import {
  ENERGIA_FOOTNOTE,
  ENERGIA_MAP_METRIC_LABEL,
  completeDemandaRows,
  demandaForRegion,
  formatEnergiaMapValue,
  formatGwh,
  formatMw,
  formatTemp,
  type EnergiaMapMetric,
  type EnergiaMapUnit,
} from '@/features/economia/lib/energia'
import { formatDate } from '@/lib/format'
import { PROVINCIA_NOMBRE } from '@/features/territorio/lib/eph-mapa'
import type { EnergiaDemandaRow } from '@/types/energia'

interface EnergiaDemandaDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unit: EnergiaMapUnit | null
  metric: EnergiaMapMetric
  fecha: string | null
  rank: { rank: number; total: number } | null
  rows: readonly EnergiaDemandaRow[]
}

export function EnergiaDemandaDetalleSheet({
  open,
  onOpenChange,
  unit,
  metric,
  fecha,
  rank,
  rows,
}: EnergiaDemandaDetalleSheetProps) {
  const title = unit
    ? (PROVINCIA_NOMBRE[unit.geoId] ?? unit.row?.regionNombre ?? unit.geoId)
    : 'Provincia'
  const series =
    unit?.regionId == null
      ? []
      : completeDemandaRows(demandaForRegion(rows, unit.regionId)).flatMap((row) => {
          if (row.energia == null || !Number.isFinite(row.energia)) return []
          return [{ date: row.fecha, value: row.energia }]
        })
  const empty = unit != null && unit.value == null

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      dataSlot="energia-detalle-sheet"
      description={fecha ? formatDate(fecha) : undefined}
    >
      {unit == null || empty ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          {unit?.notes.join(' ') || 'Sin datos de demanda para esta provincia.'}
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label={ENERGIA_MAP_METRIC_LABEL[metric]}
              value={formatEnergiaMapValue(metric, unit.value)}
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi label="Energía" value={formatGwh(unit.energia)} />
          </MapDetailKpiGrid>
          <MapDetailKpiGrid>
            <MapDetailKpi label="Pico" value={formatMw(unit.demandaMaxima)} />
            <MapDetailKpi label="Temp. media" value={formatTemp(unit.temperaturaMedia)} />
          </MapDetailKpiGrid>
          {unit.notes.length > 0 ? (
            <p className="text-muted-foreground font-mono text-[11px]">
              {unit.notes.join(' · ')}
            </p>
          ) : null}
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Energía diaria</h3>
            {series.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie de días completos para esta región.
              </p>
            ) : (
              <TimeSeriesChart
                series={[
                  {
                    id: 'energia-provincia',
                    name: title,
                    type: 'line',
                    data: series,
                  },
                ]}
                height={220}
                xAxisMonthLabels
                formatValue={(value) => formatGwh(value)}
              />
            )}
          </section>
        </>
      )}
      <MapLegendNote>{ENERGIA_FOOTNOTE}</MapLegendNote>
    </MapUnitDetailSheet>
  )
}
