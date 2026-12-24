import { TimeSeriesChart } from '@/components/charts/TimeSeriesChart'
import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
  rankAmong,
} from '@/components/map-explorer'
import {
  formatPeriodoMes,
  IPC_REGION_LABEL,
  lookupIpc,
  metricValue,
  periodoToFecha,
  serieAperturaRegion,
  type IpcIndex,
} from '@/features/economia/lib/ipc'
import { formatNumber } from '@/lib/format'
import { IPC_APERTURA, IPC_REGION_IDS, type IpcRegionId } from '@/types/ipc'

interface IpcDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  deptoName: string | null
  provinciaName: string | null
  regionId: IpcRegionId | null
  periodo: string | null
  aperturaId: string
  aperturaLabel: string
  metric: 'vm' | 'via'
  index: IpcIndex
}

function pct(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '—' : `${formatNumber(value)} %`
}

export function IpcDetalleSheet({
  open,
  onOpenChange,
  deptoName,
  provinciaName,
  regionId,
  periodo,
  aperturaId,
  aperturaLabel,
  metric,
  index,
}: IpcDetalleSheetProps) {
  const title =
    deptoName && provinciaName
      ? `${deptoName}, ${provinciaName}`
      : (deptoName ?? 'Departamento')
  const row =
    regionId && periodo ? lookupIpc(index, periodo, regionId, aperturaId) : undefined
  const vm = metricValue(row, 'vm')
  const via = metricValue(row, 'via')
  const rankedRegions = IPC_REGION_IDS.filter((id) => id !== 'nacional')
    .flatMap((id) => {
      const value =
        periodo != null
          ? metricValue(lookupIpc(index, periodo, id, aperturaId), metric)
          : null
      return value == null ? [] : [{ id, value }]
    })
    .sort((a, b) => b.value - a.value)
  const regionRank = rankAmong(rankedRegions, regionId)
  const series = regionId
    ? serieAperturaRegion(index, aperturaId, regionId).flatMap((point) => {
        const value = metric === 'vm' ? point.vm : point.via
        if (value == null || !Number.isFinite(value)) return []
        return [{ date: periodoToFecha(point.periodo), value }]
      })
    : []

  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      dataSlot="ipc-detalle-sheet"
      description={
        regionId
          ? `${IPC_REGION_LABEL[regionId]} · ${formatPeriodoMes(periodo)}`
          : 'Sin región IPC para este departamento'
      }
    >
      {regionId == null ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay una región IPC asignada a este departamento.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi label="Mensual" value={pct(vm)} />
            <MapDetailKpi label="Interanual" value={pct(via)} />
            <MapDetailKpi
              label="Ranking regional"
              value={formatRank(regionRank)}
              title={`${aperturaLabel} · ranking de la región entre las 6 regiones IPC`}
            />
          </MapDetailKpiGrid>
          <section className="space-y-2">
            <h3 className="text-xs font-semibold tracking-tight">
              {aperturaLabel} · {metric === 'via' ? 'interanual' : 'mensual'}
            </h3>
            {series.length === 0 ? (
              <p className="text-muted-foreground font-mono text-[11px]">
                No hay serie para esta región.
              </p>
            ) : (
              <TimeSeriesChart
                series={[
                  {
                    id: 'ipc-region',
                    name: IPC_REGION_LABEL[regionId],
                    type: 'line',
                    data: series,
                  },
                ]}
                height={220}
                xAxisMonthLabels
                formatValue={(value) => `${formatNumber(value)} %`}
              />
            )}
          </section>
          <MapDetailKpiGrid>
            <MapDetailKpi
              label="Núcleo"
              value={pct(
                periodo && regionId
                  ? metricValue(
                      lookupIpc(index, periodo, regionId, IPC_APERTURA.nucleo),
                      metric,
                    )
                  : null,
              )}
            />
            <MapDetailKpi
              label="Regulados"
              value={pct(
                periodo && regionId
                  ? metricValue(
                      lookupIpc(index, periodo, regionId, IPC_APERTURA.regulados),
                      metric,
                    )
                  : null,
              )}
            />
          </MapDetailKpiGrid>
        </>
      )}
      <MapLegendNote>
        Fuente: ArgentinaDatos, con datos del IPC (INDEC). Cada departamento toma el IPC
        de su región.
      </MapLegendNote>
    </MapUnitDetailSheet>
  )
}
