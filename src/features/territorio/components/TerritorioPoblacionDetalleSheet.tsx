import {
  formatRank,
  MapDetailKpi,
  MapDetailKpiGrid,
  MapLegendNote,
  MapUnitDetailSheet,
} from '@/components/map-explorer'
import { formatYear } from '@/lib/date-granularity'
import { formatCompact, formatNumber } from '@/lib/format'
import { provinciaSeriesApiUrl } from '@/services/territorio'
import type { ProvinciaRankingRow } from '@/types/territorio'

interface TerritorioPoblacionDetalleSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  province: ProvinciaRankingRow | null
  rank: { rank: number; total: number } | null
}

export function TerritorioPoblacionDetalleSheet({
  open,
  onOpenChange,
  province,
  rank,
}: TerritorioPoblacionDetalleSheetProps) {
  return (
    <MapUnitDetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={province?.nombre ?? 'Provincia'}
      dataSlot="territorio-poblacion-detalle-sheet"
      description={province ? `ID Georef ${province.id}` : undefined}
    >
      {province == null ? (
        <p className="text-muted-foreground font-mono text-[11px]">
          No hay datos de población para esta provincia.
        </p>
      ) : (
        <>
          <MapDetailKpiGrid columns={3}>
            <MapDetailKpi
              label="Población"
              value={
                province.poblacion == null
                  ? '—'
                  : formatNumber(province.poblacion, { maximumFractionDigits: 0 })
              }
            />
            <MapDetailKpi label="Ranking" value={formatRank(rank)} />
            <MapDetailKpi
              label="Share"
              value={
                province.share == null ? '—' : `${formatNumber(province.share * 100)}%`
              }
            />
          </MapDetailKpiGrid>
          <MapDetailKpiGrid>
            <MapDetailKpi
              label="Compacto"
              value={province.poblacion == null ? '—' : formatCompact(province.poblacion)}
            />
            <MapDetailKpi
              label="Fecha"
              value={province.poblacionFecha ? formatYear(province.poblacionFecha) : '—'}
            />
          </MapDetailKpiGrid>
          <p className="text-muted-foreground font-mono text-[11px]">
            Centroide {formatNumber(province.centroide.lat, { maximumFractionDigits: 4 })}
            , {formatNumber(province.centroide.lon, { maximumFractionDigits: 4 })}
          </p>
          {province.seriesId ? (
            <a
              href={provinciaSeriesApiUrl(province.seriesId)}
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground hover:text-foreground font-mono text-[10px] uppercase underline-offset-2 hover:underline"
            >
              Serie · {province.seriesId}
            </a>
          ) : null}
        </>
      )}
      <MapLegendNote>
        Fuente: Georef y Ministerio de Obras Públicas. Población estimada.
      </MapLegendNote>
    </MapUnitDetailSheet>
  )
}
