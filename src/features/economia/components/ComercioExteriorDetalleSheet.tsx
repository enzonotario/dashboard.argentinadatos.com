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
  COMERCIO_EXTERIOR_MAP_METRIC_LABEL,
  periodoFecha,
  type ComercioExteriorMapMetric,
} from '@/features/economia/lib/comercio-exterior'
import { formatUsdTrade, formatUsdTradeAxis } from '@/lib/format'

const FOOTNOTE =
  'Fuente: ArgentinaDatos, con datos de INDEC (Intercambio comercial argentino).'

interface ComercioExteriorDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  paisName: string
  yearLabel: string
  metric: ComercioExteriorMapMetric
  exportaciones: number | null
  importaciones: number | null
  saldo: number | null
  rank: { rank: number; total: number } | null
  monthly: readonly {
    periodo: string
    exportaciones: number
    importaciones: number
  }[]
  exportacionesRubros: readonly {
    id: string
    label: string
    fullLabel: string
    value: number
  }[]
  importacionesUsos: readonly {
    id: string
    label: string
    fullLabel: string
    value: number
  }[]
  rubrosLoading: boolean
}

export function ComercioExteriorDetalleSheet({
  open,
  onOpenChange,
  paisName,
  yearLabel,
  metric,
  exportaciones,
  importaciones,
  saldo,
  rank,
  monthly,
  exportacionesRubros,
  importacionesUsos,
  rubrosLoading,
}: ComercioExteriorDetalleSheetProps) {
  const metricValue =
    metric === 'exportaciones'
      ? exportaciones
      : metric === 'importaciones'
        ? importaciones
        : saldo
  const empty = exportaciones == null && importaciones == null && monthly.length === 0

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={paisName || 'País'}
      dataSlot="comercio-exterior-detalle-sheet"
      description={yearLabel}
    >
      {empty ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay comercio registrado con este país en el año seleccionado.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label={COMERCIO_EXTERIOR_MAP_METRIC_LABEL[metric]}
              value={metricValue == null ? '—' : formatUsdTrade(metricValue)}
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi
              label="Saldo"
              value={saldo == null ? '—' : formatUsdTrade(saldo)}
            />
          </MapDetailKpiGrid>
          <MapDetailKpiGrid>
            <MapDetailKpi
              label="Exportaciones"
              value={exportaciones == null ? '—' : formatUsdTrade(exportaciones)}
            />
            <MapDetailKpi
              label="Importaciones"
              value={importaciones == null ? '—' : formatUsdTrade(importaciones)}
            />
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">Últimos meses</h3>
            {monthly.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie mensual para este país.
              </p>
            ) : (
              <TimeSeriesChart
                series={[
                  {
                    id: 'pais-exportaciones',
                    name: 'Exportaciones',
                    data: monthly.map((row) => ({
                      date: periodoFecha(row.periodo),
                      value: row.exportaciones,
                    })),
                  },
                  {
                    id: 'pais-importaciones',
                    name: 'Importaciones',
                    data: monthly.map((row) => ({
                      date: periodoFecha(row.periodo),
                      value: row.importaciones,
                    })),
                  },
                ]}
                height={200}
                formatValue={formatUsdTrade}
              />
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">
              Exportaciones por rubro
            </h3>
            {rubrosLoading ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                Cargando rubros…
              </p>
            ) : exportacionesRubros.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay apertura por rubro para este país.
              </p>
            ) : (
              <HorizontalBarChart
                items={exportacionesRubros.map((row) => ({
                  label: row.label,
                  fullLabel: row.fullLabel,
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
          {importacionesUsos.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold tracking-tight">
                Importaciones por uso
              </h3>
              <HorizontalBarChart
                items={importacionesUsos.map((row) => ({
                  label: row.label,
                  fullLabel: row.fullLabel,
                  value: row.value,
                }))}
                unit=""
                valueFormatter={formatUsdTrade}
                axisFormatter={formatUsdTradeAxis}
                splitNumber={4}
                labelWidth={120}
              />
            </section>
          ) : null}
        </>
      )}
      <MapLegendNote>{FOOTNOTE}</MapLegendNote>
    </MapUnitDetailSheet>
  )
}
